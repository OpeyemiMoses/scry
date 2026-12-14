import crypto from 'node:crypto';
import {
  createLogger,
  hashCanonicalObject,
  optionalEnv,
  VERDICT_TYPES,
} from '@scry/shared';
import {
  getDb,
  eq,
  and,
  inArray,
  desc,
  researchInquiries,
  researchRuns,
  researchRunEvents,
  researchParticipants,
  analysts,
  analystVersions,
  analystSubmissions,
  analystArguments,
  analystPerformance,
  judgeVerdicts,
  dossiers,
  dossierVersions,
  dossierEvidence,
  evidenceClaims,
  evidenceReferences,
} from '@scry/database';
import { EvidenceCollector, type AssetInput } from '@scry/evidence';
import { createModelAdapter, auditAnalystClaims, type ModelAdapter } from '@scry/analysts';
import {
  analystStructuredOutputSchema,
  judgeStructuredOutputSchema,
} from '@scry/validation';

const log = createLogger('research-orchestrator');

const DEPTH_ROLE_DEFAULTS: Record<string, string[]> = {
  quick: ['technical_analyst', 'risk_analyst', 'independent_skeptic'],
  standard: [
    'technical_analyst',
    'market_structure_analyst',
    'liquidity_analyst',
    'risk_analyst',
    'independent_skeptic',
  ],
  deep: [
    'technical_analyst',
    'market_structure_analyst',
    'liquidity_analyst',
    'fundamental_analyst',
    'risk_analyst',
    'onchain_activity_analyst',
    'token_economics_analyst',
    'independent_skeptic',
  ],
  comparative: [
    'technical_analyst',
    'market_structure_analyst',
    'fundamental_analyst',
    'macro_market_context_analyst',
    'independent_skeptic',
  ],
  continuous: [
    'technical_analyst',
    'liquidity_analyst',
    'risk_analyst',
    'independent_skeptic',
  ],
};

export interface OrchestratorCallbacks {
  onEvent?: (event: { runId: string; stage: string; eventType: string; message: string; payload?: Record<string, unknown> }) => void;
}

export class ResearchOrchestrator {
  private readonly evidenceCollector: EvidenceCollector;
  private readonly modelAdapter: ModelAdapter;

  constructor(deps?: { evidenceCollector?: EvidenceCollector; modelAdapter?: ModelAdapter }) {
    this.evidenceCollector = deps?.evidenceCollector ?? new EvidenceCollector();
    this.modelAdapter = deps?.modelAdapter ?? createModelAdapter();
  }

  private async emitRunEvent(
    runId: string,
    stage: string,
    eventType: string,
    message: string,
    progressPercent: number,
    payload: Record<string, unknown> = {},
    callbacks?: OrchestratorCallbacks
  ) {
    const db = getDb();
    await db.insert(researchRunEvents).values({ runId, stage, eventType, message, payload });
    await db
      .update(researchRuns)
      .set({ currentStage: stage, progressPercent, updatedAt: new Date() })
      .where(eq(researchRuns.id, runId));
    callbacks?.onEvent?.({ runId, stage, eventType, message, payload });
  }

  public async executeInquiryRun(
    inquiryId: string,
    existingRunId?: string,
    callbacks?: OrchestratorCallbacks
  ): Promise<{
    runId: string;
    snapshotId: string;
    merkleRoot: string;
    verdictId: string;
    dossierId: string;
    verdict: string;
    confidence: number;
    analystCount: number;
    totalTokensUsed: number;
  }> {
    const db = getDb();
    const [inquiry] = await db.select().from(researchInquiries).where(eq(researchInquiries.id, inquiryId));
    if (!inquiry) {
      throw new Error(`Research inquiry '${inquiryId}' not found`);
    }

    const traceId = `scry_${crypto.randomBytes(8).toString('hex')}`;
    let runId = existingRunId;
    if (!runId) {
      const [created] = await db
        .insert(researchRuns)
        .values({
          inquiryId,
          executionTraceId: traceId,
          orchestratorVersion: '1.0.0',
          status: 'running',
          currentStage: 'inquiry_validated',
          progressPercent: 5,
          startedAt: new Date(),
        })
        .returning();
      runId = created!.id;
    } else {
      await db
        .update(researchRuns)
        .set({ status: 'running', startedAt: new Date(), updatedAt: new Date() })
        .where(eq(researchRuns.id, runId));
    }

    await db
      .update(researchInquiries)
      .set({ status: 'researching', updatedAt: new Date() })
      .where(eq(researchInquiries.id, inquiryId));

    try {
      await this.emitRunEvent(
        runId,
        'inquiry_validated',
        'stage_completed',
        `Validated ${inquiry.category} inquiry (${inquiry.depth} depth, ${inquiry.decisionType} decision framework).`,
        10,
        { traceId },
        callbacks
      );

      // 1. Collect live CoinGecko market intelligence & freeze canonical Merkle snapshot
      await this.emitRunEvent(
        runId,
        'evidence_collecting',
        'stage_started',
        'Collecting live CoinGecko & onchain market evidence.',
        18,
        {},
        callbacks
      );

      const snapshot = await this.evidenceCollector.collectForInquiry({
        inquiryId,
        runId,
        primaryAsset: inquiry.primaryAsset as unknown as AssetInput,
        comparisonAssets: (inquiry.comparisonAssets as unknown as AssetInput[]) || [],
        requiredEvidence: inquiry.requiredEvidence,
        isHistoricalReplay: inquiry.isHistoricalReplay,
        historicalSnapshotTimestamp: inquiry.historicalSnapshotTimestamp ?? undefined,
      });

      await db
        .update(researchRuns)
        .set({ evidenceSnapshotId: snapshot.snapshotId, updatedAt: new Date() })
        .where(eq(researchRuns.id, runId));

      await this.emitRunEvent(
        runId,
        'evidence_snapshot_created',
        'stage_completed',
        `Frozen ${snapshot.recordCount} canonical evidence records. Merkle root: ${snapshot.merkleRoot.slice(0, 16)}...`,
        32,
        {
          snapshotId: snapshot.snapshotId,
          merkleRoot: snapshot.merkleRoot,
          recordCount: snapshot.recordCount,
          unavailableSources: snapshot.unavailableSources,
        },
        callbacks
      );

      // 2. Select independent Analyst Council members
      let selectedAnalysts =
        inquiry.selectedAnalystIds && inquiry.selectedAnalystIds.length > 0
          ? (await db.select().from(analysts).where(inArray(analysts.id, inquiry.selectedAnalystIds))).filter(
              (a) => a.isPublic || a.ownerUserId === inquiry.authorUserId
            )
          : [];

      if (selectedAnalysts.length === 0) {
        const defaultRoles = DEPTH_ROLE_DEFAULTS[inquiry.depth] ?? DEPTH_ROLE_DEFAULTS.standard!;
        selectedAnalysts = await db
          .select()
          .from(analysts)
          .where(and(eq(analysts.isSystemDefault, true), inArray(analysts.role, defaultRoles)));
      }

      if (selectedAnalysts.length === 0) {
        throw new Error('No analysts available in registry to execute council run');
      }

      const validEvidenceCodes = new Set(snapshot.records.map((r) => r.evidenceCode));
      const evidenceCodeToId = new Map(snapshot.records.map((r) => [r.evidenceCode, r.id]));

      // Compact evidence digest passed identically & independently to every analyst
      // (Full uncondensed canonical payloads remain preserved in PostgreSQL + S3 & hashed into Merkle root)
      const compactPayload = (payload: Record<string, unknown>): Record<string, unknown> => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(payload)) {
          if (k === 'recentCandles' && Array.isArray(v)) {
            out[k] = v.slice(-5);
          } else if (k === 'candles' && Array.isArray(v)) {
            out[k] = v.slice(0, 5);
          } else if (k === 'top10Holders' && Array.isArray(v)) {
            out.top5Holders = v.slice(0, 5);
          } else if (k === 'pools' && Array.isArray(v)) {
            out[k] = v.slice(0, 3);
          } else {
            out[k] = v;
          }
        }
        return out;
      };

      const evidenceBrief = {
        snapshotId: snapshot.snapshotId,
        merkleRoot: snapshot.merkleRoot,
        isHistoricalReplay: inquiry.isHistoricalReplay,
        unavailableSources: snapshot.unavailableSources,
        records: snapshot.records.map((r) => ({
          evidenceId: r.evidenceCode,
          source: r.source,
          endpoint: r.sourceEndpoint,
          retrievalTimestamp: r.retrievalTimestamp,
          data: compactPayload(r.normalizedPayload),
        })),
      };
      const evidenceBriefJson = JSON.stringify(evidenceBrief);

      // Register participants
      for (const analyst of selectedAnalysts) {
        await db.insert(researchParticipants).values({
          runId,
          analystId: analyst.id,
          participantKind: analyst.kind,
          role: analyst.role,
          status: 'working',
        });
      }

      await this.emitRunEvent(
        runId,
        'analysts_working',
        'stage_started',
        `Dispatching ${selectedAnalysts.length} independent analysts in parallel (blind Stage 1 - zero cross-analyst visibility).`,
        45,
        { analystRoles: selectedAnalysts.map((a) => a.role) },
        callbacks
      );

      // 3. Execute ALL selected analysts in parallel with strict Stage-1 isolation
      let totalTokensUsed = 0;
      let totalCostUsd = 0;

      const analystPromptFooter = `
Return ONLY a single valid JSON object matching this exact structure:
{
  "conclusion": "string (concise analytical conclusion grounded strictly in evidence)",
  "recommendedVerdict": "one of: ${VERDICT_TYPES.join(', ')}",
  "confidence": 0.0 to 1.0 number (calibrated probability/confidence; use <=0.45 if evidence is thin),
  "supportingArguments": ["string", ...],
  "contradictingArguments": ["string", ...],
  "claims": [
    {
      "claimType": "observed_fact" | "derived_calculation" | "hypothesis",
      "statement": "string",
      "evidenceIds": ["EV-01"],
      "metricName": "optional string",
      "metricValue": "optional string or number"
    }
  ],
  "evidenceReferences": ["EV-01", ...],
  "risks": ["string", ...],
  "missingInformation": ["string", ...],
  "invalidationConditions": ["string", ...],
  "suggestedEvaluationMethod": "string"
}
CRITICAL RULES:
- Every "observed_fact" and "derived_calculation" MUST cite exact evidenceIds present in the Evidence Snapshot (e.g. ${Array.from(validEvidenceCodes).join(', ')}).
- NEVER invent prices, liquidity numbers, or metrics not present in the Evidence Snapshot.
- If data is missing or inconclusive, recommend "insufficient_evidence" or "neutral".`;

      const submissionResults = await Promise.all(
        selectedAnalysts.map(async (analyst) => {
          const [ver] = await db
            .select()
            .from(analystVersions)
            .where(eq(analystVersions.analystId, analyst.id))
            .orderBy(desc(analystVersions.versionNumber))
            .limit(1);

          const modelId = ver?.modelId || optionalEnv('AI_MODEL_DEFAULT', 'openai/gpt-oss-120b');
          const systemPrompt = `${ver?.systemPrompt ?? `You are an independent ${analyst.role} on Scry.`}\n\n${analystPromptFooter}`;
          const userPrompt = `RESEARCH INQUIRY:
Title: ${inquiry.title}
Question: ${inquiry.question}
Category: ${inquiry.category}
Decision Framework: ${inquiry.decisionType}
Time Horizon: ${inquiry.horizonLabel}
${inquiry.userContext ? `User Context: ${inquiry.userContext}\n` : ''}
FROZEN EVIDENCE SNAPSHOT (CANONICAL COINGECKO DATA):
${evidenceBriefJson}`;

          const gen = await this.modelAdapter.generateStructured({
            modelId,
            systemPrompt,
            userPrompt,
            schema: analystStructuredOutputSchema,
            temperature: Number((ver?.parameters as Record<string, unknown> | undefined)?.temperature ?? 0.2),
            maxTokens: Number((ver?.parameters as Record<string, unknown> | undefined)?.maxTokens ?? 2400),
          });

          totalTokensUsed += gen.totalTokens;
          totalCostUsd += gen.estimatedCostUsd;

          // Audit factual claims against frozen snapshot IDs
          const claimAudit = auditAnalystClaims(gen.parsed, validEvidenceCodes);

          const { hashHex: contentHash } = hashCanonicalObject({
            runId,
            analystId: analyst.id,
            analystVersionId: ver?.id ?? null,
            provider: gen.provider,
            modelId: gen.modelId,
            output: gen.parsed,
          });

          const [savedSub] = await db
            .insert(analystSubmissions)
            .values({
              runId,
              analystId: analyst.id,
              analystVersionId: ver?.id ?? null,
              role: analyst.role,
              kind: analyst.kind,
              provider: gen.provider,
              modelId: gen.modelId,
              promptTemplateVersion: ver?.versionTag ?? 'v1.0.0',
              conclusion: gen.parsed.conclusion,
              recommendedVerdict: gen.parsed.recommendedVerdict,
              confidence: gen.parsed.confidence,
              supportingArguments: gen.parsed.supportingArguments,
              contradictingArguments: gen.parsed.contradictingArguments,
              evidenceReferences: gen.parsed.evidenceReferences,
              unsupportedClaimsCount: claimAudit.unsupportedClaimsCount,
              risks: gen.parsed.risks,
              missingInformation: gen.parsed.missingInformation,
              invalidationConditions: gen.parsed.invalidationConditions,
              suggestedEvaluationMethod: gen.parsed.suggestedEvaluationMethod,
              rawOutput: gen.parsed as unknown as Record<string, unknown>,
              toolCalls: [],
              tokensUsed: gen.totalTokens,
              latencyMs: gen.latencyMs,
              contentHash,
            })
            .returning();

          // Persist structured arguments & evidence claim references
          for (const audited of claimAudit.auditedClaims) {
            await db.insert(analystArguments).values({
              submissionId: savedSub!.id,
              argumentType: audited.claimType,
              stance: 'supporting',
              statement: audited.statement,
              evidenceIds: audited.evidenceIds,
              verifiedAgainstEvidence: audited.verifiedAgainstEvidence,
            });
            const [savedClaim] = await db
              .insert(evidenceClaims)
              .values({
                snapshotId: snapshot.snapshotId,
                claimText: audited.statement,
                claimType: audited.claimType,
                supported: audited.verifiedAgainstEvidence,
              })
              .returning();
            for (const code of audited.evidenceIds) {
              const recId = evidenceCodeToId.get(code);
              if (recId && savedClaim) {
                await db
                  .insert(evidenceReferences)
                  .values({ claimId: savedClaim.id, evidenceRecordId: recId })
                  .onConflictDoNothing();
              }
            }
          }

          // Pull historical calibration stats (if any exist) for judge context
          const [perf] = await db
            .select()
            .from(analystPerformance)
            .where(eq(analystPerformance.analystId, analyst.id))
            .limit(1);

          return {
            submissionId: savedSub!.id,
            analystId: analyst.id,
            analystName: analyst.name,
            role: analyst.role,
            modelId: gen.modelId,
            output: gen.parsed,
            claimAudit,
            historicalCalibration: perf
              ? {
                  resolvedCount: perf.resolvedCount,
                  brierScore: perf.brierScore,
                  calibrationError: perf.calibrationError,
                  accuracy: perf.accuracy,
                }
              : { resolvedCount: 0, note: 'No resolved historical observations yet (provisional)' },
          };
        })
      );

      await this.emitRunEvent(
        runId,
        'arguments_received',
        'stage_completed',
        `Received ${submissionResults.length} independent analyst assessments. Evaluating contradictions and claim provenance.`,
        70,
        {
          verdicts: submissionResults.map((s) => ({
            role: s.role,
            verdict: s.output.recommendedVerdict,
            confidence: s.output.confidence,
            unsupportedClaims: s.claimAudit.unsupportedClaimsCount,
          })),
        },
        callbacks
      );

      // 4. Decision Engine (Judge)
      await this.emitRunEvent(
        runId,
        'judge_reviewing',
        'stage_started',
        'Decision Engine evaluating evidence quality, disagreements, claim audits, and analyst calibration.',
        80,
        {},
        callbacks
      );

      const judgeModelId = optionalEnv('AI_MODEL_DEFAULT', 'openai/gpt-oss-120b');
      const judgeSystemPrompt = `You are the Scry Decision Engine (Judge v1.0.0).
Do NOT blindly average analyst opinions.
Evaluate:
1. Evidence quality, freshness, and missing data.
2. Unsupported claim counts flagged by the deterministic claim auditor (penalize analysts who cite non-existent evidence).
3. Genuine analytical disagreements and the strongest opposing case.
4. Analyst historical calibration where available.
5. Epistemic humility - you MUST return "insufficient_evidence" whenever evidence does not support a defensible verdict.

Return ONLY a single valid JSON object matching:
{
  "verdict": "one of: ${VERDICT_TYPES.join(', ')}",
  "confidence": 0.0 to 1.0 number,
  "confidenceExplanation": "string explaining why confidence is at this exact level",
  "executiveSummary": "string (publication-grade executive research summary)",
  "keyEvidenceIds": ["EV-01", ...],
  "strongestOpposingArgument": "string",
  "disagreements": [
    {
      "topic": "string",
      "positions": [{ "analystRole": "string", "stance": "string" }],
      "resolutionNote": "string"
    }
  ],
  "primaryRisks": ["string", ...],
  "invalidationConditions": ["string", ...],
  "evaluationCriteria": { "decisionType": "${inquiry.decisionType}", "rule": "string", "referenceMetric": "string" },
  "analystContributionSummary": [
    { "analystId": "uuid", "role": "string", "weight": 0.0 to 1.0, "assessmentNote": "string" }
  ],
  "judgeExplanation": "string"
}`;

      const judgeUserPrompt = `INQUIRY:
Title: ${inquiry.title}
Question: ${inquiry.question}
Decision Type: ${inquiry.decisionType}
Horizon: ${inquiry.horizonLabel}
Valid Evidence IDs: ${Array.from(validEvidenceCodes).join(', ')}
Unavailable Evidence Sources: ${JSON.stringify(snapshot.unavailableSources)}

INDEPENDENT ANALYST SUBMISSIONS & CLAIM AUDITS:
${JSON.stringify(
  submissionResults.map((s) => ({
    analystId: s.analystId,
    analystName: s.analystName,
    role: s.role,
    modelId: s.modelId,
    recommendedVerdict: s.output.recommendedVerdict,
    confidence: s.output.confidence,
    conclusion: s.output.conclusion,
    supportingArguments: s.output.supportingArguments,
    contradictingArguments: s.output.contradictingArguments,
    risks: s.output.risks,
    missingInformation: s.output.missingInformation,
    invalidationConditions: s.output.invalidationConditions,
    claimAudit: {
      totalClaims: s.claimAudit.totalClaims,
      verifiedClaims: s.claimAudit.verifiedClaims,
      unsupportedClaimsCount: s.claimAudit.unsupportedClaimsCount,
    },
    historicalCalibration: s.historicalCalibration,
  })),
  null,
  2
)}`;

      const judgeGen = await this.modelAdapter.generateStructured({
        modelId: judgeModelId,
        systemPrompt: judgeSystemPrompt,
        userPrompt: judgeUserPrompt,
        schema: judgeStructuredOutputSchema,
        temperature: 0.15,
        maxTokens: 3200,
      });

      totalTokensUsed += judgeGen.totalTokens;
      totalCostUsd += judgeGen.estimatedCostUsd;

      const { hashHex: verdictHash } = hashCanonicalObject({
        runId,
        snapshotId: snapshot.snapshotId,
        merkleRoot: snapshot.merkleRoot,
        judgeModelId: judgeGen.modelId,
        verdict: judgeGen.parsed,
      });

      const [savedVerdict] = await db
        .insert(judgeVerdicts)
        .values({
          runId,
          provider: judgeGen.provider,
          modelId: judgeGen.modelId,
          judgeVersion: '1.0.0',
          verdict: judgeGen.parsed.verdict,
          confidence: judgeGen.parsed.confidence,
          confidenceExplanation: judgeGen.parsed.confidenceExplanation,
          executiveSummary: judgeGen.parsed.executiveSummary,
          keyEvidenceIds: judgeGen.parsed.keyEvidenceIds.filter((id) => validEvidenceCodes.has(id)),
          strongestOpposingArgument: judgeGen.parsed.strongestOpposingArgument,
          disagreements: judgeGen.parsed.disagreements,
          primaryRisks: judgeGen.parsed.primaryRisks,
          invalidationConditions: judgeGen.parsed.invalidationConditions,
          evaluationCriteria: judgeGen.parsed.evaluationCriteria,
          analystContributionSummary: judgeGen.parsed.analystContributionSummary,
          judgeExplanation: judgeGen.parsed.judgeExplanation,
          rawOutput: judgeGen.parsed as unknown as Record<string, unknown>,
          tokensUsed: judgeGen.totalTokens,
          latencyMs: judgeGen.latencyMs,
          contentHash: verdictHash,
        })
        .returning();

      await this.emitRunEvent(
        runId,
        'verdict_produced',
        'stage_completed',
        `Verdict produced: ${judgeGen.parsed.verdict} (confidence ${(judgeGen.parsed.confidence * 100).toFixed(1)}%).`,
        92,
        { verdict: judgeGen.parsed.verdict, confidence: judgeGen.parsed.confidence },
        callbacks
      );

      // 5. Generate Draft Research Dossier + Immutable Version 1 Snapshot
      const slugBase = inquiry.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
      const slug = `${slugBase}-${crypto.randomBytes(4).toString('hex')}`;

      const assetsList = [inquiry.primaryAsset, ...(inquiry.comparisonAssets ?? [])];
      const [savedDossier] = await db
        .insert(dossiers)
        .values({
          authorUserId: inquiry.authorUserId,
          organizationId: inquiry.organizationId,
          inquiryId: inquiry.id,
          runId,
          verdictId: savedVerdict!.id,
          evidenceSnapshotId: snapshot.snapshotId,
          slug,
          title: inquiry.title,
          category: inquiry.category,
          executiveSummary: judgeGen.parsed.executiveSummary,
          primaryQuestion: inquiry.question,
          assets: assetsList,
          methodology: `Scry Independent Analyst Council (${submissionResults.length} specialists via ${this.modelAdapter.providerName}) + Decision Engine v1.0.0 grounded on CoinGecko canonical snapshot (${snapshot.recordCount} records, Merkle root ${snapshot.merkleRoot}).`,
          marketContext: {
            merkleRoot: snapshot.merkleRoot,
            recordCount: snapshot.recordCount,
            unavailableSources: snapshot.unavailableSources,
          },
          verdict: judgeGen.parsed.verdict,
          confidence: judgeGen.parsed.confidence,
          risks: judgeGen.parsed.primaryRisks,
          invalidationConditions: judgeGen.parsed.invalidationConditions,
          publicationState: 'ready_to_publish',
          visibility: inquiry.visibility,
          isHistoricalReplay: inquiry.isHistoricalReplay,
          currentVersion: 1,
        })
        .returning();

      const canonicalDossierObj = {
        schemaVersion: '1.0.0',
        dossierId: savedDossier!.id,
        version: 1,
        title: savedDossier!.title,
        category: savedDossier!.category,
        primaryQuestion: savedDossier!.primaryQuestion,
        executiveSummary: savedDossier!.executiveSummary,
        verdict: savedDossier!.verdict,
        confidence: savedDossier!.confidence,
        risks: savedDossier!.risks,
        invalidationConditions: savedDossier!.invalidationConditions,
        evidenceSnapshotId: snapshot.snapshotId,
        evidenceRootHash: snapshot.merkleRoot,
        verdictContentHash: verdictHash,
        analystSubmissionHashes: submissionResults.map((s) => ({
          role: s.role,
          modelId: s.modelId,
          verdict: s.output.recommendedVerdict,
          confidence: s.output.confidence,
        })),
        isHistoricalReplay: inquiry.isHistoricalReplay,
      };
      const { canonical: dossierCanonical, hashHex: dossierContentHash } = hashCanonicalObject(canonicalDossierObj);

      await db.insert(dossierVersions).values({
        dossierId: savedDossier!.id,
        versionNumber: 1,
        canonicalPayload: dossierCanonical,
        contentHash: dossierContentHash,
        evidenceRootHash: snapshot.merkleRoot,
        changeSummary: 'Initial dossier generated from Scry Analyst Council run',
        schemaVersion: '1.0.0',
        createdByUserId: inquiry.authorUserId,
      });

      for (const rec of snapshot.records) {
        await db
          .insert(dossierEvidence)
          .values({ dossierId: savedDossier!.id, evidenceRecordId: rec.id })
          .onConflictDoNothing();
      }

      await db
        .update(researchRuns)
        .set({
          status: 'completed',
          currentStage: 'dossier_prepared',
          progressPercent: 100,
          totalTokensUsed,
          estimatedCostUsd: Number(totalCostUsd.toFixed(6)),
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(researchRuns.id, runId));

      await db
        .update(researchInquiries)
        .set({ status: 'completed', updatedAt: new Date() })
        .where(eq(researchInquiries.id, inquiryId));

      await this.emitRunEvent(
        runId,
        'dossier_prepared',
        'run_completed',
        `Dossier '${savedDossier!.title}' ready to publish. Content hash: ${dossierContentHash.slice(0, 16)}...`,
        100,
        { dossierId: savedDossier!.id, dossierContentHash, merkleRoot: snapshot.merkleRoot },
        callbacks
      );

      log.info(
        {
          runId,
          dossierId: savedDossier!.id,
          verdict: judgeGen.parsed.verdict,
          totalTokensUsed,
          totalCostUsd,
        },
        'Research council run completed cleanly'
      );

      return {
        runId,
        snapshotId: snapshot.snapshotId,
        merkleRoot: snapshot.merkleRoot,
        verdictId: savedVerdict!.id,
        dossierId: savedDossier!.id,
        verdict: judgeGen.parsed.verdict,
        confidence: judgeGen.parsed.confidence,
        analystCount: submissionResults.length,
        totalTokensUsed,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await db
        .update(researchRuns)
        .set({ status: 'failed', errorMessage: msg, updatedAt: new Date() })
        .where(eq(researchRuns.id, runId));
      await db
        .update(researchInquiries)
        .set({ status: 'failed', updatedAt: new Date() })
        .where(eq(researchInquiries.id, inquiryId));
      throw err;
    }
  }
}
