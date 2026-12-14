import type { FastifyInstance } from 'fastify';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  sha256Hex,
} from '@scry/shared';
import { createAnalystSchema } from '@scry/validation';
import {
  getDb,
  eq,
  desc,
  and,
  or,
  analysts,
  analystVersions,
  analystSpecializations,
  analystToolPermissions,
  analystPerformance,
  analystSubmissions,
  analystFollowers,
} from '@scry/database';
import { requireAuth, requireScope, optionalAuth } from '../middleware/auth.js';
import { attachAnalystUsageMetrics } from '../lib/analyst-stats.js';

export async function registerAnalystRoutes(app: FastifyInstance) {
  const db = getDb();

  app.get('/api/v1/analysts', { preHandler: optionalAuth }, async (req) => {
    const q = req.query as {
      kind?: string;
      role?: string;
      mine?: string;
      scope?: string;
      includeMine?: string;
    };
    let rows;
    if (q.mine === 'true') {
      if (!req.auth?.userId) {
        return { ok: true, data: [] };
      }
      rows = await db
        .select()
        .from(analysts)
        .where(eq(analysts.ownerUserId, req.auth.userId))
        .orderBy(desc(analysts.createdAt));
    } else if (q.scope === 'scry') {
      rows = await db
        .select()
        .from(analysts)
        .where(and(eq(analysts.isPublic, true), eq(analysts.isSystemDefault, true)))
        .orderBy(desc(analysts.createdAt));
    } else if (q.scope === 'community') {
      rows = await db
        .select()
        .from(analysts)
        .where(and(eq(analysts.isPublic, true), eq(analysts.isSystemDefault, false)))
        .orderBy(desc(analysts.createdAt));
    } else if (q.includeMine === 'true' && req.auth?.userId) {
      rows = await db
        .select()
        .from(analysts)
        .where(or(eq(analysts.isPublic, true), eq(analysts.ownerUserId, req.auth.userId)))
        .orderBy(desc(analysts.createdAt));
    } else {
      rows = await db
        .select()
        .from(analysts)
        .where(eq(analysts.isPublic, true))
        .orderBy(desc(analysts.createdAt));
    }
    const filtered = rows.filter((a) => {
      if (q.kind && a.kind !== q.kind) return false;
      if (q.role && a.role !== q.role) return false;
      return true;
    });

    const withUsage = await attachAnalystUsageMetrics(filtered);

    const enriched = await Promise.all(
      withUsage.map(async (a) => {
        const specs = await db.select().from(analystSpecializations).where(eq(analystSpecializations.analystId, a.id));
        const [latestVer] = await db
          .select()
          .from(analystVersions)
          .where(eq(analystVersions.analystId, a.id))
          .orderBy(desc(analystVersions.versionNumber))
          .limit(1);
        const [perf] = await db.select().from(analystPerformance).where(eq(analystPerformance.analystId, a.id)).limit(1);
        return {
          ...a,
          displayName: a.name,
          specializations: specs.map((s) => s.specialization),
          currentVersion: latestVer
            ? { versionNumber: latestVer.versionNumber, versionTag: latestVer.versionTag, provider: latestVer.provider, modelId: latestVer.modelId }
            : null,
          performance: perf ?? null,
        };
      })
    );
    return { ok: true, data: enriched };
  });

  app.post('/api/v1/analysts', { preHandler: requireScope('analysts:write') }, async (req, reply) => {
    const parsed = createAnalystSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid analyst payload', parsed.error.flatten());
    const d = parsed.data;

    const existing = await db.select().from(analysts).where(eq(analysts.slug, d.slug));
    if (existing.length > 0) throw new ConflictError(`Analyst slug '${d.slug}' already exists`);

    const [created] = await db
      .insert(analysts)
      .values({
        ownerUserId: req.auth!.userId,
        organizationId: d.organizationId ?? null,
        slug: d.slug,
        name: d.name,
        kind: d.kind,
        role: d.role,
        description: d.description,
        isPublic: d.isPublic,
        currentVersionNumber: 1,
      })
      .returning();

    const [version] = await db
      .insert(analystVersions)
      .values({
        analystId: created!.id,
        versionNumber: 1,
        versionTag: 'v1.0.0',
        provider: d.provider,
        modelId: d.modelId,
        systemPrompt: d.systemPrompt,
        promptHash: sha256Hex(d.systemPrompt),
        parameters: { temperature: d.temperature, maxTokens: d.maxTokens },
      })
      .returning();

    for (const spec of d.specializations) {
      await db.insert(analystSpecializations).values({ analystId: created!.id, specialization: spec }).onConflictDoNothing();
    }
    for (const tool of d.toolPermissions) {
      await db.insert(analystToolPermissions).values({ analystId: created!.id, toolName: tool, allowed: true }).onConflictDoNothing();
    }

    return reply.status(201).send({ ok: true, data: { ...created, version } });
  });

  app.get('/api/v1/analysts/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [analyst] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!analyst) throw new NotFoundError('Analyst', id);
    if (!analyst.isPublic && analyst.ownerUserId !== req.auth?.userId && req.auth?.role !== 'platform_admin') {
      throw new ForbiddenError('This analyst is private');
    }
    const [enrichedWithUsage] = await attachAnalystUsageMetrics([analyst]);
    const versions = await db
      .select()
      .from(analystVersions)
      .where(eq(analystVersions.analystId, id))
      .orderBy(desc(analystVersions.versionNumber));
    const specs = await db.select().from(analystSpecializations).where(eq(analystSpecializations.analystId, id));
    const tools = await db.select().from(analystToolPermissions).where(eq(analystToolPermissions.analystId, id));
    const perf = await db.select().from(analystPerformance).where(eq(analystPerformance.analystId, id));
    const followersRows = await db.select().from(analystFollowers).where(eq(analystFollowers.analystId, id));
    const isFollowing = req.auth?.userId
      ? followersRows.some((f) => f.userId === req.auth!.userId)
      : false;
    return {
      ok: true,
      data: {
        ...analyst,
        displayName: analyst.name,
        creatorProfile: enrichedWithUsage?.creatorProfile ?? null,
        usageUserCount: enrichedWithUsage?.usageUserCount ?? 0,
        usageRunCount: enrichedWithUsage?.usageRunCount ?? 0,
        specializations: specs.map((s) => s.specialization),
        toolPermissions: tools,
        versions,
        performance: perf,
        followerCount: followersRows.length,
        isFollowing,
      },
    };
  });

  app.patch('/api/v1/analysts/:id', { preHandler: requireScope('analysts:write') }, async (req) => {
    const { id } = req.params as { id: string };
    const [existing] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!existing) throw new NotFoundError('Analyst', id);
    if (existing.ownerUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin') {
      throw new ForbiddenError('Not authorized to edit this analyst');
    }
    const body = (req.body || {}) as { name?: string; description?: string; isPublic?: boolean; status?: string };
    const [updated] = await db
      .update(analysts)
      .set({
        name: body.name ?? existing.name,
        description: body.description ?? existing.description,
        isPublic: body.isPublic ?? existing.isPublic,
        status: body.status ?? existing.status,
        updatedAt: new Date(),
      })
      .where(eq(analysts.id, id))
      .returning();
    return { ok: true, data: updated };
  });

  app.post('/api/v1/analysts/:id/versions', { preHandler: requireScope('analysts:write') }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const [existing] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!existing) throw new NotFoundError('Analyst', id);
    if (existing.ownerUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin') {
      throw new ForbiddenError('Not authorized to version this analyst');
    }
    const body = (req.body || {}) as { provider?: string; modelId?: string; systemPrompt?: string; parameters?: Record<string, unknown>; versionTag?: string };
    if (!body.systemPrompt || body.systemPrompt.length < 20) {
      throw new ValidationError('systemPrompt (>=20 chars) is required for a new version');
    }
    const nextNum = existing.currentVersionNumber + 1;
    const [ver] = await db
      .insert(analystVersions)
      .values({
        analystId: id,
        versionNumber: nextNum,
        versionTag: body.versionTag || `v${nextNum}.0.0`,
        provider: body.provider || 'groq',
        modelId: body.modelId || 'openai/gpt-oss-120b',
        systemPrompt: body.systemPrompt,
        promptHash: sha256Hex(body.systemPrompt),
        parameters: body.parameters ?? { temperature: 0.2, maxTokens: 2400 },
      })
      .returning();
    await db.update(analysts).set({ currentVersionNumber: nextNum, updatedAt: new Date() }).where(eq(analysts.id, id));
    return reply.status(201).send({ ok: true, data: ver });
  });

  app.get('/api/v1/analysts/:id/performance', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [analyst] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!analyst) throw new NotFoundError('Analyst', id);
    if (!analyst.isPublic && analyst.ownerUserId !== req.auth?.userId && req.auth?.role !== 'platform_admin') {
      throw new ForbiddenError('This analyst is private');
    }
    const rows = await db.select().from(analystPerformance).where(eq(analystPerformance.analystId, id));
    return { ok: true, data: rows };
  });

  app.get('/api/v1/analysts/:id/history', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [analyst] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!analyst) throw new NotFoundError('Analyst', id);
    if (!analyst.isPublic && analyst.ownerUserId !== req.auth?.userId && req.auth?.role !== 'platform_admin') {
      throw new ForbiddenError('This analyst is private');
    }
    const subs = await db
      .select()
      .from(analystSubmissions)
      .where(eq(analystSubmissions.analystId, id))
      .orderBy(desc(analystSubmissions.createdAt))
      .limit(50);
    return { ok: true, data: subs };
  });

  app.post('/api/v1/analysts/:id/follow', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [analyst] = await db.select().from(analysts).where(eq(analysts.id, id));
    if (!analyst) throw new NotFoundError('Analyst', id);
    if (!analyst.isPublic && analyst.ownerUserId !== req.auth!.userId) {
      throw new ForbiddenError('Cannot follow a private analyst');
    }
    const existing = await db
      .select()
      .from(analystFollowers)
      .where(and(eq(analystFollowers.analystId, id), eq(analystFollowers.userId, req.auth!.userId)));
    if (existing.length > 0) {
      await db.delete(analystFollowers).where(eq(analystFollowers.id, existing[0]!.id));
      return { ok: true, data: { following: false } };
    }
    await db.insert(analystFollowers).values({ analystId: id, userId: req.auth!.userId });
    return { ok: true, data: { following: true } };
  });
}
