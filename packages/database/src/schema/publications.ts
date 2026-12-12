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
import { researchInquiries, researchRuns, judgeVerdicts } from './research';
import { evidenceSnapshots, evidenceRecords } from './evidence';

export const dossiers = pgTable(
  'dossiers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    inquiryId: uuid('inquiry_id').references(() => researchInquiries.id, { onDelete: 'set null' }),
    runId: uuid('run_id').references(() => researchRuns.id, { onDelete: 'set null' }),
    verdictId: uuid('verdict_id').references(() => judgeVerdicts.id, { onDelete: 'set null' }),
    evidenceSnapshotId: uuid('evidence_snapshot_id').references(() => evidenceSnapshots.id, { onDelete: 'set null' }),
    slug: varchar('slug', { length: 180 }).notNull().unique(),
    title: varchar('title', { length: 240 }).notNull(),
    category: varchar('category', { length: 64 }).notNull(),
    executiveSummary: text('executive_summary').notNull(),
    primaryQuestion: text('primary_question').notNull(),
    assets: jsonb('assets').$type<Record<string, unknown>[]>().default([]).notNull(),
    methodology: text('methodology').notNull(),
    marketContext: jsonb('market_context').$type<Record<string, unknown>>().default({}).notNull(),
    verdict: varchar('verdict', { length: 64 }).notNull(),
    confidence: doublePrecision('confidence').notNull(),
    risks: jsonb('risks').$type<string[]>().default([]).notNull(),
    invalidationConditions: jsonb('invalidation_conditions').$type<string[]>().default([]).notNull(),
    publicationState: varchar('publication_state', { length: 32 }).notNull().default('draft'),
    visibility: varchar('visibility', { length: 32 }).notNull().default('public'),
    isSponsored: boolean('is_sponsored').notNull().default(false),
    sponsorDisclosure: text('sponsor_disclosure'),
    isHistoricalReplay: boolean('is_historical_replay').notNull().default(false),
    currentVersion: integer('current_version').notNull().default(1),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('dossiers_author_idx').on(t.authorUserId),
    index('dossiers_state_idx').on(t.publicationState),
    index('dossiers_category_idx').on(t.category),
    index('dossiers_visibility_idx').on(t.visibility),
  ]
);

export const dossierVersions = pgTable(
  'dossier_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    previousVersionId: uuid('previous_version_id'),
    canonicalPayload: text('canonical_payload').notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    evidenceRootHash: varchar('evidence_root_hash', { length: 64 }).notNull(),
    changeSummary: text('change_summary'),
    schemaVersion: varchar('schema_version', { length: 32 }).notNull().default('1.0.0'),
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('dossier_versions_uidx').on(t.dossierId, t.versionNumber)]
);

export const dossierEvidence = pgTable(
  'dossier_evidence',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    evidenceRecordId: uuid('evidence_record_id')
      .notNull()
      .references(() => evidenceRecords.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('dossier_evidence_uidx').on(t.dossierId, t.evidenceRecordId)]
);

export const dossierComments = pgTable(
  'dossier_comments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    parentCommentId: uuid('parent_comment_id'),
    body: text('body').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('visible'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('dossier_comments_dossier_idx').on(t.dossierId)]
);

export const dossierRevisions = pgTable(
  'dossier_revisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    fromVersion: integer('from_version').notNull(),
    toVersion: integer('to_version').notNull(),
    reason: text('reason').notNull(),
    diffSummary: jsonb('diff_summary').$type<Record<string, unknown>>().default({}).notNull(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('dossier_revisions_dossier_idx').on(t.dossierId)]
);

export const dossierPublications = pgTable(
  'dossier_publications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    dossierVersionId: uuid('dossier_version_id')
      .notNull()
      .references(() => dossierVersions.id, { onDelete: 'cascade' }),
    publishedByUserId: uuid('published_by_user_id')
      .notNull()
      .references(() => users.id),
    visibility: varchar('visibility', { length: 32 }).notNull().default('public'),
    publishedAt: timestamp('published_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('dossier_pub_dossier_idx').on(t.dossierId)]
);

export const dossierCommitments = pgTable(
  'dossier_commitments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dossierId: uuid('dossier_id')
      .notNull()
      .references(() => dossiers.id, { onDelete: 'cascade' }),
    dossierVersionId: uuid('dossier_version_id')
      .notNull()
      .references(() => dossierVersions.id, { onDelete: 'cascade' }),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    programId: varchar('program_id', { length: 64 }).notNull(),
    pdaAddress: varchar('pda_address', { length: 64 }).notNull(),
    authorWallet: varchar('author_wallet', { length: 64 }).notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    evidenceRootHash: varchar('evidence_root_hash', { length: 64 }).notNull(),
    txSignature: varchar('tx_signature', { length: 128 }).notNull().unique(),
    slot: integer('slot'),
    status: varchar('status', { length: 32 }).notNull().default('confirmed'),
    committedAt: timestamp('committed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('dossier_commit_dossier_idx').on(t.dossierId),
    index('dossier_commit_pda_idx').on(t.pdaAddress),
  ]
);
