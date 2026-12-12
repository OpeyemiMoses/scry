CREATE TABLE "organization_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" varchar(32) DEFAULT 'member' NOT NULL,
	"can_publish_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(64) NOT NULL,
	"description" text,
	"website_url" text,
	"owner_user_id" uuid NOT NULL,
	"plan_tier" varchar(32) DEFAULT 'free' NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organizations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" uuid NOT NULL,
	"resource" varchar(64) NOT NULL,
	"action" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"ip_address" varchar(64),
	"user_agent" text,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"handle" varchar(64) NOT NULL,
	"display_name" varchar(120) NOT NULL,
	"bio" text,
	"avatar_url" text,
	"specializations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"verification_status" varchar(32) DEFAULT 'unverified' NOT NULL,
	"website_url" text,
	"social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "user_profiles_handle_unique" UNIQUE("handle")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255),
	"password_hash" text,
	"role" varchar(32) DEFAULT 'user' NOT NULL,
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "wallet_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wallet_address" varchar(64) NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"nonce" varchar(128) NOT NULL,
	"message" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_verifications_nonce_unique" UNIQUE("nonce")
);
--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"address" varchar(64) NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"researcher_pda" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"credential_type" varchar(64) NOT NULL,
	"title" varchar(160) NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"onchain_address" varchar(64),
	"tx_signature" varchar(128),
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_followers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" varchar(64) NOT NULL,
	"model_id" varchar(128) NOT NULL,
	"display_name" varchar(128) NOT NULL,
	"context_window" integer DEFAULT 131072 NOT NULL,
	"supports_structured_output" boolean DEFAULT true NOT NULL,
	"supports_tools" boolean DEFAULT true NOT NULL,
	"input_cost_per_million_usd" double precision DEFAULT 0,
	"output_cost_per_million_usd" double precision DEFAULT 0,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_performance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"category" varchar(64) DEFAULT 'overall' NOT NULL,
	"period" varchar(32) DEFAULT 'lifetime' NOT NULL,
	"total_submissions" integer DEFAULT 0 NOT NULL,
	"resolved_count" integer DEFAULT 0 NOT NULL,
	"unresolved_count" integer DEFAULT 0 NOT NULL,
	"accuracy" double precision,
	"brier_score" double precision,
	"calibration_error" double precision,
	"avg_confidence" double precision,
	"unsupported_claim_rate" double precision,
	"score_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_specializations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"specialization" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_tool_permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"tool_name" varchar(64) NOT NULL,
	"allowed" boolean DEFAULT true NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"analyst_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"version_tag" varchar(32) NOT NULL,
	"provider" varchar(64) DEFAULT 'groq' NOT NULL,
	"model_id" varchar(128) DEFAULT 'openai/gpt-oss-120b' NOT NULL,
	"system_prompt" text NOT NULL,
	"prompt_hash" varchar(64) NOT NULL,
	"parameters" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"output_schema_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid,
	"organization_id" uuid,
	"slug" varchar(64) NOT NULL,
	"name" varchar(120) NOT NULL,
	"kind" varchar(16) DEFAULT 'ai' NOT NULL,
	"role" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"is_system_default" boolean DEFAULT false NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"current_version_number" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analysts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "analyst_arguments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"argument_type" varchar(32) NOT NULL,
	"stance" varchar(32) DEFAULT 'supporting' NOT NULL,
	"statement" text NOT NULL,
	"evidence_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"verified_against_evidence" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analyst_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"analyst_id" uuid,
	"analyst_version_id" uuid,
	"author_user_id" uuid,
	"role" varchar(64) NOT NULL,
	"kind" varchar(16) DEFAULT 'ai' NOT NULL,
	"provider" varchar(64),
	"model_id" varchar(128),
	"prompt_template_version" varchar(64),
	"conclusion" text NOT NULL,
	"recommended_verdict" varchar(64) NOT NULL,
	"confidence" double precision NOT NULL,
	"supporting_arguments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"contradicting_arguments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evidence_references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"unsupported_claims_count" integer DEFAULT 0 NOT NULL,
	"risks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"missing_information" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"invalidation_conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"suggested_evaluation_method" text,
	"raw_output" jsonb NOT NULL,
	"tool_calls" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tokens_used" integer DEFAULT 0 NOT NULL,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "judge_verdicts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"provider" varchar(64) NOT NULL,
	"model_id" varchar(128) NOT NULL,
	"judge_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"verdict" varchar(64) NOT NULL,
	"confidence" double precision NOT NULL,
	"confidence_explanation" text NOT NULL,
	"executive_summary" text NOT NULL,
	"key_evidence_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"strongest_opposing_argument" text NOT NULL,
	"disagreements" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"primary_risks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"invalidation_conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evaluation_criteria" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"analyst_contribution_summary" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"judge_explanation" text NOT NULL,
	"raw_output" jsonb NOT NULL,
	"tokens_used" integer DEFAULT 0 NOT NULL,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "judge_verdicts_run_id_unique" UNIQUE("run_id")
);
--> statement-breakpoint
CREATE TABLE "research_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_user_id" uuid NOT NULL,
	"organization_id" uuid,
	"title" varchar(240) NOT NULL,
	"question" text NOT NULL,
	"category" varchar(64) NOT NULL,
	"decision_type" varchar(64) NOT NULL,
	"primary_asset" jsonb NOT NULL,
	"comparison_assets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"network" varchar(64) DEFAULT 'solana' NOT NULL,
	"horizon_hours" double precision,
	"horizon_label" varchar(64) DEFAULT '7d' NOT NULL,
	"depth" varchar(32) DEFAULT 'standard' NOT NULL,
	"required_evidence" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"selected_analyst_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"visibility" varchar(32) DEFAULT 'public' NOT NULL,
	"evaluation_method" text,
	"target_conditions" jsonb,
	"invalidation_conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"user_context" text,
	"is_historical_replay" boolean DEFAULT false NOT NULL,
	"historical_snapshot_timestamp" timestamp with time zone,
	"status" varchar(32) DEFAULT 'created' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"analyst_id" uuid,
	"user_id" uuid,
	"participant_kind" varchar(16) DEFAULT 'ai' NOT NULL,
	"role" varchar(64) NOT NULL,
	"status" varchar(32) DEFAULT 'assigned' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_run_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"stage" varchar(64) NOT NULL,
	"event_type" varchar(64) NOT NULL,
	"message" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"execution_trace_id" varchar(64) NOT NULL,
	"orchestrator_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"status" varchar(32) DEFAULT 'queued' NOT NULL,
	"current_stage" varchar(64) DEFAULT 'queued' NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"evidence_snapshot_id" uuid,
	"total_tokens_used" integer DEFAULT 0 NOT NULL,
	"estimated_cost_usd" double precision DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid,
	"organization_id" uuid,
	"name" varchar(120) NOT NULL,
	"category" varchar(64) NOT NULL,
	"decision_type" varchar(64) NOT NULL,
	"default_roles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"required_evidence" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evaluation_template" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot_id" uuid NOT NULL,
	"claim_text" text NOT NULL,
	"claim_type" varchar(32) NOT NULL,
	"metric_name" varchar(128),
	"metric_value" text,
	"supported" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_hashes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"evidence_record_id" uuid NOT NULL,
	"algorithm" varchar(32) DEFAULT 'sha256' NOT NULL,
	"leaf_hash" varchar(64) NOT NULL,
	"leaf_index" integer NOT NULL,
	"merkle_proof" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evidence_hashes_evidence_record_id_unique" UNIQUE("evidence_record_id")
);
--> statement-breakpoint
CREATE TABLE "evidence_merkle_roots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot_id" uuid NOT NULL,
	"merkle_root" varchar(64) NOT NULL,
	"leaf_count" integer NOT NULL,
	"tree_depth" integer NOT NULL,
	"onchain_address" varchar(64),
	"tx_signature" varchar(128),
	"committed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evidence_merkle_roots_snapshot_id_unique" UNIQUE("snapshot_id")
);
--> statement-breakpoint
CREATE TABLE "evidence_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"snapshot_id" uuid NOT NULL,
	"evidence_code" varchar(64) NOT NULL,
	"source" varchar(64) DEFAULT 'coingecko' NOT NULL,
	"source_endpoint" text NOT NULL,
	"asset_identifier" varchar(200) NOT NULL,
	"network" varchar(64) DEFAULT 'solana' NOT NULL,
	"granularity" varchar(32),
	"request_timestamp" timestamp with time zone NOT NULL,
	"source_timestamp" timestamp with time zone,
	"retrieval_timestamp" timestamp with time zone NOT NULL,
	"raw_payload" jsonb NOT NULL,
	"normalized_payload" jsonb NOT NULL,
	"canonical_json" text NOT NULL,
	"data_schema_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"hash_algorithm" varchar(32) DEFAULT 'sha256' NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"provenance_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"storage_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_references" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"evidence_record_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid,
	"run_id" uuid,
	"schema_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"hash_algorithm" varchar(32) DEFAULT 'sha256' NOT NULL,
	"merkle_root" varchar(64) NOT NULL,
	"snapshot_hash" varchar(64) NOT NULL,
	"record_count" integer DEFAULT 0 NOT NULL,
	"storage_bucket" varchar(128),
	"storage_key" text,
	"is_historical_replay" boolean DEFAULT false NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(64) NOT NULL,
	"base_url" text NOT NULL,
	"attribution_text" text NOT NULL,
	"attribution_url" text NOT NULL,
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evidence_sources_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "dossier_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"parent_comment_id" uuid,
	"body" text NOT NULL,
	"status" varchar(32) DEFAULT 'visible' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossier_commitments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"dossier_version_id" uuid NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"pda_address" varchar(64) NOT NULL,
	"author_wallet" varchar(64) NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"evidence_root_hash" varchar(64) NOT NULL,
	"tx_signature" varchar(128) NOT NULL,
	"slot" integer,
	"status" varchar(32) DEFAULT 'confirmed' NOT NULL,
	"committed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dossier_commitments_tx_signature_unique" UNIQUE("tx_signature")
);
--> statement-breakpoint
CREATE TABLE "dossier_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"evidence_record_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossier_publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"dossier_version_id" uuid NOT NULL,
	"published_by_user_id" uuid NOT NULL,
	"visibility" varchar(32) DEFAULT 'public' NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossier_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"from_version" integer NOT NULL,
	"to_version" integer NOT NULL,
	"reason" text NOT NULL,
	"diff_summary" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"author_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossier_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dossier_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"previous_version_id" uuid,
	"canonical_payload" text NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"evidence_root_hash" varchar(64) NOT NULL,
	"change_summary" text,
	"schema_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dossiers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_user_id" uuid NOT NULL,
	"organization_id" uuid,
	"inquiry_id" uuid,
	"run_id" uuid,
	"verdict_id" uuid,
	"evidence_snapshot_id" uuid,
	"slug" varchar(180) NOT NULL,
	"title" varchar(240) NOT NULL,
	"category" varchar(64) NOT NULL,
	"executive_summary" text NOT NULL,
	"primary_question" text NOT NULL,
	"assets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"methodology" text NOT NULL,
	"market_context" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"verdict" varchar(64) NOT NULL,
	"confidence" double precision NOT NULL,
	"risks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"invalidation_conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"publication_state" varchar(32) DEFAULT 'draft' NOT NULL,
	"visibility" varchar(32) DEFAULT 'public' NOT NULL,
	"is_sponsored" boolean DEFAULT false NOT NULL,
	"sponsor_disclosure" text,
	"is_historical_replay" boolean DEFAULT false NOT NULL,
	"current_version" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dossiers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "forecast_conditions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forecast_id" uuid NOT NULL,
	"success_criteria" jsonb NOT NULL,
	"failure_criteria" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"invalidation_criteria" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"data_source_rules" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forecast_conditions_forecast_id_unique" UNIQUE("forecast_id")
);
--> statement-breakpoint
CREATE TABLE "forecast_disputes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forecast_id" uuid,
	"dossier_id" uuid,
	"challenger_user_id" uuid NOT NULL,
	"reason_category" varchar(64) NOT NULL,
	"reason" text NOT NULL,
	"supporting_evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" varchar(32) DEFAULT 'open' NOT NULL,
	"resolution_notes" text,
	"reviewer_user_id" uuid,
	"onchain_pda" varchar(64),
	"tx_signature" varchar(128),
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "forecast_evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forecast_id" uuid NOT NULL,
	"evaluator_version" varchar(32) NOT NULL,
	"raw_inputs" jsonb NOT NULL,
	"computed_metrics" jsonb NOT NULL,
	"observed_value" double precision,
	"outcome_result" varchar(32) NOT NULL,
	"brier_score" double precision,
	"absolute_error" double precision,
	"percentage_error" double precision,
	"explanation" text NOT NULL,
	"evaluated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forecast_evaluators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"decision_type" varchar(64) NOT NULL,
	"version" varchar(32) NOT NULL,
	"description" text NOT NULL,
	"rules_schema" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forecast_outcomes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forecast_id" uuid NOT NULL,
	"evaluation_id" uuid NOT NULL,
	"result" varchar(32) NOT NULL,
	"observed_value" double precision,
	"brier_score" double precision,
	"evaluator_version" varchar(32) NOT NULL,
	"outcome_hash" varchar(64) NOT NULL,
	"evidence_reference_hash" varchar(64) NOT NULL,
	"onchain_pda" varchar(64),
	"tx_signature" varchar(128),
	"resolved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "forecast_outcomes_forecast_id_unique" UNIQUE("forecast_id")
);
--> statement-breakpoint
CREATE TABLE "forecast_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"forecast_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"canonical_payload" text NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forecasts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_user_id" uuid NOT NULL,
	"analyst_id" uuid,
	"organization_id" uuid,
	"dossier_id" uuid,
	"evidence_snapshot_id" uuid,
	"subject" text NOT NULL,
	"asset" jsonb NOT NULL,
	"comparison_asset" jsonb,
	"forecast_type" varchar(64) NOT NULL,
	"decision_type" varchar(64) NOT NULL,
	"direction" varchar(32),
	"starting_value" double precision,
	"target_value" double precision,
	"target_range_low" double precision,
	"target_range_high" double precision,
	"probability" double precision NOT NULL,
	"confidence" double precision NOT NULL,
	"horizon_seconds" integer NOT NULL,
	"resolution_at" timestamp with time zone NOT NULL,
	"evaluation_methodology" text NOT NULL,
	"evaluator_version" varchar(32) DEFAULT 'v1.0.0' NOT NULL,
	"visibility" varchar(32) DEFAULT 'public' NOT NULL,
	"status" varchar(32) DEFAULT 'draft' NOT NULL,
	"is_historical_replay" boolean DEFAULT false NOT NULL,
	"historical_origin_at" timestamp with time zone,
	"dedupe_key" varchar(128),
	"content_hash" varchar(64) NOT NULL,
	"onchain_pda" varchar(64),
	"tx_signature" varchar(128),
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credentials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"credential_type" varchar(64) NOT NULL,
	"title" varchar(160) NOT NULL,
	"criteria" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"onchain_pda" varchar(64),
	"tx_signature" varchar(128),
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "performance_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" varchar(16) NOT NULL,
	"subject_id" uuid NOT NULL,
	"category" varchar(64) NOT NULL,
	"horizon_bucket" varchar(32) DEFAULT 'all' NOT NULL,
	"period" varchar(32) DEFAULT 'lifetime' NOT NULL,
	"sample_size" integer DEFAULT 0 NOT NULL,
	"brier_score" double precision,
	"calibration_error" double precision,
	"accuracy" double precision,
	"precision_score" double precision,
	"recall_score" double precision,
	"mae" double precision,
	"mape" double precision,
	"calibration_buckets" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"score_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "performance_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" varchar(16) NOT NULL,
	"subject_id" uuid NOT NULL,
	"snapshot_date" timestamp with time zone DEFAULT now() NOT NULL,
	"metrics" jsonb NOT NULL,
	"score_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rankings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_type" varchar(32) NOT NULL,
	"category" varchar(64) DEFAULT 'overall' NOT NULL,
	"period" varchar(32) DEFAULT 'lifetime' NOT NULL,
	"subject_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"credibility_score" double precision,
	"brier_score" double precision,
	"sample_size" integer NOT NULL,
	"qualification_tier" varchar(32) NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reputation_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" varchar(16) NOT NULL,
	"user_id" uuid,
	"analyst_id" uuid,
	"score_version" varchar(32) DEFAULT '1.0.0' NOT NULL,
	"credibility_score" double precision,
	"qualification_tier" varchar(32) DEFAULT 'provisional' NOT NULL,
	"resolved_forecast_count" integer DEFAULT 0 NOT NULL,
	"unresolved_forecast_count" integer DEFAULT 0 NOT NULL,
	"brier_score" double precision,
	"calibration_error" double precision,
	"accuracy" double precision,
	"directional_accuracy" double precision,
	"mean_absolute_error" double precision,
	"mean_absolute_percentage_error" double precision,
	"benchmark_relative_return" double precision,
	"invalidation_rate" double precision,
	"avg_confidence" double precision,
	"confidence_interval_low" double precision,
	"confidence_interval_high" double precision,
	"explanation" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_calculations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" varchar(16) NOT NULL,
	"subject_id" uuid NOT NULL,
	"score_version" varchar(32) NOT NULL,
	"inputs_hash" varchar(64) NOT NULL,
	"output_score" double precision,
	"breakdown" jsonb NOT NULL,
	"calculated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" varchar(160) NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"description" text,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"parent_comment_id" uuid,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discussion_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"author_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"follower_user_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" varchar(160) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" uuid NOT NULL,
	"reaction_type" varchar(32) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_user_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" varchar(64) NOT NULL,
	"details" text,
	"status" varchar(32) DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alert_conditions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"alert_id" uuid NOT NULL,
	"condition" jsonb NOT NULL,
	"cooldown_seconds" varchar(32) DEFAULT '3600' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alert_conditions_alert_id_unique" UNIQUE("alert_id")
);
--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" varchar(200) NOT NULL,
	"alert_type" varchar(64) NOT NULL,
	"channels" jsonb DEFAULT '["in_app"]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_triggered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid NOT NULL,
	"channel" varchar(32) NOT NULL,
	"status" varchar(32) DEFAULT 'pending' NOT NULL,
	"error_message" text,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"in_app_enabled" boolean DEFAULT true NOT NULL,
	"email_enabled" boolean DEFAULT false NOT NULL,
	"push_enabled" boolean DEFAULT false NOT NULL,
	"categories" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(64) NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"dedupe_key" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bounties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_user_id" uuid NOT NULL,
	"organization_id" uuid,
	"title" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"research_category" varchar(64) NOT NULL,
	"asset" jsonb,
	"deliverables" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"acceptance_criteria" text NOT NULL,
	"reward_lamports" bigint NOT NULL,
	"reward_currency" varchar(16) DEFAULT 'SOL' NOT NULL,
	"deadline_at" timestamp with time zone NOT NULL,
	"status" varchar(32) DEFAULT 'open' NOT NULL,
	"onchain_pda" varchar(64),
	"vault_pda" varchar(64),
	"tx_signature" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bounty_contributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bounty_id" uuid NOT NULL,
	"contributor_user_id" uuid NOT NULL,
	"dossier_id" uuid,
	"summary" text NOT NULL,
	"status" varchar(32) DEFAULT 'submitted' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bounty_payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bounty_id" uuid NOT NULL,
	"recipient_user_id" uuid NOT NULL,
	"recipient_wallet" varchar(64) NOT NULL,
	"amount_lamports" bigint NOT NULL,
	"tx_signature" varchar(128) NOT NULL,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "economic_disputes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bounty_id" uuid,
	"payment_id" uuid,
	"opener_user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" varchar(32) DEFAULT 'open' NOT NULL,
	"resolution" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"invoice_number" varchar(64) NOT NULL,
	"line_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_invoice_number_unique" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payer_user_id" uuid NOT NULL,
	"payee_user_id" uuid,
	"purpose" varchar(64) NOT NULL,
	"reference_id" uuid,
	"amount_lamports" bigint NOT NULL,
	"currency" varchar(16) DEFAULT 'SOL' NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"tx_signature" varchar(128),
	"status" varchar(32) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reward_distributions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"reason" varchar(120) NOT NULL,
	"amount_lamports" bigint NOT NULL,
	"tx_signature" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_user_id" uuid NOT NULL,
	"organization_id" uuid,
	"name" varchar(120) NOT NULL,
	"description" text,
	"price_lamports" bigint NOT NULL,
	"currency" varchar(16) DEFAULT 'SOL' NOT NULL,
	"interval_days" varchar(16) DEFAULT '30' NOT NULL,
	"perks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"subscriber_user_id" uuid NOT NULL,
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"current_period_start" timestamp with time zone DEFAULT now() NOT NULL,
	"current_period_end" timestamp with time zone NOT NULL,
	"onchain_pda" varchar(64),
	"tx_signature" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_id" uuid,
	"name" varchar(120) NOT NULL,
	"key_prefix" varchar(32) NOT NULL,
	"key_hash" varchar(64) NOT NULL,
	"scopes" jsonb DEFAULT '["read"]'::jsonb NOT NULL,
	"rate_limit_per_minute" integer DEFAULT 120 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_used_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "api_keys_key_hash_unique" UNIQUE("key_hash")
);
--> statement-breakpoint
CREATE TABLE "api_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"api_key_id" uuid NOT NULL,
	"method" varchar(16) NOT NULL,
	"path" varchar(255) NOT NULL,
	"status_code" integer NOT NULL,
	"latency_ms" integer NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sdk_clients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"sdk_version" varchar(32) NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhook_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"webhook_id" uuid NOT NULL,
	"event_type" varchar(64) NOT NULL,
	"payload" jsonb NOT NULL,
	"response_status" integer,
	"response_body" text,
	"attempt_count" integer DEFAULT 1 NOT NULL,
	"status" varchar(32) DEFAULT 'pending' NOT NULL,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_id" uuid,
	"url" text NOT NULL,
	"secret_hash" varchar(128) NOT NULL,
	"signing_secret_encrypted" text NOT NULL,
	"events" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chain_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"tx_signature" varchar(128) NOT NULL,
	"event_name" varchar(64) NOT NULL,
	"payload" jsonb NOT NULL,
	"slot" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chain_networks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(32) NOT NULL,
	"rpc_url" text NOT NULL,
	"explorer_base_url" text NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chain_networks_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "chain_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"record_type" varchar(32) NOT NULL,
	"offchain_id" uuid NOT NULL,
	"pda_address" varchar(64) NOT NULL,
	"author_wallet" varchar(64) NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"evidence_root_hash" varchar(64),
	"schema_version" integer DEFAULT 1 NOT NULL,
	"tx_signature" varchar(128) NOT NULL,
	"slot" integer,
	"status" varchar(32) DEFAULT 'confirmed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commitment_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" varchar(32) NOT NULL,
	"entity_id" uuid NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"pda_address" varchar(64) NOT NULL,
	"tx_signature" varchar(128) NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"evidence_root_hash" varchar(64),
	"verified_onchain" boolean DEFAULT false NOT NULL,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"program_id" varchar(64) NOT NULL,
	"pda_address" varchar(64) NOT NULL,
	"account_type" varchar(64) NOT NULL,
	"seeds" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"decoded_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaction_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"network" varchar(32) DEFAULT 'devnet' NOT NULL,
	"signature" varchar(128) NOT NULL,
	"instruction_name" varchar(64) NOT NULL,
	"signer_wallet" varchar(64) NOT NULL,
	"status" varchar(32) DEFAULT 'submitted' NOT NULL,
	"slot" integer,
	"fee_lamports" integer,
	"error_message" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "transaction_records_signature_unique" UNIQUE("signature")
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid,
	"action" varchar(120) NOT NULL,
	"resource_type" varchar(64) NOT NULL,
	"resource_id" varchar(128),
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ip_address" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"queue_name" varchar(64) NOT NULL,
	"job_name" varchar(120) NOT NULL,
	"idempotency_key" varchar(160),
	"status" varchar(32) DEFAULT 'queued' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 3 NOT NULL,
	"timeout_ms" integer DEFAULT 180000 NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"result" jsonb,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_records_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "moderation_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"target_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" varchar(32) DEFAULT 'open' NOT NULL,
	"assigned_admin_id" uuid,
	"resolution" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_health" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" varchar(64) NOT NULL,
	"endpoint" varchar(200) NOT NULL,
	"status_code" integer,
	"latency_ms" integer NOT NULL,
	"ok" boolean NOT NULL,
	"error_message" text,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"key" varchar(120) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"description" text,
	"updated_by_user_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_credentials" ADD CONSTRAINT "analyst_credentials_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_followers" ADD CONSTRAINT "analyst_followers_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_followers" ADD CONSTRAINT "analyst_followers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_performance" ADD CONSTRAINT "analyst_performance_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_specializations" ADD CONSTRAINT "analyst_specializations_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_tool_permissions" ADD CONSTRAINT "analyst_tool_permissions_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_versions" ADD CONSTRAINT "analyst_versions_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysts" ADD CONSTRAINT "analysts_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysts" ADD CONSTRAINT "analysts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_arguments" ADD CONSTRAINT "analyst_arguments_submission_id_analyst_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."analyst_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_submissions" ADD CONSTRAINT "analyst_submissions_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_submissions" ADD CONSTRAINT "analyst_submissions_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_submissions" ADD CONSTRAINT "analyst_submissions_analyst_version_id_analyst_versions_id_fk" FOREIGN KEY ("analyst_version_id") REFERENCES "public"."analyst_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analyst_submissions" ADD CONSTRAINT "analyst_submissions_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "judge_verdicts" ADD CONSTRAINT "judge_verdicts_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_inquiries" ADD CONSTRAINT "research_inquiries_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_inquiries" ADD CONSTRAINT "research_inquiries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_participants" ADD CONSTRAINT "research_participants_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_participants" ADD CONSTRAINT "research_participants_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_participants" ADD CONSTRAINT "research_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_run_events" ADD CONSTRAINT "research_run_events_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_runs" ADD CONSTRAINT "research_runs_inquiry_id_research_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."research_inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_templates" ADD CONSTRAINT "research_templates_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_templates" ADD CONSTRAINT "research_templates_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_claims" ADD CONSTRAINT "evidence_claims_snapshot_id_evidence_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."evidence_snapshots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_hashes" ADD CONSTRAINT "evidence_hashes_evidence_record_id_evidence_records_id_fk" FOREIGN KEY ("evidence_record_id") REFERENCES "public"."evidence_records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_merkle_roots" ADD CONSTRAINT "evidence_merkle_roots_snapshot_id_evidence_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."evidence_snapshots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_records" ADD CONSTRAINT "evidence_records_snapshot_id_evidence_snapshots_id_fk" FOREIGN KEY ("snapshot_id") REFERENCES "public"."evidence_snapshots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_claim_id_evidence_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."evidence_claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_references" ADD CONSTRAINT "evidence_references_evidence_record_id_evidence_records_id_fk" FOREIGN KEY ("evidence_record_id") REFERENCES "public"."evidence_records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_snapshots" ADD CONSTRAINT "evidence_snapshots_inquiry_id_research_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."research_inquiries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_snapshots" ADD CONSTRAINT "evidence_snapshots_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_comments" ADD CONSTRAINT "dossier_comments_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_comments" ADD CONSTRAINT "dossier_comments_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_commitments" ADD CONSTRAINT "dossier_commitments_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_commitments" ADD CONSTRAINT "dossier_commitments_dossier_version_id_dossier_versions_id_fk" FOREIGN KEY ("dossier_version_id") REFERENCES "public"."dossier_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_evidence" ADD CONSTRAINT "dossier_evidence_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_evidence" ADD CONSTRAINT "dossier_evidence_evidence_record_id_evidence_records_id_fk" FOREIGN KEY ("evidence_record_id") REFERENCES "public"."evidence_records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_publications" ADD CONSTRAINT "dossier_publications_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_publications" ADD CONSTRAINT "dossier_publications_dossier_version_id_dossier_versions_id_fk" FOREIGN KEY ("dossier_version_id") REFERENCES "public"."dossier_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_publications" ADD CONSTRAINT "dossier_publications_published_by_user_id_users_id_fk" FOREIGN KEY ("published_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_revisions" ADD CONSTRAINT "dossier_revisions_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_revisions" ADD CONSTRAINT "dossier_revisions_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_versions" ADD CONSTRAINT "dossier_versions_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossier_versions" ADD CONSTRAINT "dossier_versions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_inquiry_id_research_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."research_inquiries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_run_id_research_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."research_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_verdict_id_judge_verdicts_id_fk" FOREIGN KEY ("verdict_id") REFERENCES "public"."judge_verdicts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_evidence_snapshot_id_evidence_snapshots_id_fk" FOREIGN KEY ("evidence_snapshot_id") REFERENCES "public"."evidence_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_conditions" ADD CONSTRAINT "forecast_conditions_forecast_id_forecasts_id_fk" FOREIGN KEY ("forecast_id") REFERENCES "public"."forecasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_disputes" ADD CONSTRAINT "forecast_disputes_forecast_id_forecasts_id_fk" FOREIGN KEY ("forecast_id") REFERENCES "public"."forecasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_disputes" ADD CONSTRAINT "forecast_disputes_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_disputes" ADD CONSTRAINT "forecast_disputes_challenger_user_id_users_id_fk" FOREIGN KEY ("challenger_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_disputes" ADD CONSTRAINT "forecast_disputes_reviewer_user_id_users_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_evaluations" ADD CONSTRAINT "forecast_evaluations_forecast_id_forecasts_id_fk" FOREIGN KEY ("forecast_id") REFERENCES "public"."forecasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_outcomes" ADD CONSTRAINT "forecast_outcomes_forecast_id_forecasts_id_fk" FOREIGN KEY ("forecast_id") REFERENCES "public"."forecasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_outcomes" ADD CONSTRAINT "forecast_outcomes_evaluation_id_forecast_evaluations_id_fk" FOREIGN KEY ("evaluation_id") REFERENCES "public"."forecast_evaluations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecast_versions" ADD CONSTRAINT "forecast_versions_forecast_id_forecasts_id_fk" FOREIGN KEY ("forecast_id") REFERENCES "public"."forecasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_evidence_snapshot_id_evidence_snapshots_id_fk" FOREIGN KEY ("evidence_snapshot_id") REFERENCES "public"."evidence_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credentials" ADD CONSTRAINT "credentials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reputation_scores" ADD CONSTRAINT "reputation_scores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reputation_scores" ADD CONSTRAINT "reputation_scores_analyst_id_analysts_id_fk" FOREIGN KEY ("analyst_id") REFERENCES "public"."analysts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_thread_id_discussion_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."discussion_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussion_threads" ADD CONSTRAINT "discussion_threads_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_user_id_users_id_fk" FOREIGN KEY ("follower_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlists" ADD CONSTRAINT "watchlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_conditions" ADD CONSTRAINT "alert_conditions_alert_id_alerts_id_fk" FOREIGN KEY ("alert_id") REFERENCES "public"."alerts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_creator_user_id_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounty_contributions" ADD CONSTRAINT "bounty_contributions_bounty_id_bounties_id_fk" FOREIGN KEY ("bounty_id") REFERENCES "public"."bounties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounty_contributions" ADD CONSTRAINT "bounty_contributions_contributor_user_id_users_id_fk" FOREIGN KEY ("contributor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounty_contributions" ADD CONSTRAINT "bounty_contributions_dossier_id_dossiers_id_fk" FOREIGN KEY ("dossier_id") REFERENCES "public"."dossiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounty_payouts" ADD CONSTRAINT "bounty_payouts_bounty_id_bounties_id_fk" FOREIGN KEY ("bounty_id") REFERENCES "public"."bounties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bounty_payouts" ADD CONSTRAINT "bounty_payouts_recipient_user_id_users_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "economic_disputes" ADD CONSTRAINT "economic_disputes_bounty_id_bounties_id_fk" FOREIGN KEY ("bounty_id") REFERENCES "public"."bounties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "economic_disputes" ADD CONSTRAINT "economic_disputes_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "economic_disputes" ADD CONSTRAINT "economic_disputes_opener_user_id_users_id_fk" FOREIGN KEY ("opener_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payer_user_id_users_id_fk" FOREIGN KEY ("payer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payee_user_id_users_id_fk" FOREIGN KEY ("payee_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_distributions" ADD CONSTRAINT "reward_distributions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_creator_user_id_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_subscription_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."subscription_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_subscriber_user_id_users_id_fk" FOREIGN KEY ("subscriber_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_usage" ADD CONSTRAINT "api_usage_api_key_id_api_keys_id_fk" FOREIGN KEY ("api_key_id") REFERENCES "public"."api_keys"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sdk_clients" ADD CONSTRAINT "sdk_clients_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "webhook_deliveries" ADD CONSTRAINT "webhook_deliveries_webhook_id_webhooks_id_fk" FOREIGN KEY ("webhook_id") REFERENCES "public"."webhooks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "webhooks" ADD CONSTRAINT "webhooks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "webhooks" ADD CONSTRAINT "webhooks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_cases" ADD CONSTRAINT "moderation_cases_assigned_admin_id_users_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "org_members_org_user_uidx" ON "organization_members" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "organizations_owner_idx" ON "organizations" USING btree ("owner_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "permissions_role_res_act_uidx" ON "permissions" USING btree ("role_id","resource","action");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_profiles_handle_idx" ON "user_profiles" USING btree ("handle");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE INDEX "wallet_verifications_addr_idx" ON "wallet_verifications" USING btree ("wallet_address");--> statement-breakpoint
CREATE UNIQUE INDEX "wallets_address_network_uidx" ON "wallets" USING btree ("address","network");--> statement-breakpoint
CREATE INDEX "wallets_user_idx" ON "wallets" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "analyst_cred_idx" ON "analyst_credentials" USING btree ("analyst_id");--> statement-breakpoint
CREATE UNIQUE INDEX "analyst_followers_uidx" ON "analyst_followers" USING btree ("analyst_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "analyst_perf_uidx" ON "analyst_performance" USING btree ("analyst_id","category","period");--> statement-breakpoint
CREATE UNIQUE INDEX "analyst_spec_uidx" ON "analyst_specializations" USING btree ("analyst_id","specialization");--> statement-breakpoint
CREATE UNIQUE INDEX "analyst_tool_perm_uidx" ON "analyst_tool_permissions" USING btree ("analyst_id","tool_name");--> statement-breakpoint
CREATE UNIQUE INDEX "analyst_versions_analyst_ver_uidx" ON "analyst_versions" USING btree ("analyst_id","version_number");--> statement-breakpoint
CREATE INDEX "analysts_role_idx" ON "analysts" USING btree ("role");--> statement-breakpoint
CREATE INDEX "analysts_kind_idx" ON "analysts" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "analysts_owner_idx" ON "analysts" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "arguments_submission_idx" ON "analyst_arguments" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "submissions_run_idx" ON "analyst_submissions" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "submissions_analyst_idx" ON "analyst_submissions" USING btree ("analyst_id");--> statement-breakpoint
CREATE INDEX "verdicts_run_idx" ON "judge_verdicts" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "inquiries_author_idx" ON "research_inquiries" USING btree ("author_user_id");--> statement-breakpoint
CREATE INDEX "inquiries_category_idx" ON "research_inquiries" USING btree ("category");--> statement-breakpoint
CREATE INDEX "inquiries_org_idx" ON "research_inquiries" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "participants_run_idx" ON "research_participants" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "run_events_run_idx" ON "research_run_events" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "runs_inquiry_idx" ON "research_runs" USING btree ("inquiry_id");--> statement-breakpoint
CREATE INDEX "runs_status_idx" ON "research_runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "evidence_claims_snap_idx" ON "evidence_claims" USING btree ("snapshot_id");--> statement-breakpoint
CREATE INDEX "evidence_hashes_leaf_idx" ON "evidence_hashes" USING btree ("leaf_hash");--> statement-breakpoint
CREATE INDEX "evidence_merkle_root_idx" ON "evidence_merkle_roots" USING btree ("merkle_root");--> statement-breakpoint
CREATE INDEX "evidence_records_snapshot_idx" ON "evidence_records" USING btree ("snapshot_id");--> statement-breakpoint
CREATE UNIQUE INDEX "evidence_records_snap_code_uidx" ON "evidence_records" USING btree ("snapshot_id","evidence_code");--> statement-breakpoint
CREATE UNIQUE INDEX "evidence_ref_claim_rec_uidx" ON "evidence_references" USING btree ("claim_id","evidence_record_id");--> statement-breakpoint
CREATE INDEX "snapshots_inquiry_idx" ON "evidence_snapshots" USING btree ("inquiry_id");--> statement-breakpoint
CREATE INDEX "snapshots_merkle_idx" ON "evidence_snapshots" USING btree ("merkle_root");--> statement-breakpoint
CREATE INDEX "dossier_comments_dossier_idx" ON "dossier_comments" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "dossier_commit_dossier_idx" ON "dossier_commitments" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "dossier_commit_pda_idx" ON "dossier_commitments" USING btree ("pda_address");--> statement-breakpoint
CREATE UNIQUE INDEX "dossier_evidence_uidx" ON "dossier_evidence" USING btree ("dossier_id","evidence_record_id");--> statement-breakpoint
CREATE INDEX "dossier_pub_dossier_idx" ON "dossier_publications" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "dossier_revisions_dossier_idx" ON "dossier_revisions" USING btree ("dossier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "dossier_versions_uidx" ON "dossier_versions" USING btree ("dossier_id","version_number");--> statement-breakpoint
CREATE INDEX "dossiers_author_idx" ON "dossiers" USING btree ("author_user_id");--> statement-breakpoint
CREATE INDEX "dossiers_state_idx" ON "dossiers" USING btree ("publication_state");--> statement-breakpoint
CREATE INDEX "dossiers_category_idx" ON "dossiers" USING btree ("category");--> statement-breakpoint
CREATE INDEX "dossiers_visibility_idx" ON "dossiers" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "forecast_cond_idx" ON "forecast_conditions" USING btree ("forecast_id");--> statement-breakpoint
CREATE INDEX "disputes_forecast_idx" ON "forecast_disputes" USING btree ("forecast_id");--> statement-breakpoint
CREATE INDEX "disputes_status_idx" ON "forecast_disputes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "forecast_evals_forecast_idx" ON "forecast_evaluations" USING btree ("forecast_id");--> statement-breakpoint
CREATE INDEX "forecast_outcomes_result_idx" ON "forecast_outcomes" USING btree ("result");--> statement-breakpoint
CREATE UNIQUE INDEX "forecast_versions_uidx" ON "forecast_versions" USING btree ("forecast_id","version_number");--> statement-breakpoint
CREATE INDEX "forecasts_author_idx" ON "forecasts" USING btree ("author_user_id");--> statement-breakpoint
CREATE INDEX "forecasts_status_res_idx" ON "forecasts" USING btree ("status","resolution_at");--> statement-breakpoint
CREATE INDEX "forecasts_dossier_idx" ON "forecasts" USING btree ("dossier_id");--> statement-breakpoint
CREATE INDEX "forecasts_dedupe_idx" ON "forecasts" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "credentials_user_idx" ON "credentials" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "perf_metrics_uidx" ON "performance_metrics" USING btree ("subject_type","subject_id","category","horizon_bucket","period");--> statement-breakpoint
CREATE INDEX "perf_snap_subject_idx" ON "performance_snapshots" USING btree ("subject_type","subject_id");--> statement-breakpoint
CREATE INDEX "rankings_board_cat_idx" ON "rankings" USING btree ("board_type","category","period","rank");--> statement-breakpoint
CREATE INDEX "rep_scores_user_idx" ON "reputation_scores" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rep_scores_analyst_idx" ON "reputation_scores" USING btree ("analyst_id");--> statement-breakpoint
CREATE INDEX "score_calc_subject_idx" ON "score_calculations" USING btree ("subject_type","subject_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_uidx" ON "bookmarks" USING btree ("user_id","target_type","target_id");--> statement-breakpoint
CREATE INDEX "collections_owner_idx" ON "collections" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "comments_thread_idx" ON "comments" USING btree ("thread_id");--> statement-breakpoint
CREATE INDEX "threads_target_idx" ON "discussion_threads" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "follows_uidx" ON "follows" USING btree ("follower_user_id","target_type","target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reactions_uidx" ON "reactions" USING btree ("user_id","target_type","target_id","reaction_type");--> statement-breakpoint
CREATE INDEX "reports_status_idx" ON "reports" USING btree ("status");--> statement-breakpoint
CREATE INDEX "watchlists_user_idx" ON "watchlists" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "alert_cond_idx" ON "alert_conditions" USING btree ("alert_id");--> statement-breakpoint
CREATE INDEX "alerts_user_idx" ON "alerts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notif_deliveries_notif_idx" ON "notification_deliveries" USING btree ("notification_id");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notifications_dedupe_idx" ON "notifications" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "bounties_status_idx" ON "bounties" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bounty_contrib_bounty_idx" ON "bounty_contributions" USING btree ("bounty_id");--> statement-breakpoint
CREATE INDEX "bounty_payouts_bounty_idx" ON "bounty_payouts" USING btree ("bounty_id");--> statement-breakpoint
CREATE INDEX "econ_disputes_status_idx" ON "economic_disputes" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invoices_payment_idx" ON "invoices" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "payments_payer_idx" ON "payments" USING btree ("payer_user_id");--> statement-breakpoint
CREATE INDEX "rewards_user_idx" ON "reward_distributions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sub_plans_creator_idx" ON "subscription_plans" USING btree ("creator_user_id");--> statement-breakpoint
CREATE INDEX "subs_subscriber_idx" ON "subscriptions" USING btree ("subscriber_user_id");--> statement-breakpoint
CREATE INDEX "api_keys_user_idx" ON "api_keys" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "api_usage_key_idx" ON "api_usage" USING btree ("api_key_id","recorded_at");--> statement-breakpoint
CREATE INDEX "webhook_deliv_hook_idx" ON "webhook_deliveries" USING btree ("webhook_id");--> statement-breakpoint
CREATE INDEX "webhooks_user_idx" ON "webhooks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "chain_events_tx_idx" ON "chain_events" USING btree ("tx_signature");--> statement-breakpoint
CREATE UNIQUE INDEX "chain_records_pda_net_uidx" ON "chain_records" USING btree ("pda_address","network");--> statement-breakpoint
CREATE INDEX "chain_records_offchain_idx" ON "chain_records" USING btree ("record_type","offchain_id");--> statement-breakpoint
CREATE INDEX "commit_records_entity_idx" ON "commitment_records" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "prog_accounts_pda_uidx" ON "program_accounts" USING btree ("network","pda_address");--> statement-breakpoint
CREATE INDEX "tx_records_signer_idx" ON "transaction_records" USING btree ("signer_wallet");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_user_id","created_at");--> statement-breakpoint
CREATE INDEX "job_records_queue_status_idx" ON "job_records" USING btree ("queue_name","status");--> statement-breakpoint
CREATE INDEX "mod_cases_status_idx" ON "moderation_cases" USING btree ("status");--> statement-breakpoint
CREATE INDEX "provider_health_idx" ON "provider_health" USING btree ("provider","recorded_at");