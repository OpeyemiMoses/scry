import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { users, organizations } from './identity';
import { analysts } from './analysts';
import { dossiers } from './publications';
import { evidenceSnapshots } from './evidence';

export const forecastEvaluators = pgTable('forecast_evaluators', {
  id: uuid('id').defaultRandom().primaryKey(),
  decisionType: varchar('decision_type', { length: 64 }).notNull(),
  version: varchar('version', { length: 32 }).notNull(),
  description: text('description').notNull(),
  rulesSchema: jsonb('rules_schema').$type<Record<string, unknown>>().default({}).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const forecasts = pgTable(
  'forecasts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id),
    analystId: uuid('analyst_id').references(() => analysts.id, { onDelete: 'set null' }),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    dossierId: uuid('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
    evidenceSnapshotId: uuid('evidence_snapshot_id').references(() => evidenceSnapshots.id, { onDelete: 'set null' }),
    subject: text('subject').notNull(),
    asset: jsonb('asset').$type<Record<string, unknown>>().notNull(),
    comparisonAsset: jsonb('comparison_asset').$type<Record<string, unknown>>(),
    forecastType: varchar('forecast_type', { length: 64 }).notNull(),
    decisionType: varchar('decision_type', { length: 64 }).notNull(),
    direction: varchar('direction', { length: 32 }),
    startingValue: doublePrecision('starting_value'),
    targetValue: doublePrecision('target_value'),
    targetRangeLow: doublePrecision('target_range_low'),
    targetRangeHigh: doublePrecision('target_range_high'),
    probability: doublePrecision('probability').notNull(),
    confidence: doublePrecision('confidence').notNull(),
    horizonSeconds: integer('horizon_seconds').notNull(),
    resolutionAt: timestamp('resolution_at', { withTimezone: true }).notNull(),
    evaluationMethodology: text('evaluation_methodology').notNull(),
    evaluatorVersion: varchar('evaluator_version', { length: 32 }).notNull().default('v1.0.0'),
    visibility: varchar('visibility', { length: 32 }).notNull().default('public'),
    status: varchar('status', { length: 32 }).notNull().default('draft'), // draft | published | evaluating | resolved | disputed
    isHistoricalReplay: boolean('is_historical_replay').notNull().default(false),
    historicalOriginAt: timestamp('historical_origin_at', { withTimezone: true }),
    dedupeKey: varchar('dedupe_key', { length: 128 }),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    onchainPda: varchar('onchain_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('forecasts_author_idx').on(t.authorUserId),
    index('forecasts_status_res_idx').on(t.status, t.resolutionAt),
    index('forecasts_dossier_idx').on(t.dossierId),
    index('forecasts_dedupe_idx').on(t.dedupeKey),
  ]
);

export const forecastVersions = pgTable(
  'forecast_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    forecastId: uuid('forecast_id')
      .notNull()
      .references(() => forecasts.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    canonicalPayload: text('canonical_payload').notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('forecast_versions_uidx').on(t.forecastId, t.versionNumber)]
);

export const forecastConditions = pgTable(
  'forecast_conditions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    forecastId: uuid('forecast_id')
      .notNull()
      .unique()
      .references(() => forecasts.id, { onDelete: 'cascade' }),
    successCriteria: jsonb('success_criteria').$type<Record<string, unknown>>().notNull(),
    failureCriteria: jsonb('failure_criteria').$type<Record<string, unknown>>().default({}).notNull(),
    invalidationCriteria: jsonb('invalidation_criteria').$type<Record<string, unknown>>().default({}).notNull(),
    dataSourceRules: jsonb('data_source_rules').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('forecast_cond_idx').on(t.forecastId)]
);

export const forecastEvaluations = pgTable(
  'forecast_evaluations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    forecastId: uuid('forecast_id')
      .notNull()
      .references(() => forecasts.id, { onDelete: 'cascade' }),
    evaluatorVersion: varchar('evaluator_version', { length: 32 }).notNull(),
    rawInputs: jsonb('raw_inputs').$type<Record<string, unknown>>().notNull(),
    computedMetrics: jsonb('computed_metrics').$type<Record<string, unknown>>().notNull(),
    observedValue: doublePrecision('observed_value'),
    outcomeResult: varchar('outcome_result', { length: 32 }).notNull(),
    brierScore: doublePrecision('brier_score'),
    absoluteError: doublePrecision('absolute_error'),
    percentageError: doublePrecision('percentage_error'),
    explanation: text('explanation').notNull(),
    evaluatedAt: timestamp('evaluated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('forecast_evals_forecast_idx').on(t.forecastId)]
);

export const forecastOutcomes = pgTable(
  'forecast_outcomes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    forecastId: uuid('forecast_id')
      .notNull()
      .unique()
      .references(() => forecasts.id, { onDelete: 'cascade' }),
    evaluationId: uuid('evaluation_id')
      .notNull()
      .references(() => forecastEvaluations.id),
    result: varchar('result', { length: 32 }).notNull(),
    observedValue: doublePrecision('observed_value'),
    brierScore: doublePrecision('brier_score'),
    evaluatorVersion: varchar('evaluator_version', { length: 32 }).notNull(),
    outcomeHash: varchar('outcome_hash', { length: 64 }).notNull(),
    evidenceReferenceHash: varchar('evidence_reference_hash', { length: 64 }).notNull(),
    onchainPda: varchar('onchain_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('forecast_outcomes_result_idx').on(t.result)]
);

export const forecastDisputes = pgTable(
  'forecast_disputes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    forecastId: uuid('forecast_id').references(() => forecasts.id, { onDelete: 'cascade' }),
    dossierId: uuid('dossier_id').references(() => dossiers.id, { onDelete: 'cascade' }),
    challengerUserId: uuid('challenger_user_id')
      .notNull()
      .references(() => users.id),
    reasonCategory: varchar('reason_category', { length: 64 }).notNull(),
    reason: text('reason').notNull(),
    supportingEvidence: jsonb('supporting_evidence').$type<Record<string, unknown>>().default({}).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('open'), // open | under_review | upheld | rejected | resolved
    resolutionNotes: text('resolution_notes'),
    reviewerUserId: uuid('reviewer_user_id').references(() => users.id),
    onchainPda: varchar('onchain_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    openedAt: timestamp('opened_at', { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => [
    index('disputes_forecast_idx').on(t.forecastId),
    index('disputes_status_idx').on(t.status),
  ]
);
