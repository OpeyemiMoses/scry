import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import crypto from 'node:crypto';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import type { FastifyInstance } from 'fastify';
import { createApiServer } from '@scry/api/src/server.js';
import { closeDb } from '@scry/database';
import { verifySnapshotIntegrity } from '@scry/evidence';

describe('Scry Live End-to-End Backend Integration & Security Suite', () => {
  let app: FastifyInstance;
  let userToken = '';
  let userId = '';
  let secondUserToken = '';
  let generatedDossierId = '';
  let generatedSnapshotId = '';

  const runSuffix = crypto.randomBytes(4).toString('hex');

  beforeAll(async () => {
    app = await createApiServer({ enableQueue: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await closeDb();
  });

  it('1. Health & Developer Documentation endpoints respond cleanly', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.network).toBe('devnet');

    const docs = await app.inject({ method: 'GET', url: '/api/v1/developer/documentation' });
    expect(docs.statusCode).toBe(200);
    expect(docs.json().data.endpoints.length).toBeGreaterThan(10);
  });

  it('2. Registers users, enforces auth, and verifies Solana SIWS wallet auth + replay protection', async () => {
    const reg = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: `researcher_${runSuffix}@scry.network`,
        password: 'ScryPassword2026!',
        displayName: 'Lead Scry Researcher',
        handle: `res_${runSuffix}`,
        role: 'analyst',
      },
    });
    expect(reg.statusCode).toBe(201);
    const regData = reg.json().data;
    userToken = regData.token;
    userId = regData.user.id;

    // Register second user for access control security tests
    const reg2 = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        email: `other_${runSuffix}@scry.network`,
        password: 'ScryPassword2026!',
        displayName: 'Other User',
        handle: `oth_${runSuffix}`,
      },
    });
    expect(reg2.statusCode).toBe(201);
    secondUserToken = reg2.json().data.token;

    // SIWS wallet authentication
    const kp = Keypair.generate();
    const nonceRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/wallet/nonce',
      payload: { walletAddress: kp.publicKey.toBase58(), network: 'devnet' },
    });
    expect(nonceRes.statusCode).toBe(200);
    const { nonce, message } = nonceRes.json().data;

    // Invalid signature must fail (401)
    const badSigRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/wallet/verify',
      payload: {
        walletAddress: kp.publicKey.toBase58(),
        nonce,
        signature: bs58.encode(new Uint8Array(64).fill(1)),
        network: 'devnet',
      },
    });
    expect(badSigRes.statusCode).toBe(401);

    // Valid Ed25519 signature must succeed
    const sig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(message), kp.secretKey));
    const verifyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/wallet/verify',
      payload: { walletAddress: kp.publicKey.toBase58(), nonce, signature: sig, network: 'devnet' },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().data.verified).toBe(true);

    // Replaying same nonce must fail (401)
    const replayRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/wallet/verify',
      payload: { walletAddress: kp.publicKey.toBase58(), nonce, signature: sig, network: 'devnet' },
    });
    expect(replayRes.statusCode).toBe(401);
  });

  it('3. Live CoinGecko Analyst API intelligence works across Coins, Onchain DEX Security, Wallets & RWAs', async () => {
    const [searchRes, poolsRes, jupOnchainRes, rwasRes] = await Promise.all([
      app.inject({ method: 'GET', url: '/api/v1/markets/search?q=jupiter' }),
      app.inject({ method: 'GET', url: '/api/v1/markets/pools?network=solana&mode=trending' }),
      app.inject({
        method: 'GET',
        url: '/api/v1/markets/onchain/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      }),
      app.inject({ method: 'GET', url: '/api/v1/markets/rwas?per_page=5' }),
    ]);

    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.json().meta.attribution.text).toContain('CoinGecko');
    expect(poolsRes.statusCode).toBe(200);
    expect(jupOnchainRes.statusCode).toBe(200);
    expect(jupOnchainRes.json().data.info.data.attributes.gt_score).toBeTypeOf('number');
    expect(rwasRes.statusCode).toBe(200);
    expect(Array.isArray(rwasRes.json().data)).toBe(true);
    expect(rwasRes.json().data.length).toBeGreaterThan(0);
  });

  it('4. Live Groq Independent Analyst Council -> Claim Audit -> Judge Verdict -> Canonical Merkle Dossier', async () => {
    const inqRes = await app.inject({
      method: 'POST',
      url: '/api/v1/research/inquiries',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        title: `Jupiter (JUP) Solana Liquidity & Risk Assessment ${runSuffix}`,
        question: 'Based strictly on current CoinGecko spot metrics, Solana DEX pools, holder distribution, and GeckoTerminal security scores, what is the 7-day risk-adjusted outlook for JUP?',
        category: 'token_project',
        decisionType: 'risk_assessment',
        primaryAsset: {
          coingeckoId: 'jupiter-exchange-solana',
          network: 'solana',
          contractAddress: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
          symbol: 'JUP',
          name: 'Jupiter',
        },
        network: 'solana',
        horizonLabel: '7d',
        depth: 'quick',
        visibility: 'public',
      },
    });
    expect(inqRes.statusCode).toBe(201);
    const inquiryId = inqRes.json().data.id;

    // Execute live research council run (CoinGecko + Groq 3 independent specialists + Judge)
    const runRes = await app.inject({
      method: 'POST',
      url: `/api/v1/research/inquiries/${inquiryId}/run?sync=true`,
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(runRes.statusCode).toBe(200);
    const runData = runRes.json().data;
    expect(runData.analystCount).toBe(3);
    expect(runData.merkleRoot).toHaveLength(64);
    expect(runData.totalTokensUsed).toBeGreaterThan(500);
    generatedDossierId = runData.dossierId;
    generatedSnapshotId = runData.snapshotId;

    // Independently verify canonical evidence Merkle tree integrity
    const integrity = await verifySnapshotIntegrity(generatedSnapshotId);
    expect(integrity.valid).toBe(true);
    expect(integrity.merkleRootMatch).toBe(true);
    expect(integrity.recordChecks.length).toBeGreaterThanOrEqual(4);

    // Reconstruct research from preserved snapshots
    const reconRes = await app.inject({
      method: 'GET',
      url: `/api/v1/dossiers/${generatedDossierId}/reconstruct`,
    });
    expect(reconRes.statusCode).toBe(200);
    const recon = reconRes.json().data;
    expect(recon.reconstructionMode).toBe('preserved_input_reconstruction');
    expect(recon.analystCouncilOutputs.length).toBe(3);
    expect(recon.judgeVerdict).toBeTruthy();

    // Append-only dossier revision preserves v1 and creates v2
    const revRes = await app.inject({
      method: 'POST',
      url: `/api/v1/dossiers/${generatedDossierId}/revisions`,
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        reason: 'Clarified invalidation threshold wording without altering analyst outputs',
        invalidationConditions: ['Top-pool reserve drops below $1M USD'],
      },
    });
    expect(revRes.statusCode).toBe(201);
    expect(revRes.json().data.versionNumber).toBe(2);
  }, 120_000);

  it('5. Enforces private research access control and blocks public onchain publication of private dossiers', async () => {
    const privDossier = await app.inject({
      method: 'POST',
      url: '/api/v1/dossiers',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        title: `Internal Desk Memo ${runSuffix}`,
        category: 'portfolio_treasury',
        executiveSummary: 'Confidential internal desk liquidity review that must never leak to public chain.',
        primaryQuestion: 'Should treasury rebalance SOL exposure?',
        assets: [{ coingeckoId: 'solana', network: 'solana', symbol: 'SOL', name: 'Solana' }],
        methodology: 'Internal review',
        verdict: 'neutral',
        confidence: 0.55,
        visibility: 'private',
      },
    });
    expect(privDossier.statusCode).toBe(201);
    const privId = privDossier.json().data.id;

    // Second user cannot read private dossier
    const readOther = await app.inject({
      method: 'GET',
      url: `/api/v1/dossiers/${privId}`,
      headers: { Authorization: `Bearer ${secondUserToken}` },
    });
    expect(readOther.statusCode).toBe(403);

    // Even author cannot publish private dossier onchain without explicitly making it public
    const pubPriv = await app.inject({
      method: 'POST',
      url: `/api/v1/dossiers/${privId}/publish`,
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { mode: 'commit_authority' },
    });
    expect(pubPriv.statusCode).toBe(403);
  });

  it('6. Evaluates real Historical Replay Forecast against live CoinGecko OHLC history and updates Brier Reputation', async () => {
    const now = Date.now();
    const originIso = new Date(now - 14 * 86400 * 1000).toISOString();
    const resIso = new Date(now - 3 * 86400 * 1000).toISOString();

    const fcRes = await app.inject({
      method: 'POST',
      url: '/api/v1/forecasts',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        dossierId: generatedDossierId || undefined,
        subject: `Historical Replay: SOL trading above $40 USD on ${resIso.slice(0, 10)}`,
        asset: { coingeckoId: 'solana', network: 'solana', symbol: 'SOL', name: 'Solana' },
        forecastType: 'absolute_price',
        decisionType: 'directional_price',
        direction: 'above',
        targetValue: 40,
        horizonSeconds: 11 * 86400,
        resolutionAt: resIso,
        probability: 0.78,
        confidence: 0.78,
        successCriteria: { metric: 'price_usd', operator: '>=', value: 40 },
        evaluationMethodology: 'CoinGecko historical daily OHLC close comparison (explicit historical replay)',
        isHistoricalReplay: true,
        historicalOriginAt: originIso,
      },
    });
    expect(fcRes.statusCode).toBe(201);
    const forecastId = fcRes.json().data.id;

    // Duplicate forecast submission must be blocked (409)
    const dupRes = await app.inject({
      method: 'POST',
      url: '/api/v1/forecasts',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        dossierId: generatedDossierId || undefined,
        subject: `Duplicate SOL forecast`,
        asset: { coingeckoId: 'solana', network: 'solana', symbol: 'SOL', name: 'Solana' },
        forecastType: 'absolute_price',
        decisionType: 'directional_price',
        direction: 'above',
        targetValue: 40,
        horizonSeconds: 11 * 86400,
        resolutionAt: resIso,
        probability: 0.78,
        confidence: 0.78,
        successCriteria: { metric: 'price_usd', operator: '>=', value: 40 },
        evaluationMethodology: 'Duplicate test',
        isHistoricalReplay: true,
        historicalOriginAt: originIso,
      },
    });
    expect(dupRes.statusCode).toBe(409);

    // Evaluate against real CoinGecko historical OHLC data
    const evalRes = await app.inject({
      method: 'POST',
      url: `/api/v1/forecasts/${forecastId}/evaluate`,
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { commitOnchain: false },
    });
    expect(evalRes.statusCode).toBe(200);
    const evalData = evalRes.json().data;
    expect(['correct', 'incorrect']).toContain(evalData.outcome.result);
    expect(evalData.outcome.observedValue).toBeTypeOf('number');
    expect(evalData.outcome.brierScore).toBeTypeOf('number');
    expect(evalData.updatedReputation.resolvedCount).toBeGreaterThanOrEqual(1);

    // Reputation & rankings endpoints reflect real computed stats
    const repRes = await app.inject({ method: 'GET', url: `/api/v1/reputation/${userId}` });
    expect(repRes.statusCode).toBe(200);
    expect(repRes.json().data.summary.resolvedForecastCount).toBeGreaterThanOrEqual(1);
  });

  it('7. Developer API keys, Organizations, Watchlists, Alerts, Bounties & Custom AI Analyst registration work end-to-end', async () => {
    const keyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/developer/api-keys',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { name: 'CI Agent Key', scopes: ['read', 'analysts:write'] },
    });
    expect(keyRes.statusCode).toBe(201);
    const rawApiKey = keyRes.json().data.apiKey;

    // Register custom AI analyst using Developer API Key (x-api-key)
    const analystRes = await app.inject({
      method: 'POST',
      url: '/api/v1/analysts',
      headers: { 'x-api-key': rawApiKey },
      payload: {
        name: `Solana Pool Sentinel ${runSuffix}`,
        slug: `pool_sentinel_${runSuffix}`,
        kind: 'ai',
        role: 'liquidity_analyst',
        description: 'Custom developer-registered agent monitoring Solana DEX liquidity depth and LP concentration.',
        specializations: ['liquidity', 'dex_liquidity_pool'],
        provider: 'groq',
        modelId: 'openai/gpt-oss-20b',
        systemPrompt: 'Analyze Solana DEX pool reserves and 24h volume strictly from the Scry Evidence Snapshot.',
      },
    });
    expect(analystRes.statusCode).toBe(201);

    // Organization creation
    const orgRes = await app.inject({
      method: 'POST',
      url: '/api/v1/organizations',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { name: `Scry Research Desk ${runSuffix}`, slug: `desk-${runSuffix}` },
    });
    expect(orgRes.statusCode).toBe(201);

    // Watchlist & Alert creation
    const wlRes = await app.inject({
      method: 'POST',
      url: '/api/v1/watchlists',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { name: 'Solana Long-Tail Core', items: [{ coingeckoId: 'solana' }, { coingeckoId: 'jupiter-exchange-solana' }] },
    });
    expect(wlRes.statusCode).toBe(201);

    const alertRes = await app.inject({
      method: 'POST',
      url: '/api/v1/alerts',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: { targetType: 'asset', targetId: 'solana', alertType: 'price_above', condition: { thresholdUsd: 100 } },
    });
    expect(alertRes.statusCode).toBe(201);

    // Bounty creation
    const bountyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/bounties',
      headers: { Authorization: `Bearer ${userToken}` },
      payload: {
        title: `Deep Solana RWA Liquidity Audit ${runSuffix}`,
        description: 'Deliver an evidence-backed dossier comparing tokenized treasury yields and Solana DEX liquidity.',
        researchCategory: 'rwa_tokenized_asset',
        deliverables: ['Published Scry dossier', 'CoinGecko RWA evidence snapshot'],
        acceptanceCriteria: 'Zero unsupported claims and verified onchain commitment',
        rewardLamports: '100000000',
        deadlineAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
      },
    });
    expect(bountyRes.statusCode).toBe(201);
  });
});
