import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import {
  ScryError,
  createLogger,
  loadEnv,
  optionalEnv,
} from '@scry/shared';
import { CoinGeckoService } from '@scry/market-data';
import { ResearchOrchestrator } from '@scry/research';
import { OutcomeEvaluationEngine } from '@scry/evaluation';
import { ReputationService } from '@scry/reputation';
import { getSolanaConfig } from '@scry/solana';
import { recordApiUsage } from './middleware/auth.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerMarketRoutes } from './routes/markets.js';
import { registerResearchRoutes } from './routes/research.js';
import { registerAnalystRoutes } from './routes/analysts.js';
import { registerDossierRoutes } from './routes/dossiers.js';
import { registerForecastRoutes } from './routes/forecasts.js';
import { registerPlatformRoutes } from './routes/platform.js';

const log = createLogger('api-server');

export async function createApiServer(options?: { enableQueue?: boolean }): Promise<FastifyInstance> {
  loadEnv();
  const app = Fastify({ logger: false, trustProxy: true });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 300,
    timeWindow: '1 minute',
  });

  // Track request latency & record developer API key usage
  app.addHook('onRequest', async (req) => {
    (req as unknown as { _startMs: number })._startMs = Date.now();
  });
  app.addHook('onResponse', async (req, reply) => {
    if (req.auth?.apiKeyId) {
      const start = (req as unknown as { _startMs?: number })._startMs ?? Date.now();
      void recordApiUsage(req.auth.apiKeyId, req.method, req.url, reply.statusCode, Date.now() - start);
    }
  });

  // Consistent error envelope
  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ScryError) {
      return reply.status(err.statusCode).send({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          requestId: req.id,
        },
      });
    }
    const statusCode = (err as { statusCode?: number }).statusCode || 500;
    const errMsg = err instanceof Error ? err.message : String(err);
    log.error({ err, path: req.url, method: req.method }, 'Unhandled API error');
    return reply.status(statusCode).send({
      ok: false,
      error: {
        code: statusCode === 429 ? 'RATE_LIMITED' : 'INTERNAL_ERROR',
        message: statusCode >= 500 ? 'Internal server error' : errMsg,
        requestId: req.id,
      },
    });
  });

  const cg = new CoinGeckoService();
  const orchestrator = new ResearchOrchestrator();
  const evaluator = new OutcomeEvaluationEngine(cg);
  const reputation = new ReputationService();

  let researchQueue: Queue | null = null;
  let queueRedis: Redis | null = null;
  if (options?.enableQueue !== false && optionalEnv('REDIS_URL')) {
    queueRedis = new Redis(optionalEnv('REDIS_URL'), { maxRetriesPerRequest: null, enableReadyCheck: false });
    researchQueue = new Queue('scry-research', { connection: queueRedis });
  }

  app.get('/health', async () => {
    const sol = getSolanaConfig();
    return {
      ok: true,
      service: 'scry-api',
      version: '0.5.0',
      network: sol.network,
      programId: sol.programId.toBase58(),
      timestamp: new Date().toISOString(),
    };
  });

  await registerAuthRoutes(app);
  await registerMarketRoutes(app, cg);
  await registerResearchRoutes(
    app,
    orchestrator,
    researchQueue
      ? async (data) => {
          await researchQueue!.add('run-inquiry', data, { attempts: 2, backoff: { type: 'exponential', delay: 3000 } });
        }
      : undefined
  );
  await registerAnalystRoutes(app);
  await registerDossierRoutes(app);
  await registerForecastRoutes(app, evaluator, reputation);
  await registerPlatformRoutes(app);

  app.addHook('onClose', async () => {
    await cg.close();
    if (researchQueue) await researchQueue.close();
    if (queueRedis) await queueRedis.quit().catch(() => {});
  });

  return app;
}
