import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { researchInquiries, researchRuns } from './research';

export const evidenceSources = pgTable('evidence_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 64 }).notNull().unique(),
  baseUrl: text('base_url').notNull(),
  attributionText: text('attribution_text').notNull(),
  attributionUrl: text('attribution_url').notNull(),
  status: varchar('status', { length: 32 }).notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const evidenceSnapshots = pgTable(
  'evidence_snapshots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inquiryId: uuid('inquiry_id').references(() => researchInquiries.id, { onDelete: 'set null' }),
    runId: uuid('run_id').references(() => researchRuns.id, { onDelete: 'set null' }),
    schemaVersion: varchar('schema_version', { length: 32 }).notNull().default('1.0.0'),
    hashAlgorithm: varchar('hash_algorithm', { length: 32 }).notNull().default('sha256'),
    merkleRoot: varchar('merkle_root', { length: 64 }).notNull(),
    snapshotHash: varchar('snapshot_hash', { length: 64 }).notNull(),
    recordCount: integer('record_count').notNull().default(0),
    storageBucket: varchar('storage_bucket', { length: 128 }),
    storageKey: text('storage_key'),
    isHistoricalReplay: boolean('is_historical_replay').notNull().default(false),
    capturedAt: timestamp('captured_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('snapshots_inquiry_idx').on(t.inquiryId),
    index('snapshots_merkle_idx').on(t.merkleRoot),
  ]
);

export const evidenceRecords = pgTable(
  'evidence_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    snapshotId: uuid('snapshot_id')
      .notNull()
      .references(() => evidenceSnapshots.id, { onDelete: 'cascade' }),
    evidenceCode: varchar('evidence_code', { length: 64 }).notNull(), // e.g., EV-01
    source: varchar('source', { length: 64 }).notNull().default('coingecko'),
    sourceEndpoint: text('source_endpoint').notNull(),
    assetIdentifier: varchar('asset_identifier', { length: 200 }).notNull(),
    network: varchar('network', { length: 64 }).notNull().default('solana'),
    granularity: varchar('granularity', { length: 32 }),
    requestTimestamp: timestamp('request_timestamp', { withTimezone: true }).notNull(),
    sourceTimestamp: timestamp('source_timestamp', { withTimezone: true }),
    retrievalTimestamp: timestamp('retrieval_timestamp', { withTimezone: true }).notNull(),
    rawPayload: jsonb('raw_payload').$type<unknown>().notNull(),
    normalizedPayload: jsonb('normalized_payload').$type<Record<string, unknown>>().notNull(),
    canonicalJson: text('canonical_json').notNull(),
    dataSchemaVersion: varchar('data_schema_version', { length: 32 }).notNull().default('1.0.0'),
    hashAlgorithm: varchar('hash_algorithm', { length: 32 }).notNull().default('sha256'),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    provenanceMetadata: jsonb('provenance_metadata').$type<Record<string, unknown>>().default({}).notNull(),
    storageKey: text('storage_key'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('evidence_records_snapshot_idx').on(t.snapshotId),
    uniqueIndex('evidence_records_snap_code_uidx').on(t.snapshotId, t.evidenceCode),
  ]
);

export const evidenceHashes = pgTable(
  'evidence_hashes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    evidenceRecordId: uuid('evidence_record_id')
      .notNull()
      .unique()
      .references(() => evidenceRecords.id, { onDelete: 'cascade' }),
    algorithm: varchar('algorithm', { length: 32 }).notNull().default('sha256'),
    leafHash: varchar('leaf_hash', { length: 64 }).notNull(),
    leafIndex: integer('leaf_index').notNull(),
    merkleProof: jsonb('merkle_proof').$type<Array<{ hash: string; position: 'left' | 'right' }>>().default([]).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('evidence_hashes_leaf_idx').on(t.leafHash)]
);

export const evidenceMerkleRoots = pgTable(
  'evidence_merkle_roots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    snapshotId: uuid('snapshot_id')
      .notNull()
      .unique()
      .references(() => evidenceSnapshots.id, { onDelete: 'cascade' }),
    merkleRoot: varchar('merkle_root', { length: 64 }).notNull(),
    leafCount: integer('leaf_count').notNull(),
    treeDepth: integer('tree_depth').notNull(),
    onchainAddress: varchar('onchain_address', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    committedAt: timestamp('committed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('evidence_merkle_root_idx').on(t.merkleRoot)]
);

export const evidenceClaims = pgTable(
  'evidence_claims',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    snapshotId: uuid('snapshot_id')
      .notNull()
      .references(() => evidenceSnapshots.id, { onDelete: 'cascade' }),
    claimText: text('claim_text').notNull(),
    claimType: varchar('claim_type', { length: 32 }).notNull(),
    metricName: varchar('metric_name', { length: 128 }),
    metricValue: text('metric_value'),
    supported: boolean('supported').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('evidence_claims_snap_idx').on(t.snapshotId)]
);

export const evidenceReferences = pgTable(
  'evidence_references',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    claimId: uuid('claim_id')
      .notNull()
      .references(() => evidenceClaims.id, { onDelete: 'cascade' }),
    evidenceRecordId: uuid('evidence_record_id')
      .notNull()
      .references(() => evidenceRecords.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('evidence_ref_claim_rec_uidx').on(t.claimId, t.evidenceRecordId)]
);
