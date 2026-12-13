import type { FastifyInstance } from 'fastify';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  hashCanonicalObject,
  sha256Hex,
} from '@scry/shared';
import { createForecastSchema, createDisputeSchema } from '@scry/validation';
import {
  getDb,
  eq,
  and,
  or,
  asc,
  desc,
  forecasts,
  forecastVersions,
  forecastConditions,
  forecastEvaluations,
  forecastOutcomes,
  forecastDisputes,
  discussionThreads,
  comments,
  userProfiles,
  evidenceSnapshots,
  chainRecords,
  transactionRecords,
} from '@scry/database';
import { OutcomeEvaluationEngine } from '@scry/evaluation';
import { ReputationService } from '@scry/reputation';
import {
  FORECAST_TYPE_CODES,
  OUTCOME_RESULT_CODES,
  SolanaCommitmentClient,
  buildCommitOutcomeIx,
  buildOpenDisputeIx,
  buildRegisterForecastIx,
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from '@scry/solana';
import { requireAuth, requireScope, optionalAuth } from '../middleware/auth.js';

export async function registerForecastRoutes(
  app: FastifyInstance,
  evaluator: OutcomeEvaluationEngine,
  reputation: ReputationService
) {
  const db = getDb();

  app.post('/api/v1/forecasts', { preHandler: requireScope('forecasts:write') }, async (req, reply) => {
    const parsed = createForecastSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid forecast payload', parsed.error.flatten());
    const d = parsed.data;

    const resolutionAt = d.resolutionAt
      ? new Date(d.resolutionAt)
      : new Date(Date.now() + d.horizonSeconds * 1000);

    // Anti-gaming duplicate forecast check
    const dedupeKey = sha256Hex(
      `${req.auth!.userId}:${d.asset.coingeckoId || d.asset.contractAddress || d.asset.symbol}:${d.forecastType}:${d.targetValue ?? ''}:${resolutionAt.toISOString().slice(0, 13)}`
    );
    const dup = await db.select().from(forecasts).where(eq(forecasts.dedupeKey, dedupeKey));
    if (dup.length > 0) {
      throw new ConflictError('Duplicate forecast detected for same asset, type, target, and resolution window');
    }

    const { canonical, hashHex } = hashCanonicalObject({
      schemaVersion: '1.0.0',
      authorUserId: req.auth!.userId,
      subject: d.subject,
      asset: d.asset,
      comparisonAsset: d.comparisonAsset ?? null,
      forecastType: d.forecastType,
      decisionType: d.decisionType,
      direction: d.direction ?? null,
      startingValue: d.startingValue ?? null,
      targetValue: d.targetValue ?? null,
      targetRangeLow: d.targetRangeLow ?? null,
      targetRangeHigh: d.targetRangeHigh ?? null,
      probability: d.probability,
      confidence: d.confidence,
      resolutionAt: resolutionAt.toISOString(),
      successCriteria: d.successCriteria,
      isHistoricalReplay: d.isHistoricalReplay,
    });

    const [created] = await db
      .insert(forecasts)
      .values({
        authorUserId: req.auth!.userId,
        dossierId: d.dossierId ?? null,
        evidenceSnapshotId: d.evidenceSnapshotId ?? null,
        subject: d.subject,
        asset: d.asset as Record<string, unknown>,
        comparisonAsset: (d.comparisonAsset as Record<string, unknown> | undefined) ?? null,
        forecastType: d.forecastType,
        decisionType: d.decisionType,
        direction: d.direction ?? null,
        startingValue: d.startingValue ?? null,
        targetValue: d.targetValue ?? null,
        targetRangeLow: d.targetRangeLow ?? null,
        targetRangeHigh: d.targetRangeHigh ?? null,
        probability: d.probability,
        confidence: d.confidence,
        horizonSeconds: d.horizonSeconds,
        resolutionAt,
        evaluationMethodology: d.evaluationMethodology,
        evaluatorVersion: d.evaluatorVersion,
        visibility: d.visibility,
        isHistoricalReplay: d.isHistoricalReplay,
        historicalOriginAt: d.historicalOriginAt ? new Date(d.historicalOriginAt) : null,
        dedupeKey,
        contentHash: hashHex,
      })
      .returning();

    await db.insert(forecastVersions).values({
      forecastId: created!.id,
      versionNumber: 1,
      canonicalPayload: canonical,
      contentHash: hashHex,
    });

    await db.insert(forecastConditions).values({
      forecastId: created!.id,
      successCriteria: d.successCriteria,
      failureCriteria: d.failureCriteria,
      invalidationCriteria: d.invalidationCriteria,
      dataSourceRules: { source: 'coingecko', timezone: 'UTC' },
    });

    return reply.status(201).send({ ok: true, data: created });
  });

  app.get('/api/v1/forecasts', { preHandler: optionalAuth }, async (req) => {
    const q = req.query as { status?: string; decisionType?: string; limit?: string };
    const visibilityCond = req.auth?.userId
      ? or(eq(forecasts.visibility, 'public'), eq(forecasts.authorUserId, req.auth.userId))
      : eq(forecasts.visibility, 'public');
    const conditions = [visibilityCond];
    if (q.status) conditions.push(eq(forecasts.status, q.status));
    if (q.decisionType) conditions.push(eq(forecasts.decisionType, q.decisionType));

    const visible = await db
      .select()
      .from(forecasts)
      .where(and(...conditions))
      .orderBy(desc(forecasts.createdAt))
      .limit(Math.min(Number(q.limit || 50), 100));
    return { ok: true, data: visible };
  });

  app.get('/api/v1/forecasts/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, id));
    if (!fc) throw new NotFoundError('Forecast', id);
    if (fc.visibility !== 'public' && fc.authorUserId !== req.auth?.userId) {
      throw new ForbiddenError('Private forecast');
    }
    const [conditions] = await db.select().from(forecastConditions).where(eq(forecastConditions.forecastId, id));
    const [outcome] = await db.select().from(forecastOutcomes).where(eq(forecastOutcomes.forecastId, id));
    const evals = await db.select().from(forecastEvaluations).where(eq(forecastEvaluations.forecastId, id));
    const disputes = await db.select().from(forecastDisputes).where(eq(forecastDisputes.forecastId, id));
    return { ok: true, data: { ...fc, conditions, outcome: outcome ?? null, evaluations: evals, disputes } };
  });

  app.post('/api/v1/forecasts/:id/publish', { preHandler: requireScope('forecasts:write') }, async (req) => {
    const { id } = req.params as { id: string };
    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, id));
    if (!fc) throw new NotFoundError('Forecast', id);
    if (fc.authorUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin') {
      throw new ForbiddenError('Only forecast author can publish');
    }
    if (fc.visibility === 'private' || fc.visibility === 'organization') {
      throw new ForbiddenError('Private forecasts cannot be committed publicly onchain');
    }
    if (fc.onchainPda) throw new ConflictError('Forecast is already committed onchain');

    const solana = new SolanaCommitmentClient();
    const authority = solana.loadAuthorityKeypair();
    const [snap] = fc.evidenceSnapshotId
      ? await db.select().from(evidenceSnapshots).where(eq(evidenceSnapshots.id, fc.evidenceSnapshotId))
      : [];
    const [cond] = await db.select().from(forecastConditions).where(eq(forecastConditions.forecastId, id));

    const evidenceRootHashHex = snap?.merkleRoot || sha256Hex(`forecast_evidence:${id}`);
    const resolutionConditionHashHex = hashCanonicalObject(cond?.successCriteria ?? {}).hashHex;

    const { instruction, pda } = buildRegisterForecastIx({
      author: authority.publicKey,
      forecastId: id,
      subjectHashHex: sha256Hex(fc.subject),
      forecastTypeCode: FORECAST_TYPE_CODES[fc.forecastType] ?? 0,
      contentHashHex: fc.contentHash,
      evidenceRootHashHex,
      resolutionConditionHashHex,
      resolutionTimestamp: Math.floor(fc.resolutionAt.getTime() / 1000),
      programId: solana.programId,
    });

    const txResult = await solana.sendWithKeypair(authority, [instruction]);

    await db
      .update(forecasts)
      .set({
        status: 'published',
        publishedAt: new Date(),
        onchainPda: pda.toBase58(),
        txSignature: txResult.signature,
        updatedAt: new Date(),
      })
      .where(eq(forecasts.id, id));

    await db.insert(transactionRecords).values({
      network: solana.network,
      signature: txResult.signature,
      instructionName: 'register_forecast',
      signerWallet: authority.publicKey.toBase58(),
      status: 'confirmed',
      slot: txResult.slot,
      confirmedAt: new Date(),
      metadata: { forecastId: id },
    });

    await db
      .insert(chainRecords)
      .values({
        network: solana.network,
        programId: solana.programId.toBase58(),
        recordType: 'forecast',
        offchainId: id,
        pdaAddress: pda.toBase58(),
        authorWallet: authority.publicKey.toBase58(),
        contentHash: fc.contentHash,
        evidenceRootHash: evidenceRootHashHex,
        txSignature: txResult.signature,
        slot: txResult.slot,
      })
      .onConflictDoNothing();

    return {
      ok: true,
      data: {
        published: true,
        network: solana.network,
        pdaAddress: pda.toBase58(),
        txSignature: txResult.signature,
        explorerTxUrl: txResult.explorerUrl,
        explorerPdaUrl: getExplorerAddressUrl(pda.toBase58(), solana.network),
      },
    };
  });

  app.post('/api/v1/forecasts/:id/evaluate', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { force?: boolean; commitOnchain?: boolean };
    const result = await evaluator.evaluateForecastById(id, { force: Boolean(body.force) });
    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, id));

    let onchainOutcome: Record<string, unknown> | null = null;
    if ((body.commitOnchain ?? true) && fc?.onchainPda) {
      const solana = new SolanaCommitmentClient();
      const existing = await solana.fetchOutcomeOnchain(id);
      if (!existing) {
        const authority = solana.loadAuthorityKeypair();
        const { instruction, pda } = buildCommitOutcomeIx({
          evaluator: authority.publicKey,
          forecastId: id,
          outcomeHashHex: result.outcome.outcomeHash,
          evidenceReferenceHashHex: result.outcome.evidenceReferenceHash,
          evaluatorVersion: 1,
          resultCategoryCode: OUTCOME_RESULT_CODES[result.outcome.result] ?? 5,
          programId: solana.programId,
        });
        const tx = await solana.sendWithKeypair(authority, [instruction]);
        await db
          .update(forecastOutcomes)
          .set({ onchainPda: pda.toBase58(), txSignature: tx.signature })
          .where(eq(forecastOutcomes.id, result.outcome.id));
        onchainOutcome = {
          pdaAddress: pda.toBase58(),
          txSignature: tx.signature,
          explorerTxUrl: tx.explorerUrl,
          explorerPdaUrl: getExplorerAddressUrl(pda.toBase58(), solana.network),
        };
      }
    }

    let updatedReputation = null;
    if (fc) {
      updatedReputation = await reputation.recalculateForResearcher(fc.authorUserId);
      await reputation.rebuildRankings();
    }

    return {
      ok: true,
      data: {
        evaluation: result.evaluation,
        outcome: result.outcome,
        onchainOutcome,
        updatedReputation,
      },
    };
  });

  app.get('/api/v1/forecasts/:id/evaluations', async (req) => {
    const { id } = req.params as { id: string };
    const rows = await db
      .select()
      .from(forecastEvaluations)
      .where(eq(forecastEvaluations.forecastId, id))
      .orderBy(desc(forecastEvaluations.evaluatedAt));
    return { ok: true, data: rows };
  });

  app.get('/api/v1/forecasts/:id/outcome', async (req) => {
    const { id } = req.params as { id: string };
    const [outcome] = await db.select().from(forecastOutcomes).where(eq(forecastOutcomes.forecastId, id));
    if (!outcome) throw new NotFoundError('Outcome for forecast', id);
    return { ok: true, data: outcome };
  });

  app.post('/api/v1/forecasts/:id/disputes', { preHandler: requireAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const parsed = createDisputeSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid dispute payload', parsed.error.flatten());

    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, id));
    if (!fc) throw new NotFoundError('Forecast', id);

    let onchainPda: string | null = null;
    let txSignature: string | null = null;
    const commitOnchain = Boolean((req.body as { commitOnchain?: boolean }).commitOnchain);
    if (commitOnchain) {
      const solana = new SolanaCommitmentClient();
      const authority = solana.loadAuthorityKeypair();
      const { instruction, pda } = buildOpenDisputeIx({
        challenger: authority.publicKey,
        recordId: id,
        recordTypeCode: 1,
        reasonHashHex: sha256Hex(parsed.data.reason),
        programId: solana.programId,
      });
      const tx = await solana.sendWithKeypair(authority, [instruction]);
      onchainPda = pda.toBase58();
      txSignature = tx.signature;
    }

    const [dispute] = await db
      .insert(forecastDisputes)
      .values({
        forecastId: id,
        challengerUserId: req.auth!.userId,
        reasonCategory: parsed.data.reasonCategory,
        reason: parsed.data.reason,
        supportingEvidence: parsed.data.supportingEvidence,
        onchainPda,
        txSignature,
      })
      .returning();

    await db.update(forecasts).set({ status: 'disputed', updatedAt: new Date() }).where(eq(forecasts.id, id));

    return reply.status(201).send({
      ok: true,
      data: {
        ...dispute,
        explorerTxUrl: txSignature ? getExplorerTxUrl(txSignature) : null,
      },
    });
  });

  app.get('/api/v1/forecasts/:id/disputes', async (req) => {
    const { id } = req.params as { id: string };
    const rows = await db
      .select()
      .from(forecastDisputes)
      .where(eq(forecastDisputes.forecastId, id))
      .orderBy(desc(forecastDisputes.openedAt));
    const enriched = await Promise.all(
      rows.map(async (d) => {
        const [p] = await db
          .select({ displayName: userProfiles.displayName, handle: userProfiles.handle })
          .from(userProfiles)
          .where(eq(userProfiles.userId, d.challengerUserId));
        return {
          ...d,
          challengerName: p?.displayName ?? 'Researcher',
          challengerHandle: p?.handle ?? null,
          explorerTxUrl: d.txSignature ? getExplorerTxUrl(d.txSignature) : null,
        };
      })
    );
    return { ok: true, data: enriched };
  });

  app.get('/api/v1/forecasts/:id/comments', async (req) => {
    const { id } = req.params as { id: string };
    const [thread] = await db
      .select()
      .from(discussionThreads)
      .where(and(eq(discussionThreads.targetType, 'forecast'), eq(discussionThreads.targetId, id)))
      .limit(1);
    if (!thread) return { ok: true, data: [] };

    const rows = await db
      .select()
      .from(comments)
      .where(eq(comments.threadId, thread.id))
      .orderBy(asc(comments.createdAt));

    const enriched = await Promise.all(
      rows.map(async (c) => {
        const [p] = await db
          .select({ displayName: userProfiles.displayName, handle: userProfiles.handle })
          .from(userProfiles)
          .where(eq(userProfiles.userId, c.authorUserId));
        return {
          ...c,
          authorName: p?.displayName ?? 'Researcher',
          authorHandle: p?.handle ?? null,
        };
      })
    );
    return { ok: true, data: enriched };
  });

  app.post('/api/v1/forecasts/:id/comments', { preHandler: requireAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { body?: string; parentCommentId?: string | null };
    if (!body.body || body.body.trim().length < 2) {
      throw new ValidationError('Comment body is required');
    }
    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, id));
    if (!fc) throw new NotFoundError('Forecast', id);

    let [thread] = await db
      .select()
      .from(discussionThreads)
      .where(and(eq(discussionThreads.targetType, 'forecast'), eq(discussionThreads.targetId, id)))
      .limit(1);

    if (!thread) {
      [thread] = await db
        .insert(discussionThreads)
        .values({
          targetType: 'forecast',
          targetId: id,
          title: fc.subject.slice(0, 180),
          authorUserId: fc.authorUserId,
        })
        .returning();
    }

    const [created] = await db
      .insert(comments)
      .values({
        threadId: thread!.id,
        authorUserId: req.auth!.userId,
        parentCommentId: body.parentCommentId || null,
        body: body.body.trim(),
      })
      .returning();

    const [p] = await db
      .select({ displayName: userProfiles.displayName, handle: userProfiles.handle })
      .from(userProfiles)
      .where(eq(userProfiles.userId, req.auth!.userId));

    return reply.status(201).send({
      ok: true,
      data: {
        ...created,
        authorName: p?.displayName ?? 'Researcher',
        authorHandle: p?.handle ?? null,
      },
    });
  });
}
