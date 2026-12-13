import { describe, it, expect } from 'vitest';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import {
  canonicalJson,
  hashCanonicalObject,
  hashPassword,
  verifyPassword,
  signWebhookPayload,
  verifyWebhookSignature,
  generateApiKey,
} from '@scry/shared';
import { buildMerkleTree, verifyMerkleProof } from '@scry/evidence';
import { auditAnalystClaims } from '@scry/analysts';
import { computeBrierScore } from '@scry/evaluation';
import { computeReputationMetrics, wilsonConfidenceInterval } from '@scry/reputation';
import {
  deriveProtocolConfigPda,
  deriveResearcherPda,
  deriveDossierPda,
  deriveDossierVersionPda,
  deriveForecastPda,
  deriveOutcomePda,
  verifySolanaWalletSignature,
} from '@scry/solana';

describe('Scry Core Cryptography, Canonicalization & Merkle Engine', () => {
  it('produces identical canonical JSON and SHA-256 regardless of object key order', () => {
    const a = { z: 1, a: { c: true, b: [3, 2, 1] }, m: 'sol' };
    const b = { m: 'sol', a: { b: [3, 2, 1], c: true }, z: 1 };
    const ha = hashCanonicalObject(a);
    const hb = hashCanonicalObject(b);
    expect(ha.canonical).toBe(hb.canonical);
    expect(ha.hashHex).toBe(hb.hashHex);
    expect(ha.hashBytes.length).toBe(32);
  });

  it('rejects non-finite numbers in canonicalJson', () => {
    expect(() => canonicalJson({ bad: NaN })).toThrow();
    expect(() => canonicalJson({ bad: Infinity })).toThrow();
  });

  it('builds a valid SHA-256 Merkle tree and verifies every inclusion proof', () => {
    const leaves = ['EV-01', 'EV-02', 'EV-03', 'EV-04', 'EV-05'].map((c) => hashCanonicalObject({ c }).hashHex);
    const tree = buildMerkleTree(leaves);
    expect(tree.root).toHaveLength(64);
    for (let i = 0; i < leaves.length; i++) {
      expect(verifyMerkleProof(leaves[i]!, tree.proofs[i]!, tree.root)).toBe(true);
    }
    // Tampering with leaf must fail proof verification
    const tampered = hashCanonicalObject({ c: 'TAMPERED' }).hashHex;
    expect(verifyMerkleProof(tampered, tree.proofs[0]!, tree.root)).toBe(false);
  });

  it('verifies password hashing, API keys, and HMAC webhook signatures', () => {
    const h = hashPassword('SuperSecureScry2026!');
    expect(verifyPassword('SuperSecureScry2026!', h)).toBe(true);
    expect(verifyPassword('wrong', h)).toBe(false);

    const k = generateApiKey('scry_live');
    expect(k.rawKey.startsWith('scry_live_')).toBe(true);
    expect(k.keyHash).toHaveLength(64);

    const ts = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({ event: 'dossier.published' });
    const sig = signWebhookPayload(payload, 'whsec_test', ts);
    expect(verifyWebhookSignature(payload, sig, 'whsec_test')).toBe(true);
    expect(verifyWebhookSignature(payload, sig, 'wrong_secret')).toBe(false);
  });
});

describe('Scry Analyst Claim Auditing', () => {
  it('flags observed_fact claims missing valid snapshot evidence IDs', () => {
    const valid = new Set(['EV-01', 'EV-02']);
    const audit = auditAnalystClaims(
      {
        conclusion: 'SOL liquidity remains healthy with strong 24h volume.',
        recommendedVerdict: 'bullish',
        confidence: 0.68,
        supportingArguments: ['Strong pool depth'],
        contradictingArguments: ['Top-10 concentration'],
        claims: [
          { claimType: 'observed_fact', statement: 'Spot price is $57.70', evidenceIds: ['EV-01'] },
          { claimType: 'observed_fact', statement: 'Hallucinated metric', evidenceIds: ['EV-99'] },
          { claimType: 'derived_calculation', statement: 'Uncited ratio', evidenceIds: [] },
          { claimType: 'hypothesis', statement: 'Momentum may continue', evidenceIds: [] },
        ],
        evidenceReferences: ['EV-01'],
        risks: ['Macro drawdown'],
        missingInformation: [],
        invalidationConditions: ['Price below $50'],
        suggestedEvaluationMethod: 'Compare 7d CoinGecko close',
      },
      valid
    );
    expect(audit.verifiedClaims).toBe(2);
    expect(audit.unsupportedClaimsCount).toBe(2);
    expect(audit.invalidEvidenceIds).toEqual(['EV-99']);
  });
});

describe('Scry Evaluation, Brier Scoring & Reputation Safeguards', () => {
  it('computes exact Brier scores', () => {
    expect(computeBrierScore(0.9, 1)).toBeCloseTo(0.01, 5);
    expect(computeBrierScore(0.9, 0)).toBeCloseTo(0.81, 5);
    expect(computeBrierScore(0.5, 1)).toBeCloseTo(0.25, 5);
  });

  it('penalizes overconfident poorly calibrated analysts and shrinks small samples', () => {
    // Small sample (1/1 lucky forecast) stays provisional and shrunk toward 50
    const luckyOne = computeReputationMetrics(
      [
        {
          forecastId: '1',
          category: 'directional_price',
          horizonSeconds: 3600,
          probability: 0.9,
          confidence: 0.9,
          result: 'correct',
          brierScore: 0.01,
          absoluteError: 1,
          percentageError: 2,
          resolvedAt: new Date(),
        },
      ],
      2
    );
    expect(luckyOne.qualificationTier).toBe('provisional');
    expect(luckyOne.credibilityScore).toBeLessThan(65);
    expect(luckyOne.unresolvedCount).toBe(2);

    // Overconfident 90% analyst who is only right 50% of the time across 10 forecasts -> high calibration error!
    const overconfidentObs = Array.from({ length: 10 }, (_, i) => {
      const hit = i < 5;
      return {
        forecastId: `oc-${i}`,
        category: 'directional_price',
        horizonSeconds: 86400,
        probability: 0.9,
        confidence: 0.9,
        result: hit ? 'correct' : 'incorrect',
        brierScore: computeBrierScore(0.9, hit ? 1 : 0),
        absoluteError: null,
        percentageError: null,
        resolvedAt: new Date(),
      };
    });
    const overconfidentRep = computeReputationMetrics(overconfidentObs, 0);
    expect(overconfidentRep.qualificationTier).toBe('established');
    expect(overconfidentRep.calibrationError).toBeCloseTo(0.4, 2);
    expect(overconfidentRep.brierScore).toBeCloseTo(0.41, 2);

    const ci = wilsonConfidenceInterval(5, 10);
    expect(ci.low!).toBeGreaterThan(0.2);
    expect(ci.high!).toBeLessThan(0.8);
  });
});

describe('Scry Solana PDAs & SIWS Wallet Signature Verification', () => {
  it('derives deterministic PDAs and verifies Ed25519 wallet signatures', () => {
    const kp = Keypair.generate();
    const [pc1] = deriveProtocolConfigPda();
    const [pc2] = deriveProtocolConfigPda();
    expect(pc1.toBase58()).toBe(pc2.toBase58());

    const [r1] = deriveResearcherPda(kp.publicKey);
    const [r2] = deriveResearcherPda(kp.publicKey);
    expect(r1.toBase58()).toBe(r2.toBase58());
    expect(pc1.toBase58()).not.toBe(r1.toBase58());

    const [d1] = deriveDossierPda('dossier-uuid-1');
    const [dv1] = deriveDossierVersionPda('dossier-uuid-1', 1);
    const [dv2] = deriveDossierVersionPda('dossier-uuid-1', 2);
    expect(d1.toBase58()).not.toBe(dv1.toBase58());
    expect(dv1.toBase58()).not.toBe(dv2.toBase58());

    const [f1] = deriveForecastPda('forecast-uuid-1');
    const [o1] = deriveOutcomePda('forecast-uuid-1');
    expect(f1.toBase58()).not.toBe(o1.toBase58());

    const msg = 'Scry Network Authentication\nNonce: test123';
    const sig = nacl.sign.detached(new TextEncoder().encode(msg), kp.secretKey);
    const sigB58 = bs58.encode(sig);
    expect(verifySolanaWalletSignature({ walletAddress: kp.publicKey.toBase58(), message: msg, signature: sigB58 })).toBe(true);
    expect(verifySolanaWalletSignature({ walletAddress: kp.publicKey.toBase58(), message: msg + 'tampered', signature: sigB58 })).toBe(false);
  });
});
