import type { FastifyInstance } from 'fastify';
import crypto from 'node:crypto';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  hashCanonicalObject,
} from '@scry/shared';
import {
  createInquirySchema,
  analystStructuredOutputSchema,
} from '@scry/validation';
import {
  getDb,
  eq,
  and,
  desc,
  asc,
  inArray,
  researchInquiries,
  researchRuns,
  researchRunEvents,
  analystSubmissions,
  judgeVerdicts,
  analysts,
  evidenceRecords,
  dossiers,
} from '@scry/database';
import { ResearchOrchestrator } from '@scry/research';
import { auditAnalystClaims } from '@scry/analysts';
import { requireScope, optionalAuth, assertOrgMember } from '../middleware/auth.js';

export async function registerResearchRoutes(
  app: FastifyInstance,
  orchestrator: ResearchOrchestrator,
  enqueueResearch?: (data: { inquiryId: string; runId: string }) => Promise<void>
) {
  const db = getDb();

  app.post('/api/v1/research/inquiries', { preHandler: requireScope('research:write') }, async (req, reply) => {
    const parsed = createInquirySchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid inquiry payload', parsed.error.flatten());
    const data = parsed.data;

    if (data.organizationId) {
      const isMember = await assertOrgMember(req.auth!.userId, data.organizationId);
      if (!isMember) throw new ForbiddenError('Not a member of specified organization');
    }

    let selectedAnalystIds = Array.from(new Set(data.analystIds ?? []));
    if (selectedAnalystIds.length > 0) {
      const requestedAnalysts = await db
        .select()
        .from(analysts)
        .where(inArray(analysts.id, selectedAnalystIds));
      const unauthorized = requestedAnalysts.find(
        (a) => !a.isPublic && a.ownerUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin'
      );
      if (unauthorized) {
        throw new ForbiddenError('Cannot include a private analyst owned by another user');
      }
      selectedAnalystIds = requestedAnalysts.map((a) => a.id);
    } else if (data.specialistRoles && data.specialistRoles.length > 0) {
      const matched = await db
        .select()
        .from(analysts)
        .where(and(eq(analysts.isSystemDefault, true), inArray(analysts.role, data.specialistRoles)));
      selectedAnalystIds = matched.map((a) => a.id);
    }

    const [created] = await db
      .insert(researchInquiries)
      .values({
        authorUserId: req.auth!.userId,
        organizationId: data.organizationId ?? null,
        title: data.title,
        question: data.question,
        category: data.category,
        decisionType: data.decisionType,
        primaryAsset: data.primaryAsset as Record<string, unknown>,
        comparisonAssets: data.comparisonAssets as Record<string, unknown>[],
        network: data.network,
        horizonHours: data.horizonHours ?? null,
        horizonLabel: data.horizonLabel,
        depth: data.depth,
        requiredEvidence: data.requiredEvidence,
        selectedAnalystIds,
        visibility: data.visibility,
        evaluationMethod: data.evaluationMethod ?? null,
        targetConditions: data.targetConditions ?? null,
        invalidationConditions: data.invalidationConditions,
        userContext: data.userContext ?? null,
        isHistoricalReplay: data.isHistoricalReplay,
        historicalSnapshotTimestamp: data.historicalSnapshotTimestamp
          ? new Date(data.historicalSnapshotTimestamp)
          : null,
      })
      .returning();

    return reply.status(201).send({ ok: true, data: created });
  });

  app.get('/api/v1/research/inquiries', { preHandler: optionalAuth }, async (req) => {
    const rows = await db.select().from(researchInquiries).orderBy(desc(researchInquiries.createdAt)).limit(50);
    const visible = rows.filter(
      (r) => r.visibility === 'public' || r.authorUserId === req.auth?.userId
    );
    return { ok: true, data: visible };
  });

  app.get('/api/v1/research/inquiries/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [inquiry] = await db.select().from(researchInquiries).where(eq(researchInquiries.id, id));
    if (!inquiry) throw new NotFoundError('Research inquiry', id);
    if (inquiry.visibility !== 'public' && inquiry.authorUserId !== req.auth?.userId) {
      const orgOk = inquiry.organizationId && req.auth
        ? await assertOrgMember(req.auth.userId, inquiry.organizationId)
        : false;
      if (!orgOk) throw new ForbiddenError('Private research inquiry');
    }
    const runs = await db.select().from(researchRuns).where(eq(researchRuns.inquiryId, id)).orderBy(desc(researchRuns.createdAt));
    return { ok: true, data: { ...inquiry, runs } };
  });

  app.post('/api/v1/research/inquiries/:id/run', { preHandler: requireScope('research:write') }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const sync = String((req.query as { sync?: string }).sync || '') === 'true';

    const [inquiry] = await db.select().from(researchInquiries).where(eq(researchInquiries.id, id));
    if (!inquiry) throw new NotFoundError('Research inquiry', id);
    if (inquiry.authorUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin') {
      throw new ForbiddenError('Only the inquiry author can launch a research run');
    }

    const traceId = `scry_${crypto.randomBytes(8).toString('hex')}`;
    const [run] = await db
      .insert(researchRuns)
      .values({
        inquiryId: id,
        executionTraceId: traceId,
        status: 'queued',
        currentStage: 'queued',
        progressPercent: 0,
      })
      .returning();

    if (sync || !enqueueResearch) {
      const result = await orchestrator.executeInquiryRun(id, run!.id);
      return reply.status(200).send({ ok: true, data: result });
    }

    await enqueueResearch({ inquiryId: id, runId: run!.id });
    return reply.status(202).send({
      ok: true,
      data: {
        id: run!.id,
        runId: run!.id,
        executionTraceId: traceId,
        status: 'queued',
        eventsUrl: `/api/v1/research/runs/${run!.id}/events`,
      },
    });
  });

  app.get('/api/v1/research/runs/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [run] = await db.select().from(researchRuns).where(eq(researchRuns.id, id));
    if (!run) throw new NotFoundError('Research run', id);
    const [inquiry] = await db.select().from(researchInquiries).where(eq(researchInquiries.id, run.inquiryId));
    if (inquiry && inquiry.visibility !== 'public' && inquiry.authorUserId !== req.auth?.userId) {
      throw new ForbiddenError('Private research run');
    }
    const [dossier] = await db
      .select({ id: dossiers.id, publicationState: dossiers.publicationState })
      .from(dossiers)
      .where(eq(dossiers.runId, id))
      .limit(1);
    return {
      ok: true,
      data: {
        ...run,
        dossierId: dossier?.id ?? null,
        dossierPublicationState: dossier?.publicationState ?? null,
        inquiry: inquiry
          ? {
              id: inquiry.id,
              title: inquiry.title,
              question: inquiry.question,
              category: inquiry.category,
              decisionType: inquiry.decisionType,
              primaryAsset: inquiry.primaryAsset,
            }
          : null,
      },
    };
  });

  app.get('/api/v1/research/runs/:id/events', { preHandler: optionalAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const [run] = await db.select().from(researchRuns).where(eq(researchRuns.id, id));
    if (!run) throw new NotFoundError('Research run', id);
    const [inquiry] = await db.select().from(researchInquiries).where(eq(researchInquiries.id, run.inquiryId));
    if (inquiry && inquiry.visibility !== 'public' && inquiry.authorUserId !== req.auth?.userId) {
      throw new ForbiddenError('Private research run');
    }

    const accept = req.headers.accept || '';
    const fetchEvents = () =>
      db
        .select()
        .from(researchRunEvents)
        .where(eq(researchRunEvents.runId, id))
        .orderBy(asc(researchRunEvents.createdAt));

    const initialEvents = await fetchEvents();

    if (accept.includes('text/event-stream')) {
      reply.hijack();
      const origin = req.headers.origin;
      const sseHeaders: Record<string, string> = {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      };
      if (origin) {
        sseHeaders['Access-Control-Allow-Origin'] = origin;
        sseHeaders['Access-Control-Allow-Credentials'] = 'true';
        sseHeaders['Vary'] = 'Origin';
      } else {
        sseHeaders['Access-Control-Allow-Origin'] = '*';
      }

      reply.raw.writeHead(200, sseHeaders);
      const sentIds = new Set<string>();
      for (const ev of initialEvents) {
        sentIds.add(ev.id);
        reply.raw.write(`id: ${ev.id}\ndata: ${JSON.stringify(ev)}\n\n`);
      }

      if (run.status === 'completed' || run.status === 'failed') {
        reply.raw.end();
        return reply;
      }

      let closed = false;
      const startedAt = Date.now();
      const MAX_STREAM_MS = 5 * 60 * 1000;

      const cleanup = (pollTimer: NodeJS.Timeout, pingTimer: NodeJS.Timeout) => {
        if (closed) return;
        closed = true;
        clearInterval(pollTimer);
        clearInterval(pingTimer);
        if (!reply.raw.writableEnded) reply.raw.end();
      };

      const pingTimer = setInterval(() => {
        if (!closed && !reply.raw.writableEnded) {
          reply.raw.write(': keepalive\n\n');
        }
      }, 15_000);

      const pollTimer = setInterval(async () => {
        if (closed) return;
        try {
          const latestEvents = await fetchEvents();
          for (const ev of latestEvents) {
            if (!sentIds.has(ev.id)) {
              sentIds.add(ev.id);
              reply.raw.write(`id: ${ev.id}\ndata: ${JSON.stringify(ev)}\n\n`);
            }
          }
          const [latestRun] = await db.select({ status: researchRuns.status }).from(researchRuns).where(eq(researchRuns.id, id));
          if (
            !latestRun ||
            latestRun.status === 'completed' ||
            latestRun.status === 'failed' ||
            Date.now() - startedAt > MAX_STREAM_MS
          ) {
            cleanup(pollTimer, pingTimer);
          }
        } catch {
          cleanup(pollTimer, pingTimer);
        }
      }, 1500);

      req.raw.on('close', () => cleanup(pollTimer, pingTimer));
      return reply;
    }

    return { ok: true, data: initialEvents };
  });

  app.get('/api/v1/research/runs/:id/analysts', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const subs = await db
      .select()
      .from(analystSubmissions)
      .where(eq(analystSubmissions.runId, id))
      .orderBy(asc(analystSubmissions.createdAt));
    return { ok: true, data: subs };
  });

  app.post('/api/v1/research/runs/:id/human-submission', { preHandler: requireScope('research:write') }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const [run] = await db.select().from(researchRuns).where(eq(researchRuns.id, id));
    if (!run) throw new NotFoundError('Research run', id);

    const parsed = analystStructuredOutputSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid human analyst submission', parsed.error.flatten());

    const snapshotRecords = run.evidenceSnapshotId
      ? await db.select().from(evidenceRecords).where(eq(evidenceRecords.snapshotId, run.evidenceSnapshotId))
      : [];
    const validCodes = new Set(snapshotRecords.map((r) => r.evidenceCode));
    const claimAudit = auditAnalystClaims(parsed.data, validCodes);
    const { hashHex } = hashCanonicalObject({ runId: id, userId: req.auth!.userId, output: parsed.data });

    const [saved] = await db
      .insert(analystSubmissions)
      .values({
        runId: id,
        authorUserId: req.auth!.userId,
        role: 'human_analyst',
        kind: 'human',
        conclusion: parsed.data.conclusion,
        recommendedVerdict: parsed.data.recommendedVerdict,
        confidence: parsed.data.confidence,
        supportingArguments: parsed.data.supportingArguments,
        contradictingArguments: parsed.data.contradictingArguments,
        evidenceReferences: parsed.data.evidenceReferences,
        unsupportedClaimsCount: claimAudit.unsupportedClaimsCount,
        risks: parsed.data.risks,
        missingInformation: parsed.data.missingInformation,
        invalidationConditions: parsed.data.invalidationConditions,
        suggestedEvaluationMethod: parsed.data.suggestedEvaluationMethod,
        rawOutput: parsed.data as unknown as Record<string, unknown>,
        contentHash: hashHex,
      })
      .returning();

    return reply.status(201).send({ ok: true, data: { submission: saved, claimAudit } });
  });

  app.get('/api/v1/research/runs/:id/verdict', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [verdict] = await db.select().from(judgeVerdicts).where(eq(judgeVerdicts.runId, id));
    if (!verdict) throw new NotFoundError('Judge verdict for run', id);
    return { ok: true, data: verdict };
  });
}
