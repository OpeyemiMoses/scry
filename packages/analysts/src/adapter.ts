import Groq from 'groq-sdk';
import { type ZodTypeAny, type z } from 'zod';
import { createLogger, loadEnv, optionalEnv, ProviderUnavailableError } from '@scry/shared';
import { getDb, providerHealth } from '@scry/database';

const log = createLogger('ai-adapter');

export interface ModelGenerationRequest<S extends ZodTypeAny> {
  modelId: string;
  systemPrompt: string;
  userPrompt: string;
  schema: S;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ModelGenerationResult<T> {
  provider: string;
  modelId: string;
  parsed: T;
  rawText: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
}

export interface ModelAdapter {
  readonly providerName: string;
  generateStructured<S extends ZodTypeAny>(req: ModelGenerationRequest<S>): Promise<ModelGenerationResult<z.output<S>>>;
}

const GROQ_MODEL_PRICING: Record<string, { inPerM: number; outPerM: number; safeMaxTokens: number }> = {
  'openai/gpt-oss-120b': { inPerM: 0.15, outPerM: 0.6, safeMaxTokens: 2048 },
  'openai/gpt-oss-20b': { inPerM: 0.08, outPerM: 0.3, safeMaxTokens: 2048 },
  'qwen/qwen3.8-27b': { inPerM: 0.12, outPerM: 0.36, safeMaxTokens: 900 },
};

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first >= 0 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}

export class GroqModelAdapter implements ModelAdapter {
  public readonly providerName = 'groq';
  private readonly client: Groq;

  constructor(apiKey?: string) {
    loadEnv();
    const key = apiKey || optionalEnv('GROQ_API_KEY');
    if (!key) {
      throw new ProviderUnavailableError('Groq', 'GROQ_API_KEY is not configured');
    }
    this.client = new Groq({ apiKey: key, maxRetries: 0 });
  }

  private async logHealth(modelId: string, latencyMs: number, ok: boolean, errorMessage?: string): Promise<void> {
    try {
      const db = getDb();
      await db.insert(providerHealth).values({
        provider: 'groq',
        endpoint: `/openai/v1/chat/completions#${modelId}`,
        statusCode: ok ? 200 : 500,
        latencyMs,
        ok,
        errorMessage: errorMessage?.slice(0, 500),
      });
    } catch {
      // Non-fatal
    }
  }

  public async generateStructured<S extends ZodTypeAny>(req: ModelGenerationRequest<S>): Promise<ModelGenerationResult<z.output<S>>> {
    const maxAttempts = 3;
    const fallbackChain = [req.modelId, 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'];
    let lastError: unknown;
    let repairHint = '';

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const activeModel = fallbackChain[Math.min(attempt - 1, fallbackChain.length - 1)]!;
      const modelMeta = GROQ_MODEL_PRICING[activeModel] ?? { inPerM: 0.15, outPerM: 0.6, safeMaxTokens: 1600 };
      const boundedMaxTokens = Math.min(req.maxTokens ?? 1600, modelMeta.safeMaxTokens);
      const t0 = Date.now();
      try {
        const userMessage = repairHint
          ? `${req.userPrompt}\n\nPREVIOUS OUTPUT VALIDATION ERROR (fix strictly and return valid JSON only): ${repairHint}`
          : req.userPrompt;

        const completion = await this.client.chat.completions.create(
          {
            model: activeModel,
            temperature: req.temperature ?? 0.2,
            max_tokens: boundedMaxTokens,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: req.systemPrompt },
              { role: 'user', content: userMessage },
            ],
          },
          { timeout: req.timeoutMs ?? 60_000 }
        );

        const latencyMs = Date.now() - t0;
        const rawText = completion.choices[0]?.message?.content ?? '';
        const jsonStr = extractJsonObject(rawText);
        const parsedJson = JSON.parse(jsonStr);
        const validated = req.schema.parse(parsedJson);

        const promptTokens = completion.usage?.prompt_tokens ?? 0;
        const completionTokens = completion.usage?.completion_tokens ?? 0;
        const totalTokens = completion.usage?.total_tokens ?? promptTokens + completionTokens;
        const pricing = GROQ_MODEL_PRICING[activeModel] ?? { inPerM: 0.15, outPerM: 0.6 };
        const estimatedCostUsd =
          (promptTokens / 1_000_000) * pricing.inPerM + (completionTokens / 1_000_000) * pricing.outPerM;

        void this.logHealth(activeModel, latencyMs, true);

        return {
          provider: this.providerName,
          modelId: activeModel,
          parsed: validated,
          rawText,
          promptTokens,
          completionTokens,
          totalTokens,
          estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
          latencyMs,
        };
      } catch (err) {
        const latencyMs = Date.now() - t0;
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        // Only attach schema repair hint if it was a JSON/Zod error, not an HTTP rate-limit/payload error
        if (!msg.includes('413') && !msg.includes('429')) {
          repairHint = msg.slice(0, 600);
        }
        log.warn({ modelId: activeModel, attempt, err: msg.slice(0, 200) }, 'Groq structured generation attempt failed');
        void this.logHealth(activeModel, latencyMs, false, msg);
        if (attempt < maxAttempts) {
          const waitMatch = msg.match(/try again in (\d+(?:\.\d+)?)s/i);
          const delayMs = waitMatch ? Math.min(Math.ceil(Number(waitMatch[1]) * 1000) + 500, 18_000) : 1500 * attempt;
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }
    }

    throw new ProviderUnavailableError(
      'Groq',
      `Structured output failed after ${maxAttempts} attempts: ${lastError instanceof Error ? lastError.message : String(lastError)}`
    );
  }
}

export function createModelAdapter(provider = optionalEnv('AI_PROVIDER', 'groq')): ModelAdapter {
  switch (provider.toLowerCase()) {
    case 'groq':
      return new GroqModelAdapter();
    default:
      throw new ProviderUnavailableError(provider, `Model adapter '${provider}' is not configured in this deployment`);
  }
}
