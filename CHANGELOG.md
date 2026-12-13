# Changelog

## v0.5.1-solana-devnet-live (Live Solana Devnet Deployment & Cryptographic Verification)
- Compiled `programs/scry` for Solana Devnet `sBPFv3` (`e_machine: 0xf7`, `e_flags: 0x3`, `395,136` bytes) via Anza `platform-tools v1.58`.
- Deployed live to Solana Devnet at Program ID `CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF` (slot `532437146`, tx `4uj4svXbTCGf6xTtM69xK6zm5mD4nHJq1WBBfCyumepEfkKTUrisqiuFJ8afKjqdch7HFUD7Y9DxKcbzt6UWuMxy`).
- Verified all live Devnet E2E flows (`tests/integration/solana-devnet.test.ts` + `tests/integration/devnet-dossier-verify.test.ts`), publishing a real CoinGecko + Groq dossier onchain (PDA `E99MAz6FTH1hyt1X2NioXuuFsCowduqTNVqAGLD22XkY`, slot `532437417`) and verifying all cryptographic offchain-vs-onchain checks pass.
- Removed all em dashes and en dashes across the repository and added an automated zero-dash check to `scripts/verify-all.sh`.

## v0.5.0-backend-complete (Stage 1 - Complete Architecture, Solana Anchor Program & Verified Backend)
- Provisioned Railway infrastructure: PostgreSQL 18 (90 tables across 13 domains), Redis 8.2, S3 Bucket (`scry-evidence`).
- Built and compiled 14-instruction, 10-PDA Rust Anchor program (`programs/scry`, `target/deploy/scry.so`) verified end-to-end against Solana runtime.
- Implemented `@scry/market-data` CoinGecko Analyst client (coins, historical OHLC/range, Solana DEX pools, GeckoTerminal security GT scores, top holders, wallet balances/PnL, RWAs) with Redis caching, exponential backoff, circuit breaking, and `provider_health` telemetry.
- Implemented `@scry/evidence` RFC-8785 deterministic canonical JSON, SHA-256 leaf hashing, Merkle tree & inclusion proof verification, S3 snapshot archiving, and preserved-snapshot reconstruction.
- Implemented `@scry/analysts` (provider-independent LLM adapter with Groq `gpt-oss-120b`, `gpt-oss-20b`, `qwen3.8-27b`, claim-to-evidence auditing) and `@scry/research` (parallel independent Analyst Council + Judge Decision Engine + append-only dossier generator).
- Implemented `@scry/evaluation` (all 8 schema-driven decision evaluators) and `@scry/reputation` (Brier score, ECE calibration, Wilson 95% CI, Bayesian shrinkage, rankings).
- Implemented `@scry/api` (complete `/api/v1` REST + SSE server), `@scry/worker` (5 BullMQ Redis queues), and `@scry/sdk`.
