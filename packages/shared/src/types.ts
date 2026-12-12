export const RESEARCH_CATEGORIES = [
  'directional_price',
  'relative_performance',
  'market_structure',
  'liquidity',
  'volatility',
  'token_project',
  'new_token_discovery',
  'market_event',
  'narrative_sector',
  'risk_assessment',
  'portfolio_treasury',
  'defi_protocol',
  'lending_collateral',
  'dex_liquidity_pool',
  'rwa_tokenized_asset',
  'cross_chain',
  'long_term_thesis',
  'wallet_activity',
  'general_research',
] as const;
export type ResearchCategory = (typeof RESEARCH_CATEGORIES)[number];

export const DECISION_TYPES = [
  'directional_price',
  'relative_performance',
  'volatility',
  'liquidity',
  'market_event',
  'fundamental_thesis',
  'risk_assessment',
  'research_only',
] as const;
export type DecisionType = (typeof DECISION_TYPES)[number];

export const RESEARCH_DEPTHS = [
  'quick',
  'standard',
  'deep',
  'comparative',
  'continuous',
] as const;
export type ResearchDepth = (typeof RESEARCH_DEPTHS)[number];

export const VERDICT_TYPES = [
  'bullish',
  'bearish',
  'neutral',
  'no_trade',
  'overvalued',
  'undervalued',
  'high_risk',
  'low_risk',
  'improving',
  'deteriorating',
  'outperform',
  'underperform',
  'event_likely',
  'event_unlikely',
  'insufficient_evidence',
] as const;
export type VerdictType = (typeof VERDICT_TYPES)[number] | (string & {});

export const PUBLICATION_STATES = [
  'draft',
  'researching',
  'under_review',
  'ready_to_publish',
  'published',
  'monitoring',
  'resolved',
  'disputed',
  'archived',
] as const;
export type PublicationState = (typeof PUBLICATION_STATES)[number];

export const FORECAST_TYPES = [
  'absolute_price',
  'percentage_return',
  'relative_performance',
  'volatility',
  'liquidity',
  'market_cap',
  'market_event',
  'protocol_event',
  'asset_ranking',
  'time_bound_thesis',
  'risk_forecast',
] as const;
export type ForecastType = (typeof FORECAST_TYPES)[number];

export const OUTCOME_RESULTS = [
  'correct',
  'incorrect',
  'partially_correct',
  'expired',
  'invalidated',
  'inconclusive',
  'disputed',
  'unresolvable',
] as const;
export type OutcomeResult = (typeof OUTCOME_RESULTS)[number];

export const SPECIALIST_ROLES = [
  'technical_analyst',
  'market_structure_analyst',
  'liquidity_analyst',
  'fundamental_analyst',
  'risk_analyst',
  'onchain_activity_analyst',
  'macro_market_context_analyst',
  'token_economics_analyst',
  'defi_protocol_analyst',
  'rwa_traditional_market_analyst',
  'independent_skeptic',
  'general_research_analyst',
] as const;
export type SpecialistRole = (typeof SPECIALIST_ROLES)[number] | (string & {});

export const VISIBILITIES = [
  'public',
  'private',
  'organization',
  'subscribers_only',
] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const USER_ROLES = [
  'user',
  'analyst',
  'developer',
  'org_admin',
  'platform_admin',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const RECONSTRUCTION_MODES = [
  'exact_deterministic_replay',
  'preserved_input_reconstruction',
  'new_model_execution',
] as const;
export type ReconstructionMode = (typeof RECONSTRUCTION_MODES)[number];

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}
