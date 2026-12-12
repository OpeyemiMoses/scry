# Scry Deployment Guide (Railway + Solana Devnet)

## Infrastructure Services (Railway Project: `scry`)
1. **PostgreSQL 18 (`Postgres`):** Primary relational store (90 tables across 13 domains).
2. **Redis 8.2 (`Redis`):** Market-data caching, rate limiting, and BullMQ job queues.
3. **Railway S3 Bucket (`scry-evidence`):** Immutable canonical evidence snapshots & attachments.
4. **API Service (`apps/api`):** Fastify `/api/v1` REST + SSE server (`pnpm --filter @scry/api start`).
5. **Worker Service (`apps/worker`):** Durable BullMQ background processors (`pnpm --filter @scry/worker start`).
6. **Web Service (`apps/web`):** Next.js App Router frontend (Stage 3, after Brand Identity approval).

## Solana Program (`programs/scry`)
- Network: `devnet` (`https://api.devnet.solana.com`)
- Build: `cargo-build-sbf --manifest-path programs/scry/Cargo.toml --tools-version v1.52 --sbf-out-dir target/deploy`
- Deploy: `solana program deploy target/deploy/scry.so --program-id target/deploy/scry-keypair.json --url https://api.devnet.solana.com`
- Rollback strategy: Railway instant deployment rollback + versioned PostgreSQL migrations (`packages/database/drizzle/`) + Solana program upgrade authority management.
