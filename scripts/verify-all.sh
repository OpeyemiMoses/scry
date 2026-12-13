#!/usr/bin/env bash
set -euo pipefail

echo "=== 0. Style Guard: Zero Em/En Dashes in Code & Docs ==="
python3 - << 'PY'
import os, sys
SKIP = {".git", "node_modules", "target", ".next", "dist", "build"}
hits = []
for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in dirs if d not in SKIP]
    for fn in files:
        if fn in ("pnpm-lock.yaml", "Cargo.lock") or fn.endswith((".so", ".png", ".jpg", ".ico")):
            continue
        p = os.path.join(root, fn)
        try:
            txt = open(p, encoding="utf-8").read()
            if "\u2014" in txt or "\u2013" in txt:
                hits.append(p)
        except Exception:
            pass
if hits:
    print("FAIL: Found em/en dashes in:", hits)
    sys.exit(1)
print("OK: Zero em/en dashes found.")
PY

echo "=== 1. TypeScript Strict Typecheck (all workspace packages) ==="
pnpm typecheck

echo "=== 2. Core Unit Tests (Canonical JSON, SHA-256, Merkle, Claim Auditor, Brier/ECE, Solana PDAs & SIWS) ==="
pnpm vitest run tests/unit/core.test.ts

echo "=== 3. Live Railway Redis & BullMQ Queue Test ==="
pnpm vitest run apps/worker/src/worker.test.ts

echo "=== 4. Live Full Backend Integration & Security Suite (Railway Postgres/S3 + CoinGecko Analyst + Groq Council) ==="
pnpm vitest run tests/integration/live-backend.test.ts

echo "=== ALL STAGE 1 CHECKS PASSED ==="
