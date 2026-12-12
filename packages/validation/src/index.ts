import { z } from 'zod';
import {
  DECISION_TYPES,
  FORECAST_TYPES,
  OUTCOME_RESULTS,
  PUBLICATION_STATES,
  RESEARCH_CATEGORIES,
  RESEARCH_DEPTHS,
  SPECIALIST_ROLES,
  VERDICT_TYPES,
  VISIBILITIES,
} from '@scry/shared';

export const uuidSchema = z.string().uuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const registerUserSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  displayName: z.string().min(2).max(80),
  handle: z.string().regex(/^[a-z0-9_-]{3,32}$/),
  role: z.enum(['user', 'analyst', 'developer']).default('user'),
});

export const loginUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const walletNonceSchema = z.object({
  walletAddress: z.string().min(32).max(64),
  network: z.enum(['devnet', 'mainnet-beta']).default('devnet'),
});

export const walletVerifySchema = z.object({
  walletAddress: z.string().min(32).max(64),
  signature: z.string().min(32),
  nonce: z.string().min(8),
  network: z.enum(['devnet', 'mainnet-beta']).default('devnet'),
});

export const assetReferenceSchema = z.object({
  coingeckoId: z.string().min(1).max(128).optional(),
  network: z.string().min(1).max(64).default('solana'),
  contractAddress: z.string().min(8).max(128).optional(),
  poolAddress: z.string().min(8).max(128).optional(),
  rwaId: z.string().min(1).max(128).optional(),
  symbol: z.string().min(1).max(32),
  name: z.string().min(1).max(128),
});

export const createInquirySchema = z.object({
  title: z.string().min(5).max(200),
  question: z.string().min(10).max(2000),
  category: z.enum(RESEARCH_CATEGORIES),
  decisionType: z.enum(DECISION_TYPES),
  primaryAsset: assetReferenceSchema,
  comparisonAssets: z.array(assetReferenceSchema).max(5).default([]),
  network: z.string().min(1).max(64).default('solana'),
  horizonHours: z.number().positive().max(8760).optional(),
  horizonLabel: z.string().min(1).max(64).default('7d'),
  depth: z.enum(RESEARCH_DEPTHS).default('standard'),
  requiredEvidence: z.array(z.string()).default(['market_overview', 'ohlc', 'onchain_pools', 'token_security']),
  analystIds: z.array(z.string().uuid()).optional(),
  specialistRoles: z.array(z.string()).min(1).max(12).optional(),
  visibility: z.enum(VISIBILITIES).default('public'),
  organizationId: z.string().uuid().optional(),
  evaluationMethod: z.string().min(1).max(128).optional(),
  targetConditions: z.record(z.unknown()).optional(),
  invalidationConditions: z.array(z.string().min(3).max(500)).default([]),
  userContext: z.string().max(4000).optional(),
  isHistoricalReplay: z.boolean().default(false),
  historicalSnapshotTimestamp: z.string().datetime().optional(),
});

export const analystClaimSchema = z.object({
  claimType: z.enum(['observed_fact', 'derived_calculation', 'hypothesis']),
  statement: z.string().min(5).max(1000),
  evidenceIds: z.array(z.string().min(1)).default([]),
  metricName: z.string().max(128).optional(),
  metricValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
});

export const analystStructuredOutputSchema = z.object({
  conclusion: z.string().min(10).max(2000),
  recommendedVerdict: z.string().min(2).max(64),
  confidence: z.number().min(0).max(1),
  supportingArguments: z.array(z.string().min(5).max(1000)).min(1).max(8),
  contradictingArguments: z.array(z.string().min(5).max(1000)).max(8).default([]),
  claims: z.array(analystClaimSchema).min(1).max(20),
  evidenceReferences: z.array(z.string().min(1)).default([]),
  risks: z.array(z.string().min(3).max(600)).max(8).default(['Market volatility and liquidity risk']),
  missingInformation: z.array(z.string().min(3).max(500)).default([]),
  invalidationConditions: z.array(z.string().min(3).max(500)).min(1).max(6).default(['Material reversal in observed CoinGecko metrics']),
  suggestedEvaluationMethod: z.string().min(3).max(500).default('Evaluate against CoinGecko resolution observation'),
});

export const judgeStructuredOutputSchema = z.object({
  verdict: z.string().min(2).max(64),
  confidence: z.number().min(0).max(1),
  confidenceExplanation: z.string().min(10).max(1500),
  executiveSummary: z.string().min(20).max(3000),
  keyEvidenceIds: z.array(z.string().min(1)).min(1),
  strongestOpposingArgument: z.string().min(10).max(1500),
  disagreements: z.array(
    z.object({
      topic: z.string().min(3).max(200),
      positions: z.array(
        z.object({
          analystRole: z.string(),
          stance: z.string(),
        })
      ),
      resolutionNote: z.string(),
    })
  ).default([]),
  primaryRisks: z.array(z.string().min(3).max(600)).max(10).default(['General market and liquidity risk']),
  invalidationConditions: z.array(z.string().min(3).max(600)).max(8).default(['Material reversal in observed CoinGecko metrics']),
  evaluationCriteria: z.record(z.unknown()).default({}),
  analystContributionSummary: z.array(
    z.object({
      analystId: z.string(),
      role: z.string(),
      weight: z.number().min(0).max(1),
      assessmentNote: z.string(),
    })
  ).default([]),
  judgeExplanation: z.string().min(10).max(3000).default('Synthesized from independent analyst submissions, deterministic claim audits, and preserved CoinGecko evidence.'),
});

export const createAnalystSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().regex(/^[a-z0-9_-]{3,64}$/),
  kind: z.enum(['ai', 'human']),
  role: z.string().min(2).max(64),
  description: z.string().min(10).max(2000),
  specializations: z.array(z.string().min(2).max(64)).min(1).max(10),
  provider: z.string().default('groq'),
  modelId: z.string().default('openai/gpt-oss-120b'),
  temperature: z.number().min(0).max(1.5).default(0.2),
  maxTokens: z.number().int().min(256).max(8192).default(2400),
  systemPrompt: z.string().min(20).max(8000),
  toolPermissions: z.array(z.string()).default(['read_evidence_snapshot']),
  organizationId: z.string().uuid().optional(),
  isPublic: z.boolean().default(true),
});

export const createForecastSchema = z.object({
  dossierId: z.string().uuid().optional(),
  subject: z.string().min(5).max(300),
  asset: assetReferenceSchema,
  comparisonAsset: assetReferenceSchema.optional(),
  forecastType: z.enum(FORECAST_TYPES),
  decisionType: z.enum(DECISION_TYPES),
  startingValue: z.number().optional(),
  targetValue: z.number().optional(),
  targetRangeLow: z.number().optional(),
  targetRangeHigh: z.number().optional(),
  direction: z.enum(['above', 'below', 'between', 'outperform', 'underperform', 'occur', 'not_occur']).optional(),
  horizonSeconds: z.number().int().min(60).max(31_536_000),
  resolutionAt: z.string().datetime().optional(),
  probability: z.number().min(0.01).max(0.99),
  confidence: z.number().min(0).max(1),
  successCriteria: z.record(z.unknown()),
  failureCriteria: z.record(z.unknown()).default({}),
  invalidationCriteria: z.record(z.unknown()).default({}),
  evaluationMethodology: z.string().min(5).max(2000),
  evaluatorVersion: z.string().default('v1.0.0'),
  evidenceSnapshotId: z.string().uuid().optional(),
  isHistoricalReplay: z.boolean().default(false),
  historicalOriginAt: z.string().datetime().optional(),
  visibility: z.enum(VISIBILITIES).default('public'),
});

export const createDisputeSchema = z.object({
  reasonCategory: z.enum([
    'evidence_validity',
    'source_timestamp',
    'evaluation_methodology',
    'outcome_calculation',
    'asset_mapping',
    'data_availability',
    'authorship',
    'fraud',
  ]),
  reason: z.string().min(15).max(3000),
  supportingEvidence: z.record(z.unknown()).default({}),
});

export const createBountySchema = z.object({
  title: z.string().min(5).max(200),
  description: z.string().min(20).max(4000),
  researchCategory: z.enum(RESEARCH_CATEGORIES),
  asset: assetReferenceSchema.optional(),
  deliverables: z.array(z.string().min(3)).min(1),
  acceptanceCriteria: z.string().min(10).max(2000),
  rewardLamports: z.string().regex(/^\d+$/),
  rewardCurrency: z.enum(['SOL', 'USDC']).default('SOL'),
  deadlineAt: z.string().datetime(),
  organizationId: z.string().uuid().optional(),
});

export const createAlertSchema = z.object({
  targetType: z.enum(['asset', 'pool', 'researcher', 'analyst', 'forecast', 'dossier']),
  targetId: z.string().min(1).max(200),
  alertType: z.enum([
    'price_above',
    'price_below',
    'volatility_spike',
    'liquidity_drop',
    'volume_spike',
    'forecast_resolved',
    'dossier_published',
    'dispute_opened',
  ]),
  condition: z.record(z.unknown()),
  channels: z.array(z.enum(['in_app', 'email', 'webhook'])).default(['in_app']),
});

export const createApiKeySchema = z.object({
  name: z.string().min(2).max(100),
  scopes: z.array(z.enum(['read', 'research:write', 'analysts:write', 'dossiers:write', 'forecasts:write', 'webhooks:write'])).min(1),
  rateLimitPerMinute: z.number().int().min(10).max(1000).default(120),
  organizationId: z.string().uuid().optional(),
  expiresAt: z.string().datetime().optional(),
});

export const createWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string().min(3)).min(1),
  organizationId: z.string().uuid().optional(),
});

export const createOrganizationSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().regex(/^[a-z0-9-]{3,64}$/),
  description: z.string().max(1000).optional(),
  websiteUrl: z.string().url().optional(),
});

export const createDossierSchema = z.object({
  inquiryId: z.string().uuid().optional(),
  runId: z.string().uuid().optional(),
  title: z.string().min(5).max(240),
  category: z.enum(RESEARCH_CATEGORIES),
  executiveSummary: z.string().min(20).max(4000),
  primaryQuestion: z.string().min(10).max(2000),
  assets: z.array(assetReferenceSchema).min(1),
  methodology: z.string().min(10).max(3000),
  verdict: z.string().min(2).max(64),
  confidence: z.number().min(0).max(1),
  risks: z.array(z.string()).default([]),
  invalidationConditions: z.array(z.string()).default([]),
  visibility: z.enum(VISIBILITIES).default('public'),
  organizationId: z.string().uuid().optional(),
  isSponsored: z.boolean().default(false),
  sponsorDisclosure: z.string().max(1000).optional(),
});

export {
  DECISION_TYPES,
  FORECAST_TYPES,
  OUTCOME_RESULTS,
  PUBLICATION_STATES,
  RESEARCH_CATEGORIES,
  RESEARCH_DEPTHS,
  SPECIALIST_ROLES,
  VERDICT_TYPES,
  VISIBILITIES,
};
