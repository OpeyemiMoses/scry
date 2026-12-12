# Scry System Architecture

Scry is organized as a modular TypeScript monorepo + Rust Anchor Solana program with strict domain boundaries:

1. **Identity & Access (`@scry/api`, `@scry/database`):** Email/password (`scrypt`), Ed25519 SIWS wallet auth with replay-protected nonces, scoped Developer API keys (`x-api-key`), RBAC, and organization workspace isolation.
2. **Market Intelligence (`@scry/market-data`):** Dedicated server-side CoinGecko Analyst service with Redis caching, exponential backoff, circuit breaking, and `provider_health` telemetry.
3. **Evidence & Provenance (`@scry/evidence`):** Deterministic canonical JSON serialization, SHA-256 content hashes, binary SHA-256 Merkle trees with inclusion proofs, PostgreSQL metadata + S3 canonical snapshot archive, and independent snapshot verification.
4. **Independent Analyst Council (`@scry/analysts`, `@scry/research`):** Provider-independent `ModelAdapter` interface (active provider: Groq across `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, and `openai/gpt-oss-20b`), 12 configurable specialist roles + custom developer AI analysts + human analyst participation, strict blind Stage-1 parallel execution, deterministic claim-to-evidence auditing, and Decision Engine (Judge) supporting all 15+ verdicts including `insufficient_evidence`.
5. **Accountability Layer (`programs/scry`, `@scry/solana`):** Custom Anchor program on Solana Devnet storing compact 32-byte SHA-256 commitments, Merkle roots, append-only dossier versions, forecast/outcome PDAs, disputes, credentials, and SOL bounty escrows.
6. **Outcome Evaluation & Reputation (`@scry/evaluation`, `@scry/reputation`):** Versioned evaluators for all 8 decision types (`directional_price`, `relative_performance`, `volatility`, `liquidity`, `market_event`, `fundamental_thesis`, `risk_assessment`, `research_only`) feeding a multi-dimensional Brier + Expected Calibration Error + Wilson 95% CI + Bayesian shrinkage reputation engine.
7. **Background Execution (`@scry/worker`):** BullMQ workers over Redis for research council runs, scheduled forecast evaluation sweeps, live market alerts, reputation recalculation, and HMAC-signed webhook delivery.
