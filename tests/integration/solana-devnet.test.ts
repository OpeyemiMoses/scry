import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import {
  SolanaCommitmentClient,
  buildCommitEvidenceRootIx,
  buildCommitOutcomeIx,
  buildInitializeResearcherIx,
  buildRegisterDossierIx,
  buildRegisterDossierVersionIx,
  buildRegisterForecastIx,
  deriveResearcherPda,
  OUTCOME_RESULT_CODES,
} from '@scry/solana';
import { hashCanonicalObject, sha256Hex } from '@scry/shared';

describe('Scry Live Solana Devnet Anchor Program Verification', () => {
  const solana = new SolanaCommitmentClient();

  it('executes full onchain lifecycle on Solana Devnet and rejects duplicate commitments', async () => {
    const authority = solana.loadAuthorityKeypair();
    const balance = await solana.connection.getBalance(authority.publicKey, 'confirmed');
    expect(balance, `Authority wallet ${authority.publicKey.toBase58()} needs Devnet SOL`).toBeGreaterThan(50_000_000);

    const runId = crypto.randomUUID();

    // 1. Initialize researcher PDA if not already initialized
    const [researcherPda] = deriveResearcherPda(authority.publicKey, solana.programId);
    const existingResearcher = await solana.connection.getAccountInfo(researcherPda, 'confirmed');
    if (!existingResearcher) {
      const { instruction } = buildInitializeResearcherIx({
        authority: authority.publicKey,
        profileHashHex: sha256Hex(`scry-profile:${authority.publicKey.toBase58()}`),
        handleHashHex: sha256Hex('scry_core_researcher'),
        programId: solana.programId,
      });
      const initTx = await solana.sendWithKeypair(authority, [instruction]);
      expect(initTx.signature).toBeTruthy();
    }

    // 2. Commit Evidence Merkle Root PDA
    const snapshotId = `snap-${runId}`;
    const merkleRootHex = hashCanonicalObject({ snapshotId, source: 'coingecko', records: 4 }).hashHex;
    const { instruction: evIx } = buildCommitEvidenceRootIx({
      author: authority.publicKey,
      snapshotId,
      merkleRootHex,
      leafCount: 4,
      programId: solana.programId,
    });
    const evTx = await solana.sendWithKeypair(authority, [evIx]);
    expect(evTx.signature).toBeTruthy();

    const onchainEv = await solana.fetchEvidenceRootOnchain(snapshotId);
    expect(onchainEv).not.toBeNull();
    expect(onchainEv!.merkleRoot).toBe(merkleRootHex);
    expect(onchainEv!.leafCount).toBe(4);

    // 3. Register Dossier v1 PDA
    const dossierId = `dossier-${runId}`;
    const v1ContentHash = hashCanonicalObject({ dossierId, version: 1, verdict: 'bullish' }).hashHex;
    const { instruction: dosIx } = buildRegisterDossierIx({
      author: authority.publicKey,
      dossierId,
      evidenceRootHashHex: merkleRootHex,
      contentHashHex: v1ContentHash,
      programId: solana.programId,
    });
    const dosTx = await solana.sendWithKeypair(authority, [dosIx]);
    expect(dosTx.signature).toBeTruthy();

    const onchainDosV1 = await solana.fetchDossierOnchain(dossierId);
    expect(onchainDosV1).not.toBeNull();
    expect(onchainDosV1!.contentHash).toBe(v1ContentHash);
    expect(onchainDosV1!.evidenceRootHash).toBe(merkleRootHex);
    expect(onchainDosV1!.latestVersion).toBe(1);

    // 4. Security check: duplicate register_dossier on same dossierId MUST fail onchain
    let duplicateFailed = false;
    try {
      await solana.sendWithKeypair(authority, [dosIx]);
    } catch {
      duplicateFailed = true;
    }
    expect(duplicateFailed).toBe(true);

    // 5. Append Dossier v2 PDA (immutable v1 preserved)
    const v2ContentHash = hashCanonicalObject({ dossierId, version: 2, verdict: 'bullish', correction: 'clarified risk' }).hashHex;
    const { instruction: v2Ix } = buildRegisterDossierVersionIx({
      author: authority.publicKey,
      dossierId,
      newVersion: 2,
      newContentHashHex: v2ContentHash,
      newEvidenceRootHashHex: merkleRootHex,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [v2Ix]);
    const onchainDosV2 = await solana.fetchDossierOnchain(dossierId);
    expect(onchainDosV2!.latestVersion).toBe(2);
    expect(onchainDosV2!.contentHash).toBe(v2ContentHash);

    // 6. Register Forecast PDA + Commit Outcome PDA
    const forecastId = `fc-${runId}`;
    const fcContentHash = hashCanonicalObject({ forecastId, target: 50 }).hashHex;
    const { instruction: fcIx } = buildRegisterForecastIx({
      author: authority.publicKey,
      forecastId,
      subjectHashHex: sha256Hex('SOL above $50'),
      forecastTypeCode: 0,
      contentHashHex: fcContentHash,
      evidenceRootHashHex: merkleRootHex,
      resolutionConditionHashHex: sha256Hex('price >= 50'),
      resolutionTimestamp: Math.floor(Date.now() / 1000) + 3600,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [fcIx]);

    const outcomeHashHex = hashCanonicalObject({ forecastId, result: 'correct', observed: 57.7 }).hashHex;
    const { instruction: outIx } = buildCommitOutcomeIx({
      evaluator: authority.publicKey,
      forecastId,
      outcomeHashHex,
      evidenceReferenceHashHex: merkleRootHex,
      evaluatorVersion: 1,
      resultCategoryCode: OUTCOME_RESULT_CODES.correct!,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [outIx]);

    const onchainOutcome = await solana.fetchOutcomeOnchain(forecastId);
    expect(onchainOutcome).not.toBeNull();
    expect(onchainOutcome!.outcomeHash).toBe(outcomeHashHex);
    expect(onchainOutcome!.resultCategory).toBe(0);
  }, 120_000);
});
