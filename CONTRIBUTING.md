# Contributing to Scry

Thank you for your interest in contributing to Scry. Whether you are improving the research engine, expanding CoinGecko market coverage, hardening the Solana Anchor program, refining the UI, or improving documentation, every thoughtful contribution helps make market intelligence more transparent and accountable.

## Ground Rules

Before opening a pull request, please keep Scry's core engineering rules in mind:

1. **No fabricated data.** Never return synthetic prices, fake analyst track records, or mocked onchain transaction confirmations. Missing data must be represented explicitly as unavailable.
2. **Preserve offchain/onchain separation.** Large dossiers, model traces, and raw CoinGecko snapshots stay offchain (PostgreSQL + S3). Only compact cryptographic commitments, timestamps, and public state transitions belong on Solana.
3. **Never silently overwrite published records.** Corrections to published dossiers or forecasts must create versioned records linked to the original.
4. **Never commit secrets.** Keep real API keys, database URLs, Privy secrets, and Solana keypairs strictly inside gitignored `.env` files and `keypairs/`. Only placeholders belong in `.env.example`.
5. **Typography consistency.** Do not use em dashes or en dashes in UI copy, code comments, or documentation.

## Local Development Setup

### Prerequisites

- Node.js `20+`
- `pnpm` `9+`
- PostgreSQL and Redis (local or managed)
- Rust and Anchor CLI (only required if modifying `programs/scry`)

### Getting Started

```bash
git clone https://github.com/OpeyemiMoses/scry.git
cd scry
pnpm install
cp .env.example .env
```

Fill in the required values in `.env` (and `apps/web/.env.local` for frontend public variables), push the database schema, and seed the built-in Analyst Council specialists:

```bash
pnpm db:push
pnpm db:seed
```

Start the three services locally:

```bash
pnpm api:dev     # Fastify REST + SSE API on http://localhost:4000
pnpm worker:dev  # BullMQ background workers
pnpm web:dev     # Next.js frontend on http://localhost:3000
```

## Verification Before Opening a PR

Run these checks locally before submitting your pull request:

```bash
pnpm typecheck
pnpm test:unit
pnpm --filter @scry/web build
```

If you modified `programs/scry`, also run the Rust/Anchor build and Solana Devnet integration checks:

```bash
anchor build
```

## Pull Request Workflow

1. Fork the repository and create a focused branch from `main` (for example, `feat/liquidity-evaluator` or `fix/watchlist-search`).
2. Keep pull requests scoped to one logical change.
3. Update relevant documentation in `docs/` if you add or change API routes, schemas, evaluators, or onchain instructions.
4. Fill out the pull request template completely and include screenshots for any UI changes.

## Code of Conduct

All contributors are expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
