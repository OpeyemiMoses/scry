import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { users } from './identity';
import { analysts } from './analysts';

export const reputationScores = pgTable(
  'reputation_scores',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    subjectType: varchar('subject_type', { length: 16 }).notNull(), // 'user' | 'analyst'
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    analystId: uuid('analyst_id').references(() => analysts.id, { onDelete: 'cascade' }),
    scoreVersion: varchar('score_version', { length: 32 }).notNull().default('1.0.0'),
    credibilityScore: doublePrecision('credibility_score'), // null when below min sample size
    qualificationTier: varchar('qualification_tier', { length: 32 }).notNull().default('provisional'), // provisional | emerging | established
    resolvedForecastCount: integer('resolved_forecast_count').notNull().default(0),
    unresolvedForecastCount: integer('unresolved_forecast_count').notNull().default(0),
    brierScore: doublePrecision('brier_score'),
    calibrationError: doublePrecision('calibration_error'),
    accuracy: doublePrecision('accuracy'),
    directionalAccuracy: doublePrecision('directional_accuracy'),
    meanAbsoluteError: doublePrecision('mean_absolute_error'),
    meanAbsolutePercentageError: doublePrecision('mean_absolute_percentage_error'),
    benchmarkRelativeReturn: doublePrecision('benchmark_relative_return'),
    invalidationRate: doublePrecision('invalidation_rate'),
    avgConfidence: doublePrecision('avg_confidence'),
    confidenceIntervalLow: doublePrecision('confidence_interval_low'),
    confidenceIntervalHigh: doublePrecision('confidence_interval_high'),
    explanation: jsonb('explanation').$type<Record<string, unknown>>().default({}).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('rep_scores_user_idx').on(t.userId),
    index('rep_scores_analyst_idx').on(t.analystId),
  ]
);

export const performanceMetrics = pgTable(
  'performance_metrics',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    subjectType: varchar('subject_type', { length: 16 }).notNull(),
    subjectId: uuid('subject_id').notNull(),
    category: varchar('category', { length: 64 }).notNull(),
    horizonBucket: varchar('horizon_bucket', { length: 32 }).notNull().default('all'),
    period: varchar('period', { length: 32 }).notNull().default('lifetime'), // 30d | 90d | lifetime
    sampleSize: integer('sample_size').notNull().default(0),
    brierScore: doublePrecision('brier_score'),
    calibrationError: doublePrecision('calibration_error'),
    accuracy: doublePrecision('accuracy'),
    precisionScore: doublePrecision('precision_score'),
    recallScore: doublePrecision('recall_score'),
    mae: doublePrecision('mae'),
    mape: doublePrecision('mape'),
    calibrationBuckets: jsonb('calibration_buckets').$type<Record<string, unknown>[]>().default([]).notNull(),
    scoreVersion: varchar('score_version', { length: 32 }).notNull().default('1.0.0'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('perf_metrics_uidx').on(t.subjectType, t.subjectId, t.category, t.horizonBucket, t.period),
  ]
);

export const performanceSnapshots = pgTable(
  'performance_snapshots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    subjectType: varchar('subject_type', { length: 16 }).notNull(),
    subjectId: uuid('subject_id').notNull(),
    snapshotDate: timestamp('snapshot_date', { withTimezone: true }).defaultNow().notNull(),
    metrics: jsonb('metrics').$type<Record<string, unknown>>().notNull(),
    scoreVersion: varchar('score_version', { length: 32 }).notNull().default('1.0.0'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('perf_snap_subject_idx').on(t.subjectType, t.subjectId)]
);

export const scoreCalculations = pgTable(
  'score_calculations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    subjectType: varchar('subject_type', { length: 16 }).notNull(),
    subjectId: uuid('subject_id').notNull(),
    scoreVersion: varchar('score_version', { length: 32 }).notNull(),
    inputsHash: varchar('inputs_hash', { length: 64 }).notNull(),
    outputScore: doublePrecision('output_score'),
    breakdown: jsonb('breakdown').$type<Record<string, unknown>>().notNull(),
    calculatedAt: timestamp('calculated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('score_calc_subject_idx').on(t.subjectType, t.subjectId)]
);

export const credentials = pgTable(
  'credentials',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    credentialType: varchar('credential_type', { length: 64 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    criteria: jsonb('criteria').$type<Record<string, unknown>>().default({}).notNull(),
    onchainPda: varchar('onchain_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('credentials_user_idx').on(t.userId)]
);

export const rankings = pgTable(
  'rankings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    boardType: varchar('board_type', { length: 32 }).notNull(), // researchers | ai_analysts
    category: varchar('category', { length: 64 }).notNull().default('overall'),
    period: varchar('period', { length: 32 }).notNull().default('lifetime'),
    subjectId: uuid('subject_id').notNull(),
    rank: integer('rank').notNull(),
    credibilityScore: doublePrecision('credibility_score'),
    brierScore: doublePrecision('brier_score'),
    sampleSize: integer('sample_size').notNull(),
    qualificationTier: varchar('qualification_tier', { length: 32 }).notNull(),
    computedAt: timestamp('computed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('rankings_board_cat_idx').on(t.boardType, t.category, t.period, t.rank)]
);
