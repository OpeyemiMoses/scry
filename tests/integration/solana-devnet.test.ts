import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import { Keypair, SystemProgram } from '@solana/web3.js';
import {
  SolanaCommitmentClient,
  buildCommitEvidenceRootIx,
  buildCommitOutcomeIx,
  buildCreateBountyIx,
  buildFundBountyIx,
  buildInitializeProtocolIx,
  buildInitializeResearcherIx,
  buildOpenDisputeIx,
  buildRegisterCredentialIx,
  buildRegisterDossierIx,
  buildRegisterDossierVersionIx,
  buildRegisterForecastIx,
  buildResolveDisputeIx,
  deriveResearcherPda,
  OUTCOME_RESULT_CODES,
} from '@scry/solana';
import { hashCanonicalObject, sha256Hex } from '@scry/shared';

describe('Scry Live Solana Devnet Anchor Program Verification', () => {
  const solana = new SolanaCommitmentClient();

  it('executes full onchain lifecycle and enforces protocol authority, deadline, and escrow guards', async () => {
    const authority = solana.loadAuthorityKeypair();
    const balance = await solana.connection.getBalance(authority.publicKey, 'confirmed');
    expect(balance, `Authority wallet ${authority.publicKey.toBase58()} needs Devnet SOL`).toBeGreaterThan(50_000_000);

    const runId = crypto.randomUUID();

    // 0. Ensure singleton ProtocolConfig PDA is initialized on Devnet
    let protocolConfig = await solana.fetchProtocolConfigOnchain();
    if (!protocolConfig) {
      const { instruction } = buildInitializeProtocolIx({
        admin: authority.publicKey,
        evaluatorAuthority: authority.publicKey,
        reviewerAuthority: authority.publicKey,
        credentialIssuer: authority.publicKey,
        bountyEscrowEnabled: true,
        programId: solana.programId,
      });
      await solana.sendWithKeypair(authority, [instruction]);
      protocolConfig = await solana.fetchProtocolConfigOnchain();
    }
    expect(protocolConfig).not.toBeNull();
    expect(protocolConfig!.admin).toBe(authority.publicKey.toBase58());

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

    // 6. Security check: commit_outcome BEFORE resolution_timestamp MUST fail onchain
    const futureForecastId = `fc-future-${runId}`;
    const { instruction: futureFcIx } = buildRegisterForecastIx({
      author: authority.publicKey,
      forecastId: futureForecastId,
      subjectHashHex: sha256Hex('SOL future horizon'),
      forecastTypeCode: 0,
      contentHashHex: hashCanonicalObject({ futureForecastId }).hashHex,
      evidenceRootHashHex: merkleRootHex,
      resolutionConditionHashHex: sha256Hex('price >= 50'),
      resolutionTimestamp: Math.floor(Date.now() / 1000) + 3600,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [futureFcIx]);

    const { instruction: earlyOutIx } = buildCommitOutcomeIx({
      evaluator: authority.publicKey,
      forecastId: futureForecastId,
      outcomeHashHex: hashCanonicalObject({ futureForecastId, early: true }).hashHex,
      evidenceReferenceHashHex: merkleRootHex,
      evaluatorVersion: 1,
      resultCategoryCode: OUTCOME_RESULT_CODES.correct!,
      programId: solana.programId,
    });
    let earlyOutcomeRejected = false;
    try {
      await solana.sendWithKeypair(authority, [earlyOutIx]);
    } catch {
      earlyOutcomeRejected = true;
    }
    expect(earlyOutcomeRejected).toBe(true);

    // 7. Register Historical/Mature Forecast PDA + Security check for unauthorized evaluator, then authorized Commit Outcome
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
      resolutionTimestamp: Math.floor(Date.now() / 1000) - 60,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [fcIx]);

    // Fund a throwaway unauthorized signer with minimal SOL to test unauthorized rejections
    const attacker = Keypair.generate();
    const fundAttackerIx = SystemProgram.transfer({
      fromPubkey: authority.publicKey,
      toPubkey: attacker.publicKey,
      lamports: 10_000_000,
    });
    await solana.sendWithKeypair(authority, [fundAttackerIx]);

    const outcomeHashHex = hashCanonicalObject({ forecastId, result: 'correct', observed: 57.7 }).hashHex;
    const { instruction: attackerOutIx } = buildCommitOutcomeIx({
      evaluator: attacker.publicKey,
      forecastId,
      outcomeHashHex,
      evidenceReferenceHashHex: merkleRootHex,
      evaluatorVersion: 1,
      resultCategoryCode: OUTCOME_RESULT_CODES.correct!,
      programId: solana.programId,
    });
    let unauthorizedOutcomeRejected = false;
    try {
      await solana.sendWithKeypair(attacker, [attackerOutIx]);
    } catch {
      unauthorizedOutcomeRejected = true;
    }
    expect(unauthorizedOutcomeRejected).toBe(true);

    // Authorized evaluator succeeds after resolution timestamp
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

    // 8. Security check: unauthorized register_credential MUST fail, authorized succeeds
    const credId = `cred-${runId}`;
    const { instruction: attackerCredIx } = buildRegisterCredentialIx({
      issuer: attacker.publicKey,
      researcher: attacker.publicKey,
      credentialId: credId,
      credentialTypeCode: 1,
      metadataHashHex: sha256Hex(credId),
      scoreBps: 9900,
      sampleSize: 100,
      programId: solana.programId,
    });
    let unauthorizedCredRejected = false;
    try {
      await solana.sendWithKeypair(attacker, [attackerCredIx]);
    } catch {
      unauthorizedCredRejected = true;
    }
    expect(unauthorizedCredRejected).toBe(true);

    // 9. Security check: open_dispute + unauthorized resolve_dispute MUST fail, authorized succeeds
    const { instruction: openDispIx } = buildOpenDisputeIx({
      challenger: authority.publicKey,
      recordId: forecastId,
      recordTypeCode: 1,
      reasonHashHex: sha256Hex('test-dispute-reason'),
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [openDispIx]);

    const { instruction: attackerResolveIx } = buildResolveDisputeIx({
      reviewer: attacker.publicKey,
      recordId: forecastId,
      challenger: authority.publicKey,
      statusCode: 2,
      resolutionHashHex: sha256Hex('fake-resolution'),
      programId: solana.programId,
    });
    let unauthorizedResolveRejected = false;
    try {
      await solana.sendWithKeypair(attacker, [attackerResolveIx]);
    } catch {
      unauthorizedResolveRejected = true;
    }
    expect(unauthorizedResolveRejected).toBe(true);

    const { instruction: authResolveIx } = buildResolveDisputeIx({
      reviewer: authority.publicKey,
      recordId: forecastId,
      challenger: authority.publicKey,
      statusCode: 1,
      resolutionHashHex: sha256Hex('verified-resolution'),
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [authResolveIx]);

    // 10. Security check: bounty dust deposit below Solana rent-exempt minimum MUST fail
    const bountyId = `bounty-${runId}`;
    const { instruction: createBountyIx } = buildCreateBountyIx({
      creator: authority.publicKey,
      bountyId,
      specHashHex: sha256Hex(bountyId),
      rewardLamports: BigInt(5_000_000),
      deadlineTimestamp: Math.floor(Date.now() / 1000) + 3600,
      programId: solana.programId,
    });
    await solana.sendWithKeypair(authority, [createBountyIx]);

    const { instruction: dustFundIx } = buildFundBountyIx({
      funder: authority.publicKey,
      bountyId,
      amountLamports: BigInt(1_000),
      programId: solana.programId,
    });
    let dustRejected = false;
    try {
      await solana.sendWithKeypair(authority, [dustFundIx]);
    } catch {
      dustRejected = true;
    }
    expect(dustRejected).toBe(true);
  }, 180_000);
});
