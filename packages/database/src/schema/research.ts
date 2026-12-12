import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { users, organizations } from './identity';
import { analysts, analystVersions } from './analysts';

export const researchTemplates = pgTable('research_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'set null' }),
  organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 120 }).notNull(),
  category: varchar('category', { length: 64 }).notNull(),
  decisionType: varchar('decision_type', { length: 64 }).notNull(),
  defaultRoles: jsonb('default_roles').$type<string[]>().default([]).notNull(),
  requiredEvidence: jsonb('required_evidence').$type<string[]>().default([]).notNull(),
  evaluationTemplate: jsonb('evaluation_template').$type<Record<string, unknown>>().default({}).notNull(),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const researchInquiries = pgTable(
  'research_inquiries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 240 }).notNull(),
    question: text('question').notNull(),
    category: varchar('category', { length: 64 }).notNull(),
    decisionType: varchar('decision_type', { length: 64 }).notNull(),
    primaryAsset: jsonb('primary_asset').$type<Record<string, unknown>>().notNull(),
    comparisonAssets: jsonb('comparison_assets').$type<Record<string, unknown>[]>().default([]).notNull(),
    network: varchar('network', { length: 64 }).notNull().default('solana'),
    horizonHours: doublePrecision('horizon_hours'),
    horizonLabel: varchar('horizon_label', { length: 64 }).notNull().default('7d'),
    depth: varchar('depth', { length: 32 }).notNull().default('standard'),
    requiredEvidence: jsonb('required_evidence').$type<string[]>().default([]).notNull(),
    selectedAnalystIds: jsonb('selected_analyst_ids').$type<string[]>().default([]).notNull(),
    visibility: varchar('visibility', { length: 32 }).notNull().default('public'),
    evaluationMethod: text('evaluation_method'),
    targetConditions: jsonb('target_conditions').$type<Record<string, unknown>>(),
    invalidationConditions: jsonb('invalidation_conditions').$type<string[]>().default([]).notNull(),
    userContext: text('user_context'),
    isHistoricalReplay: boolean('is_historical_replay').notNull().default(false),
    historicalSnapshotTimestamp: timestamp('historical_snapshot_timestamp', { withTimezone: true }),
    status: varchar('status', { length: 32 }).notNull().default('created'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('inquiries_author_idx').on(t.authorUserId),
    index('inquiries_category_idx').on(t.category),
    index('inquiries_org_idx').on(t.organizationId),
  ]
);

export const researchRuns = pgTable(
  'research_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inquiryId: uuid('inquiry_id')
      .notNull()
      .references(() => researchInquiries.id, { onDelete: 'cascade' }),
    executionTraceId: varchar('execution_trace_id', { length: 64 }).notNull(),
    orchestratorVersion: varchar('orchestrator_version', { length: 32 }).notNull().default('1.0.0'),
    status: varchar('status', { length: 32 }).notNull().default('queued'),
    currentStage: varchar('current_stage', { length: 64 }).notNull().default('queued'),
    progressPercent: integer('progress_percent').notNull().default(0),
    evidenceSnapshotId: uuid('evidence_snapshot_id'),
    totalTokensUsed: integer('total_tokens_used').notNull().default(0),
    estimatedCostUsd: doublePrecision('estimated_cost_usd').notNull().default(0),
    errorMessage: text('error_message'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('runs_inquiry_idx').on(t.inquiryId),
    index('runs_status_idx').on(t.status),
  ]
);

export const researchRunEvents = pgTable(
  'research_run_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => researchRuns.id, { onDelete: 'cascade' }),
    stage: varchar('stage', { length: 64 }).notNull(),
    eventType: varchar('event_type', { length: 64 }).notNull(),
    message: text('message').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('run_events_run_idx').on(t.runId)]
);

export const researchParticipants = pgTable(
  'research_participants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => researchRuns.id, { onDelete: 'cascade' }),
    analystId: uuid('analyst_id').references(() => analysts.id, { onDelete: 'set null' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    participantKind: varchar('participant_kind', { length: 16 }).notNull().default('ai'),
    role: varchar('role', { length: 64 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('assigned'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('participants_run_idx').on(t.runId)]
);

export const analystSubmissions = pgTable(
  'analyst_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => researchRuns.id, { onDelete: 'cascade' }),
    analystId: uuid('analyst_id').references(() => analysts.id, { onDelete: 'set null' }),
    analystVersionId: uuid('analyst_version_id').references(() => analystVersions.id, { onDelete: 'set null' }),
    authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    role: varchar('role', { length: 64 }).notNull(),
    kind: varchar('kind', { length: 16 }).notNull().default('ai'),
    provider: varchar('provider', { length: 64 }),
    modelId: varchar('model_id', { length: 128 }),
    promptTemplateVersion: varchar('prompt_template_version', { length: 64 }),
    conclusion: text('conclusion').notNull(),
    recommendedVerdict: varchar('recommended_verdict', { length: 64 }).notNull(),
    confidence: doublePrecision('confidence').notNull(),
    supportingArguments: jsonb('supporting_arguments').$type<string[]>().default([]).notNull(),
    contradictingArguments: jsonb('contradicting_arguments').$type<string[]>().default([]).notNull(),
    evidenceReferences: jsonb('evidence_references').$type<string[]>().default([]).notNull(),
    unsupportedClaimsCount: integer('unsupported_claims_count').notNull().default(0),
    risks: jsonb('risks').$type<string[]>().default([]).notNull(),
    missingInformation: jsonb('missing_information').$type<string[]>().default([]).notNull(),
    invalidationConditions: jsonb('invalidation_conditions').$type<string[]>().default([]).notNull(),
    suggestedEvaluationMethod: text('suggested_evaluation_method'),
    rawOutput: jsonb('raw_output').$type<Record<string, unknown>>().notNull(),
    toolCalls: jsonb('tool_calls').$type<Record<string, unknown>[]>().default([]).notNull(),
    tokensUsed: integer('tokens_used').notNull().default(0),
    latencyMs: integer('latency_ms').notNull().default(0),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('submissions_run_idx').on(t.runId),
    index('submissions_analyst_idx').on(t.analystId),
  ]
);

export const analystArguments = pgTable(
  'analyst_arguments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => analystSubmissions.id, { onDelete: 'cascade' }),
    argumentType: varchar('argument_type', { length: 32 }).notNull(), // observed_fact | derived_calculation | hypothesis | rebuttal
    stance: varchar('stance', { length: 32 }).notNull().default('supporting'),
    statement: text('statement').notNull(),
    evidenceIds: jsonb('evidence_ids').$type<string[]>().default([]).notNull(),
    verifiedAgainstEvidence: boolean('verified_against_evidence').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('arguments_submission_idx').on(t.submissionId)]
);

export const judgeVerdicts = pgTable(
  'judge_verdicts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .unique()
      .references(() => researchRuns.id, { onDelete: 'cascade' }),
    provider: varchar('provider', { length: 64 }).notNull(),
    modelId: varchar('model_id', { length: 128 }).notNull(),
    judgeVersion: varchar('judge_version', { length: 32 }).notNull().default('1.0.0'),
    verdict: varchar('verdict', { length: 64 }).notNull(),
    confidence: doublePrecision('confidence').notNull(),
    confidenceExplanation: text('confidence_explanation').notNull(),
    executiveSummary: text('executive_summary').notNull(),
    keyEvidenceIds: jsonb('key_evidence_ids').$type<string[]>().default([]).notNull(),
    strongestOpposingArgument: text('strongest_opposing_argument').notNull(),
    disagreements: jsonb('disagreements').$type<Record<string, unknown>[]>().default([]).notNull(),
    primaryRisks: jsonb('primary_risks').$type<string[]>().default([]).notNull(),
    invalidationConditions: jsonb('invalidation_conditions').$type<string[]>().default([]).notNull(),
    evaluationCriteria: jsonb('evaluation_criteria').$type<Record<string, unknown>>().default({}).notNull(),
    analystContributionSummary: jsonb('analyst_contribution_summary').$type<Record<string, unknown>[]>().default([]).notNull(),
    judgeExplanation: text('judge_explanation').notNull(),
    rawOutput: jsonb('raw_output').$type<Record<string, unknown>>().notNull(),
    tokensUsed: integer('tokens_used').notNull().default(0),
    latencyMs: integer('latency_ms').notNull().default(0),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('verdicts_run_idx').on(t.runId)]
);
