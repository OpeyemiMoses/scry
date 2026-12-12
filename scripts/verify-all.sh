#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. TypeScript Strict Typecheck (all workspace packages) ==="
pnpm typecheck

echo "=== 2. Core Unit Tests (Canonical JSON, SHA-256, Merkle, Claim Auditor, Brier/ECE, Solana PDAs & SIWS) ==="
pnpm vitest run tests/unit/core.test.ts

echo "=== 3. Live Railway Redis & BullMQ Queue Test ==="
pnpm vitest run apps/worker/src/worker.test.ts

echo "=== 4. Live Full Backend Integration & Security Suite (Railway Postgres/S3 + CoinGecko Analyst + Groq Council) ==="
pnpm vitest run tests/integration/live-backend.test.ts

echo "=== ALL STAGE 1 CHECKS PASSED ==="
