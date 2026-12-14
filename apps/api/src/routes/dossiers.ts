import type { FastifyInstance } from 'fastify';
import crypto from 'node:crypto';
import { PublicKey } from '@solana/web3.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  hashCanonicalObject,
  sha256Hex,
} from '@scry/shared';
import { createDossierSchema } from '@scry/validation';
import {
  getDb,
  eq,
  and,
  or,
  desc,
  asc,
  dossiers,
  dossierVersions,
  dossierRevisions,
  dossierPublications,
  dossierCommitments,
  dossierComments,
  evidenceSnapshots,
  evidenceRecords,
  evidenceMerkleRoots,
  analystSubmissions,
  judgeVerdicts,
  researchInquiries,
  researchRuns,
  chainRecords,
  transactionRecords,
  commitmentRecords,
  userProfiles,
  bookmarks,
  reactions,
  follows,
} from '@scry/database';
import { verifySnapshotIntegrity } from '@scry/evidence';
import {
  SolanaCommitmentClient,
  buildCommitEvidenceRootIx,
  buildRegisterDossierIx,
  buildRegisterDossierVersionIx,
  deriveDossierPda,
  getExplorerAddressUrl,
  getExplorerTxUrl,
} from '@scry/solana';
import { requireAuth, requireScope, optionalAuth, assertOrgMember } from '../middleware/auth.js';
import { attachDossierEngagementCounts } from '../lib/dossier-counts.js';

export async function registerDossierRoutes(app: FastifyInstance) {
  const db = getDb();

  app.post('/api/v1/dossiers', { preHandler: requireScope('dossiers:write') }, async (req, reply) => {
    const parsed = createDossierSchema.safeParse(req.body);
    if (!parsed.success) throw new ValidationError('Invalid dossier payload', parsed.error.flatten());
    const d = parsed.data;

    if (d.isSponsored && !d.sponsorDisclosure) {
      throw new ValidationError('Sponsored research requires mandatory sponsorDisclosure text');
    }

    const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 70)}-${crypto.randomBytes(4).toString('hex')}`;
    const [created] = await db
      .insert(dossiers)
      .values({
        authorUserId: req.auth!.userId,
        organizationId: d.organizationId ?? null,
        inquiryId: d.inquiryId ?? null,
        runId: d.runId ?? null,
        slug,
        title: d.title,
        category: d.category,
        executiveSummary: d.executiveSummary,
        primaryQuestion: d.primaryQuestion,
        assets: d.assets as Record<string, unknown>[],
        methodology: d.methodology,
        verdict: d.verdict,
        confidence: d.confidence,
        risks: d.risks,
        invalidationConditions: d.invalidationConditions,
        visibility: d.visibility,
        isSponsored: d.isSponsored,
        sponsorDisclosure: d.sponsorDisclosure ?? null,
        publicationState: 'draft',
      })
      .returning();

    const evidenceRootHash = sha256Hex(`manual_dossier:${created!.id}`);
    const { canonical, hashHex } = hashCanonicalObject({
      schemaVersion: '1.0.0',
      dossierId: created!.id,
      version: 1,
      title: d.title,
      executiveSummary: d.executiveSummary,
      verdict: d.verdict,
      confidence: d.confidence,
    });

    await db.insert(dossierVersions).values({
      dossierId: created!.id,
      versionNumber: 1,
      canonicalPayload: canonical,
      contentHash: hashHex,
      evidenceRootHash,
      changeSummary: 'Initial manual dossier draft',
      createdByUserId: req.auth!.userId,
    });

    return reply.status(201).send({ ok: true, data: created });
  });

  app.get('/api/v1/dossiers', { preHandler: optionalAuth }, async (req) => {
    const q = req.query as { category?: string; state?: string; limit?: string; mine?: string };
    if (q.mine === 'true') {
      if (!req.auth?.userId) {
        return { ok: true, data: [] };
      }
      const conditions = [eq(dossiers.authorUserId, req.auth.userId)];
      if (q.category) conditions.push(eq(dossiers.category, q.category));
      if (q.state) conditions.push(eq(dossiers.publicationState, q.state));
      const mine = await db
        .select()
        .from(dossiers)
        .where(and(...conditions))
        .orderBy(desc(dossiers.createdAt))
        .limit(Math.min(Number(q.limit || 50), 100));
      return { ok: true, data: await attachDossierEngagementCounts(mine) };
    }

    const visibilityCond = req.auth?.userId
      ? or(eq(dossiers.visibility, 'public'), eq(dossiers.authorUserId, req.auth.userId))
      : eq(dossiers.visibility, 'public');
    const conditions = [visibilityCond];
    if (q.category) conditions.push(eq(dossiers.category, q.category));
    if (q.state) conditions.push(eq(dossiers.publicationState, q.state));

    const visible = await db
      .select()
      .from(dossiers)
      .where(and(...conditions))
      .orderBy(desc(dossiers.createdAt))
      .limit(Math.min(Number(q.limit || 50), 100));

    return { ok: true, data: await attachDossierEngagementCounts(visible) };
  });

  app.get('/api/v1/dossiers/:id', { preHandler: optionalAuth }, async (req) => {
    const { id } = req.params as { id: string };
    const [dossier] = await db.select().from(dossiers).where(eq(dossiers.id, id));
    if (!dossier) throw new NotFoundError('Dossier', id);

    if (dossier.visibility !== 'public' && dossier.authorUserId !== req.auth?.userId) {
      const orgOk = dossier.organizationId && req.auth
        ? await assertOrgMember(req.auth.userId, dossier.organizationId)
        : false;
      if (!orgOk) throw new ForbiddenError('Private dossier cannot be accessed');
    }

    const [
      versions,
      commitments,
      comments,
      evidence,
      analystSubs,
      verdictRows,
      authorProfileRows,
      reactionRows,
      bookmarkRows,
      followRows,
    ] = await Promise.all([
      db.select().from(dossierVersions).where(eq(dossierVersions.dossierId, id)).orderBy(desc(dossierVersions.versionNumber)),
      db.select().from(dossierCommitments).where(eq(dossierCommitments.dossierId, id)),
      db.select().from(dossierComments).where(eq(dossierComments.dossierId, id)).orderBy(asc(dossierComments.createdAt)),
      dossier.evidenceSnapshotId
        ? db.select().from(evidenceRecords).where(eq(evidenceRecords.snapshotId, dossier.evidenceSnapshotId))
        : Promise.resolve([]),
      dossier.runId
        ? db.select().from(analystSubmissions).where(eq(analystSubmissions.runId, dossier.runId))
        : Promise.resolve([]),
      dossier.verdictId
        ? db.select().from(judgeVerdicts).where(eq(judgeVerdicts.id, dossier.verdictId))
        : Promise.resolve([]),
      db
        .select({
          userId: userProfiles.userId,
          displayName: userProfiles.displayName,
          handle: userProfiles.handle,
        })
        .from(userProfiles)
        .where(eq(userProfiles.userId, dossier.authorUserId)),
      db.select().from(reactions).where(and(eq(reactions.targetType, 'dossier'), eq(reactions.targetId, id))),
      db.select().from(bookmarks).where(and(eq(bookmarks.targetType, 'dossier'), eq(bookmarks.targetId, id))),
      req.auth?.userId
        ? db
            .select()
            .from(follows)
            .where(
              and(
                eq(follows.followerUserId, req.auth.userId),
                eq(follows.targetType, 'researcher'),
                eq(follows.targetId, dossier.authorUserId)
              )
            )
        : Promise.resolve([]),
    ]);

    const verdict = verdictRows[0];
    const authorProfile = authorProfileRows[0];

    const enrichedComments = await Promise.all(
      comments.map(async (c) => {
        const [cp] = await db
          .select({ displayName: userProfiles.displayName, handle: userProfiles.handle })
          .from(userProfiles)
          .where(eq(userProfiles.userId, c.authorUserId));
        return {
          ...c,
          authorName: cp?.displayName ?? 'Researcher',
          authorHandle: cp?.handle ?? null,
        };
      })
    );

    const viewerState = req.auth?.userId
      ? {
          bookmarked: bookmarkRows.some((b) => b.userId === req.auth!.userId),
          endorsed: reactionRows.some((r) => r.userId === req.auth!.userId),
          followingAuthor: followRows.length > 0,
        }
      : {
          bookmarked: false,
          endorsed: false,
          followingAuthor: false,
        };

    return {
      ok: true,
      data: {
        ...dossier,
        authorProfile: authorProfile ?? null,
        versions,
        commitments,
        comments: enrichedComments,
        evidence,
        analystSubmissions: analystSubs,
        judgeVerdict: verdict ?? null,
        reactionCount: reactionRows.length,
        bookmarkCount: bookmarkRows.length,
        viewerState,
      },
    };
  });

  /**
   * Append-only dossier revision: published dossiers are NEVER silently overwritten.
   */
  app.post('/api/v1/dossiers/:id/revisions', { preHandler: requireScope('dossiers:write') }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const [dossier] = await db.select().from(dossiers).where(eq(dossiers.id, id));
    if (!dossier) throw new NotFoundError('Dossier', id);
    if (dossier.authorUserId !== req.auth!.userId) {
      throw new ForbiddenError('Only the dossier author can publish a correction/revision');
    }

    const body = (req.body || {}) as { executiveSummary?: string; reason?: string; risks?: string[]; invalidationConditions?: string[] };
    if (!body.reason || body.reason.length < 10) {
      throw new ValidationError('A clear revision reason (>=10 chars) is required; original versions remain immutable.');
    }

    const [prevVersion] = await db
      .select()
      .from(dossierVersions)
      .where(eq(dossierVersions.dossierId, id))
      .orderBy(desc(dossierVersions.versionNumber))
      .limit(1);

    const newVersionNum = dossier.currentVersion + 1;
    const newSummary = body.executiveSummary ?? dossier.executiveSummary;
    const newRisks = body.risks ?? dossier.risks;
    const newInvalidation = body.invalidationConditions ?? dossier.invalidationConditions;

    const { canonical, hashHex } = hashCanonicalObject({
      schemaVersion: '1.0.0',
      dossierId: dossier.id,
      version: newVersionNum,
      previousVersionHash: prevVersion?.contentHash ?? null,
      title: dossier.title,
      executiveSummary: newSummary,
      verdict: dossier.verdict,
      confidence: dossier.confidence,
      risks: newRisks,
      invalidationConditions: newInvalidation,
      revisionReason: body.reason,
    });

    const [createdVer] = await db
      .insert(dossierVersions)
      .values({
        dossierId: id,
        versionNumber: newVersionNum,
        previousVersionId: prevVersion?.id ?? null,
        canonicalPayload: canonical,
        contentHash: hashHex,
        evidenceRootHash: prevVersion?.evidenceRootHash ?? sha256Hex(id),
        changeSummary: body.reason,
        createdByUserId: req.auth!.userId,
      })
      .returning();

    await db.insert(dossierRevisions).values({
      dossierId: id,
      fromVersion: dossier.currentVersion,
      toVersion: newVersionNum,
      reason: body.reason,
      diffSummary: { previousHash: prevVersion?.contentHash, newHash: hashHex },
      authorUserId: req.auth!.userId,
    });

    await db
      .update(dossiers)
      .set({
        executiveSummary: newSummary,
        risks: newRisks,
        invalidationConditions: newInvalidation,
        currentVersion: newVersionNum,
        updatedAt: new Date(),
      })
      .where(eq(dossiers.id, id));

    return reply.status(201).send({ ok: true, data: createdVer });
  });

  /**
   * Publish dossier & commit cryptographic hashes onto Solana Devnet.
   * Enforces privacy guard: private/organization dossiers CANNOT be committed publicly onchain.
   */
  app.post('/api/v1/dossiers/:id/publish', { preHandler: requireScope('dossiers:write') }, async (req) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as {
      mode?: 'prepare_wallet_tx' | 'confirm_wallet_tx' | 'commit_authority';
      walletAddress?: string;
      txSignature?: string;
      makePublic?: boolean;
    };

    const [dossier] = await db.select().from(dossiers).where(eq(dossiers.id, id));
    if (!dossier) throw new NotFoundError('Dossier', id);
    if (dossier.authorUserId !== req.auth!.userId && req.auth!.role !== 'platform_admin') {
      throw new ForbiddenError('Only the dossier author can publish');
    }
    if (dossier.visibility === 'private' || dossier.visibility === 'organization') {
      if (body.makePublic === true) {
        await db
          .update(dossiers)
          .set({ visibility: 'public', updatedAt: new Date() })
          .where(eq(dossiers.id, id));
      } else {
        throw new ForbiddenError(
          'Private or organization research cannot be committed to the public Solana ledger. Explicitly change visibility to public first.'
        );
      }
    }

    const [latestVer] = await db
      .select()
      .from(dossierVersions)
      .where(eq(dossierVersions.dossierId, id))
      .orderBy(desc(dossierVersions.versionNumber))
      .limit(1);
    if (!latestVer) throw new ConflictError('Dossier has no version snapshot');

    const solana = new SolanaCommitmentClient();
    const [dossierPda] = deriveDossierPda(id, solana.programId);
    const existingDossierOnchain = await solana.fetchDossierOnchain(id);

    // Mode 1: Prepare unsigned Solana transaction for user wallet signing
    if (body.mode === 'prepare_wallet_tx') {
      if (!body.walletAddress) throw new ValidationError('walletAddress required for prepare_wallet_tx');
      const author = new PublicKey(body.walletAddress);
      const ixs = [];

      if (dossier.evidenceSnapshotId) {
        const [snap] = await db.select().from(evidenceSnapshots).where(eq(evidenceSnapshots.id, dossier.evidenceSnapshotId));
        const existingEvOnchain = await solana.fetchEvidenceRootOnchain(dossier.evidenceSnapshotId);
        if (snap && !existingEvOnchain) {
          const { instruction: evIx } = buildCommitEvidenceRootIx({
            author,
            snapshotId: snap.id,
            merkleRootHex: snap.merkleRoot,
            leafCount: snap.recordCount,
            programId: solana.programId,
          });
          ixs.push(evIx);
        }
      }

      if (!existingDossierOnchain) {
        const { instruction } = buildRegisterDossierIx({
          author,
          dossierId: id,
          evidenceRootHashHex: latestVer.evidenceRootHash,
          contentHashHex: latestVer.contentHash,
          programId: solana.programId,
        });
        ixs.push(instruction);
      } else {
        const { instruction } = buildRegisterDossierVersionIx({
          author,
          dossierId: id,
          newVersion: existingDossierOnchain.latestVersion + 1,
          newContentHashHex: latestVer.contentHash,
          newEvidenceRootHashHex: latestVer.evidenceRootHash,
          programId: solana.programId,
        });
        ixs.push(instruction);
      }
      const unsigned = await solana.buildUnsignedTransaction(author, ixs);
      return {
        ok: true,
        data: {
          mode: 'prepare_wallet_tx',
          network: solana.network,
          programId: solana.programId.toBase58(),
          pdaAddress: dossierPda.toBase58(),
          contentHash: latestVer.contentHash,
          evidenceRootHash: latestVer.evidenceRootHash,
          ...unsigned,
        },
      };
    }

    // Mode 2: Confirm user-signed txSignature onchain (with brief RPC indexing retry)
    if (body.mode === 'confirm_wallet_tx') {
      if (!body.txSignature || !body.walletAddress) {
        throw new ValidationError('txSignature and walletAddress are required');
      }
      let onchain = await solana.fetchDossierOnchain(id);
      for (let attempt = 0; attempt < 5 && (!onchain || onchain.contentHash !== latestVer.contentHash); attempt++) {
        await new Promise((r) => setTimeout(r, 1200));
        onchain = await solana.fetchDossierOnchain(id);
      }
      if (!onchain || onchain.contentHash !== latestVer.contentHash) {
        throw new ConflictError('Onchain Solana PDA commitment does not match dossier content hash yet');
      }
      if (dossier.evidenceSnapshotId) {
        const evOnchain = await solana.fetchEvidenceRootOnchain(dossier.evidenceSnapshotId);
        if (evOnchain) {
          await db
            .update(evidenceMerkleRoots)
            .set({ onchainAddress: evOnchain.pda, committedAt: new Date() })
            .where(eq(evidenceMerkleRoots.snapshotId, dossier.evidenceSnapshotId));
        }
      }
      await db
        .insert(dossierCommitments)
        .values({
          dossierId: id,
          dossierVersionId: latestVer.id,
          network: solana.network,
          programId: solana.programId.toBase58(),
          pdaAddress: onchain.pda,
          authorWallet: body.walletAddress,
          contentHash: latestVer.contentHash,
          evidenceRootHash: latestVer.evidenceRootHash,
          txSignature: body.txSignature,
          status: 'confirmed',
        })
        .onConflictDoNothing();
      await db
        .insert(transactionRecords)
        .values({
          network: solana.network,
          signature: body.txSignature,
          instructionName: latestVer.versionNumber === 1 ? 'register_dossier' : 'register_dossier_version',
          signerWallet: body.walletAddress,
          status: 'confirmed',
          confirmedAt: new Date(),
          metadata: { dossierId: id, version: latestVer.versionNumber },
        })
        .onConflictDoNothing();
      await db
        .update(dossiers)
        .set({ publicationState: 'published', publishedAt: new Date(), updatedAt: new Date() })
        .where(eq(dossiers.id, id));
      return {
        ok: true,
        data: {
          published: true,
          network: solana.network,
          pdaAddress: onchain.pda,
          txSignature: body.txSignature,
          explorerTxUrl: getExplorerTxUrl(body.txSignature, solana.network),
          explorerPdaUrl: getExplorerAddressUrl(onchain.pda, solana.network),
        },
      };
    }

    // Mode 3: Commit directly using configured Devnet publisher authority (for automated/server-published agent dossiers)
    const authority = solana.loadAuthorityKeypair();
    const instructions = [];

    if (dossier.evidenceSnapshotId) {
      const [snap] = await db.select().from(evidenceSnapshots).where(eq(evidenceSnapshots.id, dossier.evidenceSnapshotId));
      const existingEvOnchain = await solana.fetchEvidenceRootOnchain(dossier.evidenceSnapshotId);
      if (snap && !existingEvOnchain) {
        const { instruction: evIx, pda: evPda } = buildCommitEvidenceRootIx({
          author: authority.publicKey,
          snapshotId: snap.id,
          merkleRootHex: snap.merkleRoot,
          leafCount: snap.recordCount,
          programId: solana.programId,
        });
        instructions.push(evIx);
        await db
          .update(evidenceMerkleRoots)
          .set({ onchainAddress: evPda.toBase58(), committedAt: new Date() })
          .where(eq(evidenceMerkleRoots.snapshotId, snap.id));
      }
    }

    if (!existingDossierOnchain) {
      const { instruction } = buildRegisterDossierIx({
        author: authority.publicKey,
        dossierId: id,
        evidenceRootHashHex: latestVer.evidenceRootHash,
        contentHashHex: latestVer.contentHash,
        programId: solana.programId,
      });
      instructions.push(instruction);
    } else {
      const { instruction } = buildRegisterDossierVersionIx({
        author: authority.publicKey,
        dossierId: id,
        newVersion: existingDossierOnchain.latestVersion + 1,
        newContentHashHex: latestVer.contentHash,
        newEvidenceRootHashHex: latestVer.evidenceRootHash,
        programId: solana.programId,
      });
      instructions.push(instruction);
    }

    const txResult = await solana.sendWithKeypair(authority, instructions);

    await db.insert(dossierPublications).values({
      dossierId: id,
      dossierVersionId: latestVer.id,
      publishedByUserId: req.auth!.userId,
      visibility: dossier.visibility,
    });

    await db
      .insert(dossierCommitments)
      .values({
        dossierId: id,
        dossierVersionId: latestVer.id,
        network: solana.network,
        programId: solana.programId.toBase58(),
        pdaAddress: dossierPda.toBase58(),
        authorWallet: authority.publicKey.toBase58(),
        contentHash: latestVer.contentHash,
        evidenceRootHash: latestVer.evidenceRootHash,
        txSignature: txResult.signature,
        slot: txResult.slot,
        status: 'confirmed',
      })
      .onConflictDoNothing();

    await db
      .insert(transactionRecords)
      .values({
        network: solana.network,
        signature: txResult.signature,
        instructionName: latestVer.versionNumber === 1 ? 'register_dossier' : 'register_dossier_version',
        signerWallet: authority.publicKey.toBase58(),
        status: 'confirmed',
        slot: txResult.slot,
        confirmedAt: new Date(),
        metadata: { dossierId: id, version: latestVer.versionNumber },
      })
      .onConflictDoNothing();

    await db
      .insert(chainRecords)
      .values({
        network: solana.network,
        programId: solana.programId.toBase58(),
        recordType: 'dossier',
        offchainId: id,
        pdaAddress: dossierPda.toBase58(),
        authorWallet: authority.publicKey.toBase58(),
        contentHash: latestVer.contentHash,
        evidenceRootHash: latestVer.evidenceRootHash,
        txSignature: txResult.signature,
        slot: txResult.slot,
      })
      .onConflictDoNothing();

    await db.insert(commitmentRecords).values({
      entityType: 'dossier',
      entityId: id,
      network: solana.network,
      pdaAddress: dossierPda.toBase58(),
      txSignature: txResult.signature,
      contentHash: latestVer.contentHash,
      evidenceRootHash: latestVer.evidenceRootHash,
      verifiedOnchain: true,
      lastVerifiedAt: new Date(),
    });

    if (dossier.evidenceSnapshotId) {
      await db
        .update(evidenceMerkleRoots)
        .set({ txSignature: txResult.signature, committedAt: new Date() })
        .where(eq(evidenceMerkleRoots.snapshotId, dossier.evidenceSnapshotId));
    }

    await db
      .update(dossiers)
      .set({ publicationState: 'published', publishedAt: new Date(), updatedAt: new Date() })
      .where(eq(dossiers.id, id));

    return {
      ok: true,
      data: {
        published: true,
        network: solana.network,
        programId: solana.programId.toBase58(),
        pdaAddress: dossierPda.toBase58(),
        txSignature: txResult.signature,
        slot: txResult.slot,
        contentHash: latestVer.contentHash,
        evidenceRootHash: latestVer.evidenceRootHash,
        explorerTxUrl: txResult.explorerUrl,
        explorerPdaUrl: getExplorerAddressUrl(dossierPda.toBase58(), solana.network),
      },
    };
  });

  /**
   * Independent Cryptographic Verification:
   * Recomputes offchain dossier SHA-256 + every evidence leaf hash + Merkle root
   * and compares directly against the live Solana Devnet PDA account.
   */
  app.get('/api/v1/dossiers/:id/verify', async (req) => {
    const { id } = req.params as { id: string };
    const [dossier] = await db.select().from(dossiers).where(eq(dossiers.id, id));
    if (!dossier) throw new NotFoundError('Dossier', id);

    const [latestVer] = await db
      .select()
      .from(dossierVersions)
      .where(eq(dossierVersions.dossierId, id))
      .orderBy(desc(dossierVersions.versionNumber))
      .limit(1);
    if (!latestVer) throw new NotFoundError('Dossier version', id);

    const recomputedDossierHash = sha256Hex(Buffer.from(latestVer.canonicalPayload, 'utf8'));
    const offchainHashMatch = recomputedDossierHash === latestVer.contentHash;

    const evidenceReport = dossier.evidenceSnapshotId
      ? await verifySnapshotIntegrity(dossier.evidenceSnapshotId)
      : null;

    const solana = new SolanaCommitmentClient();
    const onchainDossier = await solana.fetchDossierOnchain(id);
    const onchainEvidence = dossier.evidenceSnapshotId
      ? await solana.fetchEvidenceRootOnchain(dossier.evidenceSnapshotId)
      : null;

    const onchainContentMatch = Boolean(onchainDossier && onchainDossier.contentHash === recomputedDossierHash);
    const onchainEvidenceMatch = Boolean(
      onchainDossier &&
        evidenceReport &&
        onchainDossier.evidenceRootHash === evidenceReport.recomputedMerkleRoot
    );

    const commitments = await db.select().from(dossierCommitments).where(eq(dossierCommitments.dossierId, id));

    return {
      ok: true,
      data: {
        dossierId: id,
        authorUserId: dossier.authorUserId,
        visibility: dossier.visibility,
        version: latestVer.versionNumber,
        verified: offchainHashMatch && (evidenceReport ? evidenceReport.valid : true) && onchainContentMatch && (!evidenceReport || onchainEvidenceMatch),
        checks: {
          offchainCanonicalHashMatch: offchainHashMatch,
          evidenceMerkleIntegrityValid: evidenceReport?.valid ?? null,
          onchainAccountFound: Boolean(onchainDossier),
          onchainContentHashMatch: onchainContentMatch,
          onchainEvidenceRootMatch: onchainEvidenceMatch,
        },
        hashes: {
          storedContentHash: latestVer.contentHash,
          recomputedContentHash: recomputedDossierHash,
          storedEvidenceRoot: latestVer.evidenceRootHash,
          recomputedEvidenceRoot: evidenceReport?.recomputedMerkleRoot ?? null,
        },
        solana: {
          network: solana.network,
          programId: solana.programId.toBase58(),
          onchainDossier,
          onchainEvidence,
          commitments: commitments.map((c) => ({
            ...c,
            explorerTxUrl: getExplorerTxUrl(c.txSignature, solana.network),
            explorerPdaUrl: getExplorerAddressUrl(c.pdaAddress, solana.network),
          })),
        },
        evidenceReport,
      },
    };
  });

  /**
   * Full Research Reconstruction using preserved snapshots (never substitutes live data).
   */
  app.get('/api/v1/dossiers/:id/reconstruct', async (req) => {
    const { id } = req.params as { id: string };
    const [dossier] = await db.select().from(dossiers).where(eq(dossiers.id, id));
    if (!dossier) throw new NotFoundError('Dossier', id);

    const [inquiry] = dossier.inquiryId
      ? await db.select().from(researchInquiries).where(eq(researchInquiries.id, dossier.inquiryId))
      : [];
    const [run] = dossier.runId
      ? await db.select().from(researchRuns).where(eq(researchRuns.id, dossier.runId))
      : [];
    const subs = dossier.runId
      ? await db.select().from(analystSubmissions).where(eq(analystSubmissions.runId, dossier.runId))
      : [];
    const [verdict] = dossier.verdictId
      ? await db.select().from(judgeVerdicts).where(eq(judgeVerdicts.id, dossier.verdictId))
      : [];
    const evidence = dossier.evidenceSnapshotId
      ? await db.select().from(evidenceRecords).where(eq(evidenceRecords.snapshotId, dossier.evidenceSnapshotId))
      : [];
    const versions = await db
      .select()
      .from(dossierVersions)
      .where(eq(dossierVersions.dossierId, id))
      .orderBy(asc(dossierVersions.versionNumber));
    const revisions = await db
      .select()
      .from(dossierRevisions)
      .where(eq(dossierRevisions.dossierId, id))
      .orderBy(asc(dossierRevisions.createdAt));

    return {
      ok: true,
      data: {
        reconstructionMode: 'preserved_input_reconstruction',
        epistemicNotice:
          'Evidence hashes and Merkle roots are deterministically recomputable from preserved CoinGecko snapshots. LLM analyst and judge outputs are preserved original model executions (probabilistic models are not claimed to replay identically).',
        dossier,
        originalInquiry: inquiry ?? null,
        executionRun: run ?? null,
        preservedEvidenceSnapshot: evidence.map((e) => ({
          evidenceCode: e.evidenceCode,
          source: e.source,
          sourceEndpoint: e.sourceEndpoint,
          requestTimestamp: e.requestTimestamp,
          sourceTimestamp: e.sourceTimestamp,
          retrievalTimestamp: e.retrievalTimestamp,
          contentHash: e.contentHash,
          normalizedPayload: e.normalizedPayload,
        })),
        analystCouncilOutputs: subs.map((s) => ({
          id: s.id,
          role: s.role,
          kind: s.kind,
          provider: s.provider,
          modelId: s.modelId,
          promptTemplateVersion: s.promptTemplateVersion,
          conclusion: s.conclusion,
          recommendedVerdict: s.recommendedVerdict,
          confidence: s.confidence,
          unsupportedClaimsCount: s.unsupportedClaimsCount,
          evidenceReferences: s.evidenceReferences,
          contentHash: s.contentHash,
          createdAt: s.createdAt,
        })),
        judgeVerdict: verdict ?? null,
        versionHistory: versions,
        revisions,
      },
    };
  });

  app.post('/api/v1/dossiers/:id/comments', { preHandler: requireAuth }, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as { body?: string; parentCommentId?: string };
    if (!body.body || body.body.trim().length < 2) throw new ValidationError('Comment body is required');
    const [comment] = await db
      .insert(dossierComments)
      .values({
        dossierId: id,
        authorUserId: req.auth!.userId,
        parentCommentId: body.parentCommentId ?? null,
        body: body.body.trim(),
      })
      .returning();
    return reply.status(201).send({ ok: true, data: comment });
  });
}
