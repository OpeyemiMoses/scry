# Scry Relational Data Model (PostgreSQL - 90 Tables, 13 Domains)

Defined via Drizzle ORM in `packages/database/src/schema/` with SQL migration in `packages/database/drizzle/0000_colorful_dark_beast.sql`:

1. **Identity & Organizations (`identity.ts`):** `users`, `user_profiles`, `wallets`, `wallet_verifications`, `sessions`, `organizations`, `organization_members`, `roles`, `permissions`
2. **Analysts (`analysts.ts`):** `analysts`, `analyst_versions`, `analyst_specializations`, `analyst_models`, `analyst_tool_permissions`, `analyst_performance`, `analyst_credentials`, `analyst_followers`
3. **Research (`research.ts`):** `research_templates`, `research_inquiries`, `research_runs`, `research_run_events`, `research_participants`, `analyst_submissions`, `analyst_arguments`, `judge_verdicts`
4. **Evidence (`evidence.ts`):** `evidence_sources`, `evidence_snapshots`, `evidence_records`, `evidence_hashes`, `evidence_merkle_roots`, `evidence_claims`, `evidence_references`
5. **Publications (`publications.ts`):** `dossiers`, `dossier_versions`, `dossier_evidence`, `dossier_comments`, `dossier_revisions`, `dossier_publications`, `dossier_commitments`
6. **Forecasts (`forecasts.ts`):** `forecast_evaluators`, `forecasts`, `forecast_versions`, `forecast_conditions`, `forecast_evaluations`, `forecast_outcomes`, `forecast_disputes`
7. **Reputation (`reputation.ts`):** `reputation_scores`, `performance_metrics`, `performance_snapshots`, `score_calculations`, `credentials`, `rankings`
8. **Discovery & Social (`social.ts`):** `follows`, `bookmarks`, `reactions`, `discussion_threads`, `comments`, `reports`, `collections`, `watchlists`
9. **Notifications (`notifications.ts`):** `notifications`, `notification_preferences`, `notification_deliveries`, `alerts`, `alert_conditions`
10. **Economy (`economy.ts`):** `subscription_plans`, `subscriptions`, `payments`, `invoices`, `bounties`, `bounty_contributions`, `bounty_payouts`, `reward_distributions`, `economic_disputes`
11. **Developer Platform (`developer.ts`):** `api_keys`, `api_usage`, `webhooks`, `webhook_deliveries`, `sdk_clients`
12. **Blockchain (`blockchain.ts`):** `chain_networks`, `chain_records`, `transaction_records`, `program_accounts`, `chain_events`, `commitment_records`
13. **Administration (`admin.ts`):** `audit_logs`, `moderation_cases`, `system_settings`, `provider_health`, `job_records`
