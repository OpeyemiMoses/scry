import type { FastifyInstance } from 'fastify';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  generateApiKey,
  generateSecureToken,
  hashCanonicalObject,
  sha256Hex,
} from '@scry/shared';
import {
  createAlertSchema,
  createApiKeySchema,
  createBountySchema,
  createOrganizationSchema,
  createWebhookSchema,
} from '@scry/validation';
import {
  getDb,
  eq,
  desc,
  asc,
  and,
  reputationScores,
  performanceMetrics,
  rankings,
  userProfiles,
  dossiers,
  forecasts,
  analysts,
  analystFollowers,
  follows,
  bookmarks,
  reactions,
  watchlists,
  notifications,
  notificationPreferences,
  alerts,
  alertConditions,
  bounties,
  bountyContributions,
  subscriptionPlans,
  organizations,
  organizationMembers,
  apiKeys,
  apiUsage,
  webhooks,
  auditLogs,
  providerHealth,
  jobRecords,
  forecastDisputes,
  transactionRecords,
} from '@scry/database';
import { SolanaCommitmentClient, buildCreateBountyIx, getExplorerAddressUrl } from '@scry/solana';
import { requireAuth, requireAdmin, optionalAuth } from '../middleware/auth.js';
import {
  attachDossierEngagementCounts,
  countBookmarksForTarget,
  countReactionsForTarget,
} from '../lib/dossier-counts.js';

export async function registerPlatformRoutes(app: FastifyInstance) {
  const db = getDb();

  // ==================== DISCOVER & RESEARCHERS ====================
  app.get('/api/v1/discover', async () => {
    const [recentDossiers, recentForecasts, topRankings, publicAnalysts] = await Promise.all([
      db.select().from(dossiers).where(eq(dossiers.visibility, 'public')).orderBy(desc(dossiers.createdAt)).limit(12),
      db.select().from(forecasts).where(eq(forecasts.visibility, 'public')).orderBy(desc(forecasts.createdAt)).limit(12),
      db.select().from(rankings).orderBy(asc(rankings.rank)).limit(10),
      db.select().from(analysts).where(eq(analysts.isPublic, true)).limit(12),
    ]);
    return {
      ok: true,
      data: {
        featuredDossiers: await attachDossierEngagementCounts(recentDossiers),
        recentForecasts,
        topRankings,
        analysts: publicAnalysts,
      },
    };
  });

  app.get('/api/v1/researchers', async () => {
    const profiles = await db.select().from(userProfiles).orderBy(desc(userProfiles.createdAt)).limit(50);
    const enriched = await Promise.all(
      profiles.map(async (p) => {
        const [rep] = await db.select().from(reputationScores).where(eq(reputationScores.userId, p.userId));
        return { ...p, reputation: rep ?? null };
      })
    );
    return { ok: true, data: enriched };
  });

  app.get('/api/v1/researchers/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, id));
    if (!profile) throw new NotFoundError('Researcher', id);
    const [rep] = await db.select().from(reputationScores).where(eq(reputationScores.userId, id));
    const pubDossiers = await db
      .select()
      .from(dossiers)
      .where(and(eq(dossiers.authorUserId, id), eq(dossiers.visibility, 'public')))
      .orderBy(desc(dossiers.createdAt));
    const pubForecasts = await db
      .select()
      .from(forecasts)
      .where(and(eq(forecasts.authorUserId, id), eq(forecasts.visibility, 'public')))
      .orderBy(desc(forecasts.createdAt));
    const followerRows = await db
      .select()
      .from(follows)
      .where(and(eq(follows.targetType, 'researcher'), eq(follows.targetId, id)));
    const isFollowing = req.auth?.userId
      ? followerRows.some((f) => f.followerUserId === req.auth!.userId)
      : false;
    return {
      ok: true,
      data: {
        profile,
        reputation: rep ?? null,
        dossiers: await attachDossierEngagementCounts(pubDossiers),
        forecasts: pubForecasts,
        followerCount: followerRows.length,
        isFollowing,
      },
    };
  });

  // ==================== REPUTATION & RANKINGS ====================
  app.get('/api/v1/reputation/:researcherId', async (req) => {
    const { researcherId } = req.params as { researcherId: string };
    const [score] = await db.select().from(reputationScores).where(eq(reputationScores.userId, researcherId));
    const breakdown = await db.select().from(performanceMetrics).where(eq(performanceMetrics.subjectId, researcherId));
    return { ok: true, data: { summary: score ?? null, byCategory: breakdown } };
  });

  async function enrichRankingRows(rows: Array<typeof rankings.$inferSelect>) {
    const enriched = await Promise.all(
      rows.map(async (r) => {
        if (r.boardType === 'analysts') {
          const [a] = await db.select().from(analysts).where(eq(analysts.id, r.subjectId));
          if (!a) return null;
          return {
            ...r,
            subjectType: 'analyst',
            researcherId: r.subjectId,
            displayName: a.name,
            handle: a.slug,
            score: r.credibilityScore,
            resolvedCount: r.sampleSize,
          };
        }
        const [p] = await db.select().from(userProfiles).where(eq(userProfiles.userId, r.subjectId));
        if (!p) return null;
        return {
          ...r,
          subjectType: 'researcher',
          researcherId: r.subjectId,
          displayName: p.displayName,
          handle: p.handle,
          score: r.credibilityScore,
          resolvedCount: r.sampleSize,
        };
      })
    );
    return enriched.filter((x): x is NonNullable<typeof x> => x !== null);
  }

  app.get('/api/v1/rankings', async (req) => {
    const q = req.query as { boardType?: string; category?: string; period?: string };
    const rows = await db.select().from(rankings).orderBy(asc(rankings.rank)).limit(100);
    const filtered = rows.filter((r) => {
      if (q.boardType && r.boardType !== q.boardType) return false;
      if (q.category && r.category !== q.category) return false;
      if (q.period && r.period !== q.period) return false;
      return true;
    });
    return { ok: true, data: await enrichRankingRows(filtered) };
  });

  app.get('/api/v1/performance/leaderboard', async () => {
    const rows = await db.select().from(rankings).orderBy(asc(rankings.rank)).limit(50);
    return { ok: true, data: await enrichRankingRows(rows) };
  });

  app.get('/api/v1/performance/categories', async () => {
    const rows = await db.select().from(performanceMetrics).limit(200);
    return { ok: true, data: rows };
  });

  // ==================== SOCIAL, WATCHLISTS & BOOKMARKS ====================
  app.get('/api/v1/watchlists', { preHandler: requireAuth }, async (req) => {
    const rows = await db
      .select()
      .from(watchlists)
      .where(eq(watchlists.userId, req.auth!.userId))
      .orderBy(desc(watchlists.createdAt));
    return { ok: true, data: rows };
  });

  app.post('/api/v1/watchlists', { preHandler: requireAuth }, async (req, reply) => {
    const body = (req.body || {}) as { name?: string; items?: Array<Record<string, unknown>> };
    if (!body.name) throw new ValidationError('Watchlist name is required');
    const [created] = await db
      .insert(watchlists)
      .values({ userId: req.auth!.userId, name: body.name, items: body.items ?? [] })
      .returning();
    return reply.status(201).send({ ok: true, data: created });
  });

  app.patch('/api/v1/watchlists/:id', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { name?: string; items?: Array<Record<string, unknown>> };
    const [existing] = await db
      .select()
      .from(watchlists)
      .where(and(eq(watchlists.id, id), eq(watchlists.userId, req.auth!.userId)));
    if (!existing) throw new NotFoundError('Watchlist', id);
    const [updated] = await db
      .update(watchlists)
      .set({
        name: body.name ? body.name.trim() : existing.name,
        items: body.items ?? existing.items,
        updatedAt: new Date(),
      })
      .where(eq(watchlists.id, id))
      .returning();
    return { ok: true, data: updated };
  });

  app.delete('/api/v1/watchlists/:id', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [existing] = await db
      .select()
      .from(watchlists)
      .where(and(eq(watchlists.id, id), eq(watchlists.userId, req.auth!.userId)));
    if (!existing) throw new NotFoundError('Watchlist', id);
    await db.delete(watchlists).where(eq(watchlists.id, id));
    return { ok: true, data: { deleted: true, id } };
  });

  app.get('/api/v1/bookmarks', { preHandler: requireAuth }, async (req) => {
    const rows = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.userId, req.auth!.userId))
      .orderBy(desc(bookmarks.createdAt));

    const enriched = await Promise.all(
      rows.map(async (b) => {
        if (b.targetType === 'dossier') {
          const [[d], reactionCount, bookmarkCount] = await Promise.all([
            db.select().from(dossiers).where(eq(dossiers.id, b.targetId)),
            countReactionsForTarget('dossier', b.targetId),
            countBookmarksForTarget('dossier', b.targetId),
          ]);
          return {
            ...b,
            title: d?.title ?? 'Saved Dossier',
            summary: d?.executiveSummary ?? null,
            verdict: d?.verdict ?? null,
            confidence: d?.confidence ?? null,
            category: d?.category ?? null,
            assets: d?.assets ?? [],
            reactionCount,
            bookmarkCount,
            href: `/dossiers/${b.targetId}`,
          };
        }
        if (b.targetType === 'forecast') {
          const [f] = await db.select().from(forecasts).where(eq(forecasts.id, b.targetId));
          return {
            ...b,
            title: f?.subject ?? 'Saved Forecast',
            summary: f?.evaluationMethodology ?? null,
            verdict: f?.status ?? null,
            confidence: f?.confidence ?? null,
            category: f?.forecastType ?? null,
            assets: [],
            href: `/forecasts/${b.targetId}`,
          };
        }
        return {
          ...b,
          title: `${b.targetType}: ${b.targetId}`,
          summary: b.note ?? null,
          verdict: null,
          confidence: null,
          category: b.targetType,
          assets: [],
          href: b.targetType === 'asset' ? `/markets/${b.targetId}` : '/discover',
        };
      })
    );
    return { ok: true, data: enriched };
  });

  app.post('/api/v1/bookmarks', { preHandler: requireAuth }, async (req, reply) => {
    const body = (req.body || {}) as { targetType?: string; targetId?: string; note?: string };
    if (!body.targetType || !body.targetId) throw new ValidationError('targetType and targetId are required');
    const existing = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, req.auth!.userId),
          eq(bookmarks.targetType, body.targetType),
          eq(bookmarks.targetId, body.targetId)
        )
      );
    if (existing.length > 0) {
      const bookmarkCount = await countBookmarksForTarget(body.targetType, body.targetId);
      return reply.status(200).send({ ok: true, data: { ...existing[0], bookmarked: true, bookmarkCount } });
    }
    const [created] = await db
      .insert(bookmarks)
      .values({ userId: req.auth!.userId, targetType: body.targetType, targetId: body.targetId, note: body.note ?? null })
      .returning();
    const bookmarkCount = await countBookmarksForTarget(body.targetType, body.targetId);
    return reply.status(201).send({ ok: true, data: { ...created, bookmarked: true, bookmarkCount } });
  });

  app.delete('/api/v1/bookmarks/:id', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (isUuid) {
      const byId = await db
        .select()
        .from(bookmarks)
        .where(and(eq(bookmarks.id, id), eq(bookmarks.userId, req.auth!.userId)));
      if (byId.length > 0) {
        const target = byId[0]!;
        await db.delete(bookmarks).where(eq(bookmarks.id, target.id));
        const bookmarkCount = await countBookmarksForTarget(target.targetType, target.targetId);
        return { ok: true, data: { bookmarked: false, deleted: true, bookmarkCount } };
      }
    }
    const byTarget = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.targetId, id), eq(bookmarks.userId, req.auth!.userId)));
    if (byTarget.length > 0) {
      const target = byTarget[0]!;
      await db.delete(bookmarks).where(eq(bookmarks.id, target.id));
      const bookmarkCount = await countBookmarksForTarget(target.targetType, target.targetId);
      return { ok: true, data: { bookmarked: false, deleted: true, bookmarkCount } };
    }
    return { ok: true, data: { bookmarked: false, deleted: false } };
  });

  app.get('/api/v1/follows', { preHandler: requireAuth }, async (req) => {
    const userFollows = await db
      .select()
      .from(follows)
      .where(eq(follows.followerUserId, req.auth!.userId))
      .orderBy(desc(follows.createdAt));
    const directAnalystFollows = await db
      .select()
      .from(analystFollowers)
      .where(eq(analystFollowers.userId, req.auth!.userId));

    const researcherIds = userFollows
      .filter((f) => f.targetType === 'researcher')
      .map((f) => f.targetId);

    const analystIdSet = new Set<string>([
      ...userFollows.filter((f) => f.targetType === 'analyst').map((f) => f.targetId),
      ...directAnalystFollows.map((f) => f.analystId),
    ]);

    const followedResearchers = (
      await Promise.all(
        researcherIds.map(async (uid) => {
          const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, uid));
          if (!profile) return null;
          const [rep] = await db.select().from(reputationScores).where(eq(reputationScores.userId, uid));
          return { ...profile, reputation: rep ?? null };
        })
      )
    ).filter(Boolean);

    const followedAnalysts = (
      await Promise.all(
        Array.from(analystIdSet).map(async (aid) => {
          const [a] = await db.select().from(analysts).where(eq(analysts.id, aid));
          if (!a) return null;
          return { ...a, displayName: a.name };
        })
      )
    ).filter(Boolean);

    const followedAssets = userFollows
      .filter((f) => f.targetType === 'asset')
      .map((f) => ({ id: f.targetId, followedAt: f.createdAt }));

    const feedDossiers = (
      await Promise.all(
        researcherIds.map((uid) =>
          db
            .select()
            .from(dossiers)
            .where(and(eq(dossiers.authorUserId, uid), eq(dossiers.visibility, 'public')))
            .orderBy(desc(dossiers.createdAt))
            .limit(6)
        )
      )
    )
      .flat()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20);

    return {
      ok: true,
      data: {
        researchers: followedResearchers,
        analysts: followedAnalysts,
        assets: followedAssets,
        feed: await attachDossierEngagementCounts(feedDossiers),
      },
    };
  });

  app.post('/api/v1/follows', { preHandler: requireAuth }, async (req) => {
    const body = (req.body || {}) as { targetType?: string; targetId?: string };
    if (!body.targetType || !body.targetId) throw new ValidationError('targetType and targetId are required');
    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerUserId, req.auth!.userId), eq(follows.targetType, body.targetType), eq(follows.targetId, body.targetId)));
    if (existing.length > 0) {
      await db.delete(follows).where(eq(follows.id, existing[0]!.id));
      return { ok: true, data: { following: false } };
    }
    await db.insert(follows).values({ followerUserId: req.auth!.userId, targetType: body.targetType, targetId: body.targetId });
    return { ok: true, data: { following: true } };
  });

  app.post('/api/v1/reactions', { preHandler: requireAuth }, async (req) => {
    const body = (req.body || {}) as { targetType?: string; targetId?: string; reactionType?: string };
    if (!body.targetType || !body.targetId || !body.reactionType) {
      throw new ValidationError('targetType, targetId, and reactionType are required');
    }
    const existing = await db
      .select()
      .from(reactions)
      .where(
        and(
          eq(reactions.userId, req.auth!.userId),
          eq(reactions.targetType, body.targetType),
          eq(reactions.targetId, body.targetId),
          eq(reactions.reactionType, body.reactionType)
        )
      );
    if (existing.length > 0) {
      await db.delete(reactions).where(eq(reactions.id, existing[0]!.id));
      const reactionCount = await countReactionsForTarget(body.targetType, body.targetId);
      return { ok: true, data: { reacted: false, reactionCount } };
    }
    await db
      .insert(reactions)
      .values({ userId: req.auth!.userId, targetType: body.targetType, targetId: body.targetId, reactionType: body.reactionType });
    const reactionCount = await countReactionsForTarget(body.targetType, body.targetId);
    return { ok: true, data: { reacted: true, reactionCount } };
  });

  // ==================== NOTIFICATIONS & ALERTS ====================
  app.get('/api/v1/notifications', { preHandler: requireAuth }, async (req) => {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.auth!.userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    return { ok: true, data: rows };
  });

  app.patch('/api/v1/notifications/:id/read', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const readAt = new Date();
    await db
      .update(notifications)
      .set({ readAt })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.auth!.userId)));
    return { ok: true, data: { id, readAt } };
  });

  app.post('/api/v1/notifications/read-all', { preHandler: requireAuth }, async (req) => {
    const readAt = new Date();
    await db
      .update(notifications)
      .set({ readAt })
      .where(eq(notifications.userId, req.auth!.userId));
    return { ok: true, data: { markedAllRead: true, readAt } };
  });

  app.get('/api/v1/notifications/preferences', { preHandler: requireAuth }, async (req) => {
    const [pref] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, req.auth!.userId));
    return {
      ok: true,
      data: pref ?? {
        inAppEnabled: true,
        emailEnabled: false,
        pushEnabled: false,
        categories: {},
      },
    };
  });

  app.patch('/api/v1/notifications/preferences', { preHandler: requireAuth }, async (req) => {
    const body = (req.body || {}) as { inAppEnabled?: boolean; emailEnabled?: boolean; pushEnabled?: boolean; categories?: Record<string, boolean> };
    const [pref] = await db
      .insert(notificationPreferences)
      .values({
        userId: req.auth!.userId,
        inAppEnabled: body.inAppEnabled ?? true,
        emailEnabled: body.emailEnabled ?? false,
        pushEnabled: body.pushEnabled ?? false,
        categories: body.categories ?? {},
      })
      .onConflictDoUpdate({
        target: notificationPreferences.userId,
        set: {
          inAppEnabled: body.inAppEnabled ?? true,
          emailEnabled: body.emailEnabled ?? false,
          pushEnabled: body.pushEnabled ?? false,
          categories: body.categories ?? {},
          updatedAt: new Date(),
        },
      })
      .returning();
    return { ok: true, data: pref };
  });

  app.post('/api/v1/alerts', { preHandler: requireAuth }, async (req, reply) => {
    const parsed = createAlertSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid alert payload', parsed.error.flatten());
    const d = parsed.data;
    const [created] = await db
      .insert(alerts)
      .values({
        userId: req.auth!.userId,
        targetType: d.targetType,
        targetId: d.targetId,
        alertType: d.alertType,
        channels: d.channels,
      })
      .returning();
    await db.insert(alertConditions).values({ alertId: created!.id, condition: d.condition });
    return reply.status(201).send({ ok: true, data: { ...created, condition: d.condition } });
  });

  app.get('/api/v1/alerts', { preHandler: requireAuth }, async (req) => {
    const rows = await db
      .select()
      .from(alerts)
      .where(eq(alerts.userId, req.auth!.userId))
      .orderBy(desc(alerts.createdAt));
    const enriched = await Promise.all(
      rows.map(async (a) => {
        const [cond] = await db.select().from(alertConditions).where(eq(alertConditions.alertId, a.id));
        return { ...a, condition: cond?.condition ?? {} };
      })
    );
    return { ok: true, data: enriched };
  });

  app.delete('/api/v1/alerts/:id', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [existing] = await db
      .select()
      .from(alerts)
      .where(and(eq(alerts.id, id), eq(alerts.userId, req.auth!.userId)));
    if (!existing) throw new NotFoundError('Alert', id);
    await db.delete(alertConditions).where(eq(alertConditions.alertId, id));
    await db.delete(alerts).where(eq(alerts.id, id));
    return { ok: true, data: { deleted: true, id } };
  });

  // ==================== ECONOMY (BOUNTIES & SUBSCRIPTIONS) ====================
  app.get('/api/v1/bounties', async () => {
    const rows = await db.select().from(bounties).orderBy(desc(bounties.createdAt)).limit(50);
    return {
      ok: true,
      data: rows.map((b) => ({ ...b, rewardLamports: b.rewardLamports.toString() })),
    };
  });

  app.post('/api/v1/bounties', { preHandler: requireAuth }, async (req, reply) => {
    const parsed = createBountySchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid bounty payload', parsed.error.flatten());
    const d = parsed.data;
    const rewardLamports = BigInt(d.rewardLamports);
    const deadlineAt = new Date(d.deadlineAt);

    const [created] = await db
      .insert(bounties)
      .values({
        creatorUserId: req.auth!.userId,
        organizationId: d.organizationId ?? null,
        title: d.title,
        description: d.description,
        researchCategory: d.researchCategory,
        asset: (d.asset as Record<string, unknown> | undefined) ?? null,
        deliverables: d.deliverables,
        acceptanceCriteria: d.acceptanceCriteria,
        rewardLamports,
        rewardCurrency: d.rewardCurrency,
        deadlineAt,
      })
      .returning();

    let onchain: Record<string, unknown> | null = null;
    if ((req.body as { commitOnchain?: boolean }).commitOnchain) {
      const solana = new SolanaCommitmentClient();
      const authority = solana.loadAuthorityKeypair();
      const { instruction, pda, vaultPda } = buildCreateBountyIx({
        creator: authority.publicKey,
        bountyId: created!.id,
        specHashHex: hashCanonicalObject({ title: d.title, deliverables: d.deliverables, criteria: d.acceptanceCriteria }).hashHex,
        rewardLamports,
        deadlineTimestamp: Math.floor(deadlineAt.getTime() / 1000),
        programId: solana.programId,
      });
      const tx = await solana.sendWithKeypair(authority, [instruction]);
      await db
        .update(bounties)
        .set({ onchainPda: pda.toBase58(), vaultPda: vaultPda.toBase58(), txSignature: tx.signature })
        .where(eq(bounties.id, created!.id));
      onchain = {
        pdaAddress: pda.toBase58(),
        vaultPda: vaultPda.toBase58(),
        txSignature: tx.signature,
        explorerTxUrl: tx.explorerUrl,
        explorerPdaUrl: getExplorerAddressUrl(pda.toBase58(), solana.network),
      };
    }

    return reply.status(201).send({
      ok: true,
      data: { ...created, rewardLamports: created!.rewardLamports.toString(), onchain },
    });
  });

  app.post('/api/v1/bounties/:id/submit', { preHandler: requireAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { dossierId?: string; summary?: string };
    if (!body.summary || body.summary.length < 10) throw new ValidationError('Submission summary is required');
    const [contrib] = await db
      .insert(bountyContributions)
      .values({
        bountyId: id,
        contributorUserId: req.auth!.userId,
        dossierId: body.dossierId ?? null,
        summary: body.summary,
      })
      .returning();
    return reply.status(201).send({ ok: true, data: contrib });
  });

  app.get('/api/v1/subscriptions/plans', async () => {
    const rows = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true));
    return { ok: true, data: rows.map((p) => ({ ...p, priceLamports: p.priceLamports.toString() })) };
  });

  // ==================== ORGANIZATIONS ====================
  app.post('/api/v1/organizations', { preHandler: requireAuth }, async (req, reply) => {
    const parsed = createOrganizationSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid organization payload', parsed.error.flatten());
    const d = parsed.data;
    const existing = await db.select().from(organizations).where(eq(organizations.slug, d.slug));
    if (existing.length > 0) throw new ConflictError('Organization slug already exists');

    const [org] = await db
      .insert(organizations)
      .values({
        name: d.name,
        slug: d.slug,
        description: d.description ?? null,
        websiteUrl: d.websiteUrl ?? null,
        ownerUserId: req.auth!.userId,
      })
      .returning();
    await db.insert(organizationMembers).values({
      organizationId: org!.id,
      userId: req.auth!.userId,
      role: 'owner',
      canPublishPublic: true,
    });
    return reply.status(201).send({ ok: true, data: org });
  });

  app.get('/api/v1/organizations', { preHandler: requireAuth }, async (req) => {
    const memberships = await db.select().from(organizationMembers).where(eq(organizationMembers.userId, req.auth!.userId));
    const orgs = await Promise.all(
      memberships.map(async (m) => {
        const [org] = await db.select().from(organizations).where(eq(organizations.id, m.organizationId));
        return org ? { ...org, memberRole: m.role, canPublishPublic: m.canPublishPublic } : null;
      })
    );
    return { ok: true, data: orgs.filter(Boolean) };
  });

  // ==================== DEVELOPER PLATFORM ====================
  app.post('/api/v1/developer/api-keys', { preHandler: requireAuth }, async (req, reply) => {
    const parsed = createApiKeySchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid API key request', parsed.error.flatten());
    const { rawKey, keyPrefix, keyHash } = generateApiKey('scry_live');
    const [created] = await db
      .insert(apiKeys)
      .values({
        userId: req.auth!.userId,
        organizationId: parsed.data.organizationId ?? null,
        name: parsed.data.name,
        keyPrefix,
        keyHash,
        scopes: parsed.data.scopes,
        rateLimitPerMinute: parsed.data.rateLimitPerMinute,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      })
      .returning();
    return reply.status(201).send({
      ok: true,
      data: {
        id: created!.id,
        name: created!.name,
        keyPrefix,
        apiKey: rawKey,
        notice: 'Store this API key securely. It will not be shown again.',
        scopes: created!.scopes,
      },
    });
  });

  app.get('/api/v1/developer/usage', { preHandler: requireAuth }, async (req) => {
    const userKeys = await db.select().from(apiKeys).where(eq(apiKeys.userId, req.auth!.userId));
    const usage = await Promise.all(
      userKeys.map(async (k) => {
        const rows = await db.select().from(apiUsage).where(eq(apiUsage.apiKeyId, k.id)).orderBy(desc(apiUsage.recordedAt)).limit(50);
        return { keyId: k.id, name: k.name, keyPrefix: k.keyPrefix, recentCalls: rows };
      })
    );
    return { ok: true, data: usage };
  });

  app.get('/api/v1/developer/webhooks', { preHandler: requireAuth }, async (req) => {
    const rows = await db
      .select({
        id: webhooks.id,
        url: webhooks.url,
        events: webhooks.events,
        isActive: webhooks.isActive,
        createdAt: webhooks.createdAt,
      })
      .from(webhooks)
      .where(eq(webhooks.userId, req.auth!.userId))
      .orderBy(desc(webhooks.createdAt));
    return { ok: true, data: rows };
  });

  app.delete('/api/v1/developer/api-keys/:id', { preHandler: requireAuth }, async (req) => {
    const { id } = req.params as { id: string };
    await db
      .delete(apiKeys)
      .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, req.auth!.userId)));
    return { ok: true, data: { deleted: true, id } };
  });

  app.post('/api/v1/developer/webhooks', { preHandler: requireAuth }, async (req, reply) => {
    const parsed = createWebhookSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid webhook payload', parsed.error.flatten());
    const secret = `whsec_${generateSecureToken(24)}`;
    const [created] = await db
      .insert(webhooks)
      .values({
        userId: req.auth!.userId,
        organizationId: parsed.data.organizationId ?? null,
        url: parsed.data.url,
        secretHash: sha256Hex(secret),
        signingSecretEncrypted: secret,
        events: parsed.data.events,
      })
      .returning();
    return reply.status(201).send({
      ok: true,
      data: { id: created!.id, url: created!.url, events: created!.events, signingSecret: secret },
    });
  });

  app.get('/api/v1/developer/documentation', async () => {
    return {
      ok: true,
      data: {
        version: 'v1',
        authentication: ['Bearer session token', 'Solana SIWS wallet signature', 'x-api-key developer header'],
        endpoints: [
          'POST /api/v1/auth/register',
          'POST /api/v1/auth/wallet/nonce',
          'POST /api/v1/auth/wallet/verify',
          'GET  /api/v1/markets/search?q=solana',
          'GET  /api/v1/markets/assets/:id',
          'GET  /api/v1/markets/pools?network=solana',
          'GET  /api/v1/markets/onchain/:network/tokens/:address',
          'GET  /api/v1/markets/wallets/:address?networks=solana',
          'GET  /api/v1/markets/rwas',
          'POST /api/v1/research/inquiries',
          'POST /api/v1/research/inquiries/:id/run',
          'GET  /api/v1/research/runs/:id/events',
          'GET  /api/v1/analysts',
          'POST /api/v1/analysts',
          'GET  /api/v1/dossiers/:id/verify',
          'GET  /api/v1/dossiers/:id/reconstruct',
          'POST /api/v1/forecasts',
          'POST /api/v1/forecasts/:id/evaluate',
          'GET  /api/v1/rankings',
        ],
      },
    };
  });

  // ==================== ADMIN & OBSERVABILITY ====================
  app.get('/api/v1/admin/overview', { preHandler: requireAdmin }, async () => {
    const [recentHealth, recentJobs, openDisputes, recentTxs] = await Promise.all([
      db.select().from(providerHealth).orderBy(desc(providerHealth.recordedAt)).limit(50),
      db.select().from(jobRecords).orderBy(desc(jobRecords.createdAt)).limit(50),
      db.select().from(forecastDisputes).where(eq(forecastDisputes.status, 'open')),
      db.select().from(transactionRecords).orderBy(desc(transactionRecords.createdAt)).limit(30),
    ]);
    return { ok: true, data: { recentHealth, recentJobs, openDisputes, recentTxs } };
  });

  app.get('/api/v1/admin/provider-health', { preHandler: optionalAuth }, async () => {
    const rows = await db.select().from(providerHealth).orderBy(desc(providerHealth.recordedAt)).limit(100);
    return { ok: true, data: rows };
  });

  app.get('/api/v1/admin/audit-logs', { preHandler: requireAdmin }, async () => {
    const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    return { ok: true, data: rows };
  });

  app.post('/api/v1/admin/disputes/:id/resolve', { preHandler: requireAdmin }, async (req) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { status?: 'upheld' | 'rejected'; resolutionNotes?: string };
    if (!body.status || !body.resolutionNotes) throw new ValidationError('status and resolutionNotes required');
    const [updated] = await db
      .update(forecastDisputes)
      .set({
        status: body.status,
        resolutionNotes: body.resolutionNotes,
        reviewerUserId: req.auth!.userId,
        resolvedAt: new Date(),
      })
      .where(eq(forecastDisputes.id, id))
      .returning();
    if (!updated) throw new NotFoundError('Dispute', id);
    await db.insert(auditLogs).values({
      actorUserId: req.auth!.userId,
      action: 'dispute.resolved',
      resourceType: 'forecast_dispute',
      resourceId: id,
      details: { status: body.status, resolutionNotes: body.resolutionNotes },
      ipAddress: req.ip,
    });
    return { ok: true, data: updated };
  });
}
