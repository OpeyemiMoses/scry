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
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { users, organizations } from './identity';

export const analysts = pgTable(
  'analysts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'set null' }),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    slug: varchar('slug', { length: 64 }).notNull().unique(),
    name: varchar('name', { length: 120 }).notNull(),
    kind: varchar('kind', { length: 16 }).notNull().default('ai'), // 'ai' | 'human'
    role: varchar('role', { length: 64 }).notNull(),
    description: text('description').notNull(),
    isSystemDefault: boolean('is_system_default').notNull().default(false),
    isPublic: boolean('is_public').notNull().default(true),
    status: varchar('status', { length: 32 }).notNull().default('active'),
    currentVersionNumber: integer('current_version_number').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('analysts_role_idx').on(t.role),
    index('analysts_kind_idx').on(t.kind),
    index('analysts_owner_idx').on(t.ownerUserId),
  ]
);

export const analystVersions = pgTable(
  'analyst_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    versionTag: varchar('version_tag', { length: 32 }).notNull(),
    provider: varchar('provider', { length: 64 }).notNull().default('groq'),
    modelId: varchar('model_id', { length: 128 }).notNull().default('openai/gpt-oss-120b'),
    systemPrompt: text('system_prompt').notNull(),
    promptHash: varchar('prompt_hash', { length: 64 }).notNull(),
    parameters: jsonb('parameters').$type<Record<string, unknown>>().default({}).notNull(),
    outputSchemaVersion: varchar('output_schema_version', { length: 32 }).notNull().default('1.0.0'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('analyst_versions_analyst_ver_uidx').on(t.analystId, t.versionNumber)]
);

export const analystSpecializations = pgTable(
  'analyst_specializations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    specialization: varchar('specialization', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('analyst_spec_uidx').on(t.analystId, t.specialization)]
);

export const analystModels = pgTable('analyst_models', {
  id: uuid('id').defaultRandom().primaryKey(),
  provider: varchar('provider', { length: 64 }).notNull(),
  modelId: varchar('model_id', { length: 128 }).notNull(),
  displayName: varchar('display_name', { length: 128 }).notNull(),
  contextWindow: integer('context_window').notNull().default(131072),
  supportsStructuredOutput: boolean('supports_structured_output').notNull().default(true),
  supportsTools: boolean('supports_tools').notNull().default(true),
  inputCostPerMillionUsd: doublePrecision('input_cost_per_million_usd').default(0),
  outputCostPerMillionUsd: doublePrecision('output_cost_per_million_usd').default(0),
  isEnabled: boolean('is_enabled').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const analystToolPermissions = pgTable(
  'analyst_tool_permissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    toolName: varchar('tool_name', { length: 64 }).notNull(),
    allowed: boolean('allowed').notNull().default(true),
    config: jsonb('config').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('analyst_tool_perm_uidx').on(t.analystId, t.toolName)]
);

export const analystPerformance = pgTable(
  'analyst_performance',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    category: varchar('category', { length: 64 }).notNull().default('overall'),
    period: varchar('period', { length: 32 }).notNull().default('lifetime'),
    totalSubmissions: integer('total_submissions').notNull().default(0),
    resolvedCount: integer('resolved_count').notNull().default(0),
    unresolvedCount: integer('unresolved_count').notNull().default(0),
    accuracy: doublePrecision('accuracy'),
    brierScore: doublePrecision('brier_score'),
    calibrationError: doublePrecision('calibration_error'),
    avgConfidence: doublePrecision('avg_confidence'),
    unsupportedClaimRate: doublePrecision('unsupported_claim_rate'),
    scoreVersion: varchar('score_version', { length: 32 }).notNull().default('1.0.0'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('analyst_perf_uidx').on(t.analystId, t.category, t.period)]
);

export const analystCredentials = pgTable(
  'analyst_credentials',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    credentialType: varchar('credential_type', { length: 64 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    onchainAddress: varchar('onchain_address', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('analyst_cred_idx').on(t.analystId)]
);

export const analystFollowers = pgTable(
  'analyst_followers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    analystId: uuid('analyst_id')
      .notNull()
      .references(() => analysts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('analyst_followers_uidx').on(t.analystId, t.userId)]
);
