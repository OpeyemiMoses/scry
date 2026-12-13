import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createApiServer } from '@scry/api/src/server.js';
import { getDb, eq, desc, dossiers, users, sessions, closeDb } from '@scry/database';
import { generateSecureToken, sha256Hex } from '@scry/shared';

describe('Scry Live Solana Devnet Dossier Publish & Cryptographic Verification', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await createApiServer({ enableQueue: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await closeDb();
  });

  it('publishes a real CoinGecko + Groq dossier to Solana Devnet and passes independent onchain verification', async () => {
    const db = getDb();
    const [dossier] = await db
      .select()
      .from(dossiers)
      .where(eq(dossiers.publicationState, 'ready_to_publish'))
      .orderBy(desc(dossiers.createdAt))
      .limit(1);

    expect(dossier, 'Expected at least one ready_to_publish dossier in Postgres').toBeTruthy();

    // Create a temporary session for the dossier author
    const [author] = await db.select().from(users).where(eq(users.id, dossier!.authorUserId));
    expect(author).toBeTruthy();
    const token = generateSecureToken(32);
    await db.insert(sessions).values({
      userId: author!.id,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(Date.now() + 600_000),
    });

    // Publish live onto Solana Devnet
    const pubRes = await app.inject({
      method: 'POST',
      url: `/api/v1/dossiers/${dossier!.id}/publish`,
      headers: { Authorization: `Bearer ${token}` },
      payload: { mode: 'commit_authority' },
    });
    expect(pubRes.statusCode).toBe(200);
    const pub = pubRes.json().data;
    expect(pub.published).toBe(true);
    expect(pub.network).toBe('devnet');
    expect(pub.txSignature).toBeTruthy();
    expect(pub.pdaAddress).toBeTruthy();
    console.log('LIVE DEVNET DOSSIER PUBLISHED:', {
      dossierId: dossier!.id,
      pda: pub.pdaAddress,
      txSignature: pub.txSignature,
      explorerTxUrl: pub.explorerTxUrl,
    });

    // Independent verification recomputing offchain SHA-256 + Merkle root and comparing against live Solana Devnet PDA
    const verRes = await app.inject({
      method: 'GET',
      url: `/api/v1/dossiers/${dossier!.id}/verify`,
    });
    expect(verRes.statusCode).toBe(200);
    const ver = verRes.json().data;
    expect(ver.verified).toBe(true);
    expect(ver.checks.offchainCanonicalHashMatch).toBe(true);
    expect(ver.checks.evidenceMerkleIntegrityValid).toBe(true);
    expect(ver.checks.onchainAccountFound).toBe(true);
    expect(ver.checks.onchainContentHashMatch).toBe(true);
    expect(ver.checks.onchainEvidenceRootMatch).toBe(true);
  }, 120_000);
});
