import {
  pgTable,
  uuid,
  varchar,
  text,
  bigint,
  boolean,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { users, organizations } from './identity';
import { dossiers } from './publications';

export const subscriptionPlans = pgTable(
  'subscription_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    creatorUserId: uuid('creator_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description'),
    priceLamports: bigint('price_lamports', { mode: 'bigint' }).notNull(),
    currency: varchar('currency', { length: 16 }).notNull().default('SOL'),
    intervalDays: varchar('interval_days', { length: 16 }).notNull().default('30'),
    perks: jsonb('perks').$type<string[]>().default([]).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('sub_plans_creator_idx').on(t.creatorUserId)]
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => subscriptionPlans.id),
    subscriberUserId: uuid('subscriber_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: varchar('status', { length: 32 }).notNull().default('active'),
    currentPeriodStart: timestamp('current_period_start', { withTimezone: true }).defaultNow().notNull(),
    currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }).notNull(),
    onchainPda: varchar('onchain_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('subs_subscriber_idx').on(t.subscriberUserId)]
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    payerUserId: uuid('payer_user_id')
      .notNull()
      .references(() => users.id),
    payeeUserId: uuid('payee_user_id').references(() => users.id),
    purpose: varchar('purpose', { length: 64 }).notNull(), // subscription | premium_dossier | bounty | api_plan
    referenceId: uuid('reference_id'),
    amountLamports: bigint('amount_lamports', { mode: 'bigint' }).notNull(),
    currency: varchar('currency', { length: 16 }).notNull().default('SOL'),
    network: varchar('network', { length: 32 }).notNull().default('devnet'),
    txSignature: varchar('tx_signature', { length: 128 }),
    status: varchar('status', { length: 32 }).notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('payments_payer_idx').on(t.payerUserId)]
);

export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id),
    invoiceNumber: varchar('invoice_number', { length: 64 }).notNull().unique(),
    lineItems: jsonb('line_items').$type<Record<string, unknown>[]>().default([]).notNull(),
    issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('invoices_payment_idx').on(t.paymentId)]
);

export const bounties = pgTable(
  'bounties',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    creatorUserId: uuid('creator_user_id')
      .notNull()
      .references(() => users.id),
    organizationId: uuid('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description').notNull(),
    researchCategory: varchar('research_category', { length: 64 }).notNull(),
    asset: jsonb('asset').$type<Record<string, unknown>>(),
    deliverables: jsonb('deliverables').$type<string[]>().default([]).notNull(),
    acceptanceCriteria: text('acceptance_criteria').notNull(),
    rewardLamports: bigint('reward_lamports', { mode: 'bigint' }).notNull(),
    rewardCurrency: varchar('reward_currency', { length: 16 }).notNull().default('SOL'),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('open'), // open | funded | submitted | released | refunded | disputed
    onchainPda: varchar('onchain_pda', { length: 64 }),
    vaultPda: varchar('vault_pda', { length: 64 }),
    txSignature: varchar('tx_signature', { length: 128 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('bounties_status_idx').on(t.status)]
);

export const bountyContributions = pgTable(
  'bounty_contributions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bountyId: uuid('bounty_id')
      .notNull()
      .references(() => bounties.id, { onDelete: 'cascade' }),
    contributorUserId: uuid('contributor_user_id')
      .notNull()
      .references(() => users.id),
    dossierId: uuid('dossier_id').references(() => dossiers.id, { onDelete: 'set null' }),
    summary: text('summary').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('submitted'), // submitted | accepted | rejected
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('bounty_contrib_bounty_idx').on(t.bountyId)]
);

export const bountyPayouts = pgTable(
  'bounty_payouts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bountyId: uuid('bounty_id')
      .notNull()
      .references(() => bounties.id, { onDelete: 'cascade' }),
    recipientUserId: uuid('recipient_user_id')
      .notNull()
      .references(() => users.id),
    recipientWallet: varchar('recipient_wallet', { length: 64 }).notNull(),
    amountLamports: bigint('amount_lamports', { mode: 'bigint' }).notNull(),
    txSignature: varchar('tx_signature', { length: 128 }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('bounty_payouts_bounty_idx').on(t.bountyId)]
);

export const rewardDistributions = pgTable(
  'reward_distributions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    reason: varchar('reason', { length: 120 }).notNull(),
    amountLamports: bigint('amount_lamports', { mode: 'bigint' }).notNull(),
    txSignature: varchar('tx_signature', { length: 128 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('rewards_user_idx').on(t.userId)]
);

export const economicDisputes = pgTable(
  'economic_disputes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bountyId: uuid('bounty_id').references(() => bounties.id),
    paymentId: uuid('payment_id').references(() => payments.id),
    openerUserId: uuid('opener_user_id')
      .notNull()
      .references(() => users.id),
    reason: text('reason').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('open'),
    resolution: text('resolution'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => [index('econ_disputes_status_idx').on(t.status)]
);
