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

export const chainNetworks = pgTable('chain_networks', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 32 }).notNull().unique(), // devnet | mainnet-beta
  rpcUrl: text('rpc_url').notNull(),
  explorerBaseUrl: text('explorer_base_url').notNull(),
  programId: varchar('program_id', { length: 64 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const chainRecords = pgTable(
  'chain_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    programId: varchar('program_id', { length: 64 }).notNull(),
    recordType: varchar('record_type', { length: 32 }).notNull(), // researcher | dossier | forecast | evidence | outcome | dispute | bounty | credential
    offchainId: uuid('offchain_id').notNull(),
    pdaAddress: varchar('pda_address', { length: 64 }).notNull(),
    authorWallet: varchar('author_wallet', { length: 64 }).notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    evidenceRootHash: varchar('evidence_root_hash', { length: 64 }),
    schemaVersion: integer('schema_version').notNull().default(1),
    txSignature: varchar('tx_signature', { length: 128 }).notNull(),
    slot: integer('slot'),
    status: varchar('status', { length: 32 }).notNull().default('confirmed'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('chain_records_pda_net_uidx').on(t.pdaAddress, t.network),
    index('chain_records_offchain_idx').on(t.recordType, t.offchainId),
  ]
);

export const transactionRecords = pgTable(
  'transaction_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    signature: varchar('signature', { length: 128 }).notNull().unique(),
    instructionName: varchar('instruction_name', { length: 64 }).notNull(),
    signerWallet: varchar('signer_wallet', { length: 64 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('submitted'), // submitted | confirmed | finalized | failed
    slot: integer('slot'),
    feeLamports: integer('fee_lamports'),
    errorMessage: text('error_message'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (t) => [index('tx_records_signer_idx').on(t.signerWallet)]
);

export const programAccounts = pgTable(
  'program_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    programId: varchar('program_id', { length: 64 }).notNull(),
    pdaAddress: varchar('pda_address', { length: 64 }).notNull(),
    accountType: varchar('account_type', { length: 64 }).notNull(),
    seeds: jsonb('seeds').$type<string[]>().default([]).notNull(),
    decodedData: jsonb('decoded_data').$type<Record<string, unknown>>().default({}).notNull(),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex('prog_accounts_pda_uidx').on(t.network, t.pdaAddress)]
);

export const chainEvents = pgTable(
  'chain_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    txSignature: varchar('tx_signature', { length: 128 }).notNull(),
    eventName: varchar('event_name', { length: 64 }).notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    slot: integer('slot'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('chain_events_tx_idx').on(t.txSignature)]
);

export const commitmentRecords = pgTable(
  'commitment_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityType: varchar('entity_type', { length: 32 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    pdaAddress: varchar('pda_address', { length: 64 }).notNull(),
    txSignature: varchar('tx_signature', { length: 128 }).notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    evidenceRootHash: varchar('evidence_root_hash', { length: 64 }),
    verifiedOnchain: boolean('verified_onchain').notNull().default(false),
    lastVerifiedAt: timestamp('last_verified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('commit_records_entity_idx').on(t.entityType, t.entityId)]
);
