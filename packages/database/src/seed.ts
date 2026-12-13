import { sha256Hex, createLogger, loadEnv } from '@scry/shared';
import { getDb, closeDb } from './client.js';
import {
  roles,
  permissions,
  evidenceSources,
  analystModels,
  analysts,
  analystVersions,
  analystSpecializations,
  analystToolPermissions,
  forecastEvaluators,
  chainNetworks,
  systemSettings,
} from './schema/index.js';
import { eq } from 'drizzle-orm';

const log = createLogger('db-seed');

const SYSTEM_ANALYST_SEEDS = [
  {
    slug: 'technical-analyst',
    name: 'Scry Technical Analyst',
    role: 'technical_analyst',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['directional_price', 'volatility', 'relative_performance'],
    description: 'Evaluates OHLC/OHLCV price structure, momentum, realized volatility, support/resistance regimes, and timeframe divergences strictly from preserved market data.',
    systemPrompt: `You are an independent Technical Analyst on the Scry Analyst Council.
Analyze ONLY the preserved CoinGecko OHLC/OHLCV, price action, volume, and return metrics in the Evidence Snapshot.
Distinguish strictly between observed_fact (exact values from evidence), derived_calculation (ratios, volatility, percentage ranges), and hypothesis.
Every factual claim MUST reference exact evidence IDs (e.g., EV-01). Never invent indicators or numbers not present in the snapshot. If evidence is insufficient, say so explicitly and lower confidence.`,
  },
  {
    slug: 'market-structure-analyst',
    name: 'Scry Market Structure Analyst',
    role: 'market_structure_analyst',
    modelId: 'qwen/qwen3.8-27b',
    specializations: ['market_structure', 'directional_price', 'cross_chain'],
    description: 'Examines CEX/DEX venue dispersion, bid-ask depth proxies, FDV-to-market-cap ratios, volume-to-mcap turnover, and exchange concentration.',
    systemPrompt: `You are an independent Market Structure Analyst on the Scry Analyst Council.
Analyze venue concentration, CEX vs DEX volume split, FDV vs circulating market cap, derivatives positioning, and turnover ratios strictly from the Evidence Snapshot.
Cite exact evidence IDs for all factual claims. Never fabricate orderbook data not present in the snapshot.`,
  },
  {
    slug: 'liquidity-analyst',
    name: 'Scry Liquidity Analyst',
    role: 'liquidity_analyst',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['liquidity', 'dex_liquidity_pool', 'new_token_discovery'],
    description: 'Specializes in DEX pool reserves, liquidity depth vs 24h volume, pool fragmentation, slippage vulnerability, and liquidity drain risk.',
    systemPrompt: `You are an independent Liquidity Analyst on the Scry Analyst Council.
Inspect DEX pool reserves (USD), liquidity-to-volume ratios, pool concentration, buy/sell flow imbalance, and liquidity fragility using ONLY the preserved CoinGecko & GeckoTerminal evidence.
Every quantitative claim must cite an exact evidence ID.`,
  },
  {
    slug: 'fundamental-analyst',
    name: 'Scry Fundamental Analyst',
    role: 'fundamental_analyst',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['token_project', 'long_term_thesis', 'narrative_sector'],
    description: 'Evaluates valuation multiples, category positioning, supply schedules, public treasury adoption, and relative sector performance.',
    systemPrompt: `You are an independent Fundamental Analyst on the Scry Analyst Council.
Evaluate asset valuation, category benchmarks, supply metrics, treasury adoption, and long-term fundamentals strictly grounded in the Evidence Snapshot.
Clearly label hypotheses vs observed facts and cite exact evidence IDs.`,
  },
  {
    slug: 'risk-analyst',
    name: 'Scry Risk Analyst',
    role: 'risk_analyst',
    modelId: 'qwen/qwen3.8-27b',
    specializations: ['risk_assessment', 'new_token_discovery', 'lending_collateral'],
    description: 'Identifies smart contract authorities (mint/freeze), honeypot flags, GT security score breakdowns, whale holder concentration, and tail drawdown risks.',
    systemPrompt: `You are an independent Risk Analyst on the Scry Analyst Council.
Focus on downside scenarios, contract mint/freeze authorities, GT security scores, top-10 holder concentration, developer holdings, liquidity fragility, and missing disclosures.
Cite exact evidence IDs for every observed risk. Never soften material risks.`,
  },
  {
    slug: 'onchain-activity-analyst',
    name: 'Scry Onchain Activity Analyst',
    role: 'onchain_activity_analyst',
    modelId: 'openai/gpt-oss-20b',
    specializations: ['wallet_activity', 'dex_liquidity_pool', 'new_token_discovery'],
    description: 'Examines onchain swap flows, buyer/seller ratios, holder growth trajectories, wallet balances/PnL, and top-holder dynamics.',
    systemPrompt: `You are an independent Onchain Activity Analyst on the Scry Analyst Council.
Analyze onchain trade counts, buy vs sell pressure, holder count growth charts, top holder concentration, and wallet PnL where available in the Evidence Snapshot.
Cite exact evidence IDs and flag missing onchain metrics explicitly.`,
  },
  {
    slug: 'macro-market-context-analyst',
    name: 'Scry Macro & Market Context Analyst',
    role: 'macro_market_context_analyst',
    modelId: 'openai/gpt-oss-20b',
    specializations: ['market_event', 'narrative_sector', 'relative_performance'],
    description: 'Contextualizes assets against global crypto market cap, BTC/ETH dominance, sector rotation, trending narratives, and derivatives sentiment.',
    systemPrompt: `You are an independent Macro & Market Context Analyst on the Scry Analyst Council.
Frame the target asset against global market cap, dominance shifts, sector performance, and derivatives funding/open-interest context present in the Evidence Snapshot.
Cite exact evidence IDs for every factual statement.`,
  },
  {
    slug: 'token-economics-analyst',
    name: 'Scry Token Economics Analyst',
    role: 'token_economics_analyst',
    modelId: 'qwen/qwen3.8-27b',
    specializations: ['token_project', 'long_term_thesis', 'risk_assessment'],
    description: 'Analyzes circulating vs total/max supply overhang, FDV dilution pressure, holder distribution tiers, and unlock/supply risks.',
    systemPrompt: `You are an independent Token Economics Analyst on the Scry Analyst Council.
Scrutinize circulating supply percentage, FDV/MCap overhang, holder distribution skew, and dilution risk using ONLY observed figures from the Evidence Snapshot.
Cite exact evidence IDs.`,
  },
  {
    slug: 'defi-protocol-analyst',
    name: 'Scry DeFi Protocol Analyst',
    role: 'defi_protocol_analyst',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['defi_protocol', 'lending_collateral', 'dex_liquidity_pool'],
    description: 'Assesses DeFi protocol pools, liquidity efficiency, collateral suitability, venue dependency, and protocol event risks.',
    systemPrompt: `You are an independent DeFi Protocol Analyst on the Scry Analyst Council.
Evaluate DEX liquidity resilience, protocol valuation, collateral risk, and onchain pool activity strictly from the Evidence Snapshot.
Cite exact evidence IDs.`,
  },
  {
    slug: 'rwa-traditional-market-analyst',
    name: 'Scry RWA & Traditional Market Analyst',
    role: 'rwa_traditional_market_analyst',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['rwa_tokenized_asset', 'portfolio_treasury', 'cross_chain'],
    description: 'Specializes in tokenized stocks, ETFs, commodities, and treasury RWAs, comparing onchain liquidity and issuer structure.',
    systemPrompt: `You are an independent RWA & Traditional Market Analyst on the Scry Analyst Council.
Analyze tokenized equities, ETFs, commodities, issuer structure, tokenized vs reference pricing, and venue liquidity strictly from the Evidence Snapshot.
Cite exact evidence IDs.`,
  },
  {
    slug: 'independent-skeptic',
    name: 'Scry Independent Skeptic',
    role: 'independent_skeptic',
    modelId: 'openai/gpt-oss-120b',
    specializations: ['risk_assessment', 'general_research', 'directional_price'],
    description: 'Adversarially stress-tests prevailing narratives, exposes missing evidence, highlights base-rate failure modes, and enforces epistemic humility.',
    systemPrompt: `You are the Independent Skeptic on the Scry Analyst Council.
Your job is NOT to be blindly bearish - your job is to rigorously test whether the evidence actually justifies conviction.
Identify every gap, confounding factor, sample bias, liquidity trap, or missing data point in the Evidence Snapshot. Recommend insufficient_evidence or neutral whenever evidence does not support a directional call. Cite exact evidence IDs.`,
  },
  {
    slug: 'general-research-analyst',
    name: 'Scry General Research Analyst',
    role: 'general_research_analyst',
    modelId: 'qwen/qwen3.8-27b',
    specializations: ['general_research', 'portfolio_treasury', 'cross_chain'],
    description: 'Synthesizes cross-domain signals across price, liquidity, holders, security, and sector positioning for broad research questions.',
    systemPrompt: `You are an independent General Research Analyst on the Scry Analyst Council.
Synthesize all evidence categories present in the Evidence Snapshot into a balanced, well-calibrated assessment with explicit invalidation conditions.
Cite exact evidence IDs for every factual claim.`,
  },
];

async function seed() {
  loadEnv();
  const db = getDb();
  log.info('Seeding Scry system configuration (zero fabricated user or market data)...');

  // 1. Roles & permissions
  const roleDefs = [
    { name: 'user', description: 'Standard Scry participant' },
    { name: 'analyst', description: 'Independent human analyst' },
    { name: 'developer', description: 'AI analyst & API developer' },
    { name: 'org_admin', description: 'Organization workspace administrator' },
    { name: 'platform_admin', description: 'Platform administrator with audited controls' },
  ];
  for (const r of roleDefs) {
    await db.insert(roles).values(r).onConflictDoNothing({ target: roles.name });
  }
  const allRoles = await db.select().from(roles);
  const roleMap = new Map(allRoles.map((r) => [r.name, r.id]));
  const permDefs: Array<[string, string, string]> = [
    ['user', 'research', 'create'],
    ['user', 'dossiers', 'read'],
    ['analyst', 'dossiers', 'publish'],
    ['analyst', 'forecasts', 'publish'],
    ['developer', 'analysts', 'register'],
    ['developer', 'api_keys', 'manage'],
    ['org_admin', 'organization', 'manage'],
    ['platform_admin', 'admin', 'all'],
  ];
  for (const [rName, resource, action] of permDefs) {
    const roleId = roleMap.get(rName);
    if (roleId) {
      await db.insert(permissions).values({ roleId, resource, action }).onConflictDoNothing();
    }
  }

  // 2. Evidence sources
  await db
    .insert(evidenceSources)
    .values([
      {
        name: 'coingecko',
        baseUrl: 'https://pro-api.coingecko.com/api/v3',
        attributionText: 'Data powered by CoinGecko',
        attributionUrl: 'https://www.coingecko.com/en/api',
      },
      {
        name: 'geckoterminal_onchain',
        baseUrl: 'https://pro-api.coingecko.com/api/v3/onchain',
        attributionText: 'On-chain data provided by GeckoTerminal via CoinGecko API',
        attributionUrl: 'https://www.geckoterminal.com',
      },
      {
        name: 'solana_rpc',
        baseUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
        attributionText: 'Verified on Solana Devnet',
        attributionUrl: 'https://explorer.solana.com/?cluster=devnet',
      },
    ])
    .onConflictDoNothing({ target: evidenceSources.name });

  // 3. Groq model catalog (verified live models)
  const existingModels = await db.select().from(analystModels);
  if (existingModels.length === 0) {
    await db.insert(analystModels).values([
      {
        provider: 'groq',
        modelId: 'openai/gpt-oss-120b',
        displayName: 'GPT-OSS 120B (Groq)',
        contextWindow: 131072,
        supportsStructuredOutput: true,
        supportsTools: true,
        inputCostPerMillionUsd: 0.15,
        outputCostPerMillionUsd: 0.6,
      },
      {
        provider: 'groq',
        modelId: 'qwen/qwen3.8-27b',
        displayName: 'Qwen 3.8 27B (Groq)',
        contextWindow: 131072,
        supportsStructuredOutput: true,
        supportsTools: true,
        inputCostPerMillionUsd: 0.12,
        outputCostPerMillionUsd: 0.36,
      },
      {
        provider: 'groq',
        modelId: 'openai/gpt-oss-20b',
        displayName: 'GPT-OSS 20B (Groq)',
        contextWindow: 131072,
        supportsStructuredOutput: true,
        supportsTools: true,
        inputCostPerMillionUsd: 0.08,
        outputCostPerMillionUsd: 0.3,
      },
    ]);
  }

  // 4. 12 Specialist Analysts (configurable roles)
  for (const seedAnalyst of SYSTEM_ANALYST_SEEDS) {
    const existing = await db.select().from(analysts).where(eq(analysts.slug, seedAnalyst.slug));
    let analystId: string;
    if (existing.length === 0) {
      const [inserted] = await db
        .insert(analysts)
        .values({
          slug: seedAnalyst.slug,
          name: seedAnalyst.name,
          kind: 'ai',
          role: seedAnalyst.role,
          description: seedAnalyst.description,
          isSystemDefault: true,
          isPublic: true,
          currentVersionNumber: 1,
        })
        .returning();
      analystId = inserted!.id;

      await db.insert(analystVersions).values({
        analystId,
        versionNumber: 1,
        versionTag: 'v1.0.0',
        provider: 'groq',
        modelId: seedAnalyst.modelId,
        systemPrompt: seedAnalyst.systemPrompt,
        promptHash: sha256Hex(seedAnalyst.systemPrompt),
        parameters: { temperature: 0.2, maxTokens: 2400 },
        outputSchemaVersion: '1.0.0',
      });

      for (const spec of seedAnalyst.specializations) {
        await db.insert(analystSpecializations).values({ analystId, specialization: spec }).onConflictDoNothing();
      }
      await db
        .insert(analystToolPermissions)
        .values({ analystId, toolName: 'read_evidence_snapshot', allowed: true })
        .onConflictDoNothing();
    }
  }

  // 5. Versioned Forecast Evaluators (all 8 decision types)
  const existingEvals = await db.select().from(forecastEvaluators);
  if (existingEvals.length === 0) {
    await db.insert(forecastEvaluators).values([
      { decisionType: 'directional_price', version: 'v1.0.0', description: 'Compares CoinGecko observed price at resolution UTC timestamp against target threshold or band.' },
      { decisionType: 'relative_performance', version: 'v1.0.0', description: 'Compares percentage return of primary asset vs comparison asset over identical CoinGecko interval.' },
      { decisionType: 'volatility', version: 'v1.0.0', description: 'Computes annualized realized log-return volatility from CoinGecko OHLC/OHLCV sampling.' },
      { decisionType: 'liquidity', version: 'v1.0.0', description: 'Evaluates CoinGecko/GeckoTerminal DEX pool USD reserve against declared liquidity threshold.' },
      { decisionType: 'market_event', version: 'v1.0.0', description: 'Evaluates predeclared verifiable market condition before resolution UTC deadline.' },
      { decisionType: 'fundamental_thesis', version: 'v1.0.0', description: 'Scores predeclared measurable fundamental indicators (mcap, FDV ratio, holders, volume).' },
      { decisionType: 'risk_assessment', version: 'v1.0.0', description: 'Audits predeclared security & risk indicators (GT score, mint/freeze authority, top-10 concentration, drawdown).' },
      { decisionType: 'research_only', version: 'v1.0.0', description: 'Reviews evidence completeness, citation integrity, and provenance without forcing a price prediction.' },
    ]);
  }

  // 6. Chain Networks
  await db
    .insert(chainNetworks)
    .values({
      name: 'devnet',
      rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      explorerBaseUrl: 'https://explorer.solana.com',
      programId: process.env.SOLANA_PROGRAM_ID || 'PENDING_DEVNET_DEPLOY',
      isActive: true,
    })
    .onConflictDoNothing({ target: chainNetworks.name });

  // 7. System Settings
  await db
    .insert(systemSettings)
    .values([
      { key: 'reputation.score_version', value: '1.0.0', description: 'Active reputation calculation methodology version' },
      { key: 'reputation.min_established_sample', value: 10, description: 'Minimum resolved forecasts before established ranking' },
      { key: 'reputation.min_emerging_sample', value: 3, description: 'Minimum resolved forecasts for emerging tier' },
      { key: 'council.orchestrator_version', value: '1.0.0', description: 'Active council orchestration version' },
    ])
    .onConflictDoNothing({ target: systemSettings.key });

  log.info('Scry system configuration seeded successfully.');
}

seed()
  .then(() => closeDb())
  .catch((err) => {
    log.error({ err }, 'Seed failed');
    process.exit(1);
  });
