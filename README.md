# SCRY - Verifiable Market Intelligence Network

> **See Beyond the Signal.**  
> Every decision has evidence. Every forecast has an outcome. Every analyst has a record.

Scry is a verifiable market intelligence network built on **Solana** and powered by the **CoinGecko API**, created for the **Superteam × CoinGecko Long Tail Hackathon** (AI Agents Track).

Instead of asking users to trust opaque opinions or ungrounded LLM outputs, Scry combines live CoinGecko market & onchain intelligence, an **independent multi-analyst AI & human council**, a **Decision Engine (Judge)** that explicitly audits factual claims against frozen evidence IDs, **canonical SHA-256 + Merkle root commitments on Solana Devnet**, **schema-driven outcome evaluation**, and **Brier/calibration-based reputation**.

---

## How CoinGecko Is Used

CoinGecko is Scry's core market-intelligence and evaluation data layer (`packages/market-data` + `packages/evidence`):

- **Asset Discovery & Spot Intelligence:** `/search`, `/coins/markets`, `/coins/{id}`, `/simple/price`, `/global`, `/search/trending`, `/coins/top_gainers_losers`, `/coins/categories`, `/exchanges`, `/derivatives`, `/companies/public_treasury/{coin}`.
- **Historical & OHLC Analysis:** `/coins/{id}/ohlc`, `/coins/{id}/ohlc/range`, `/coins/{id}/market_chart`, `/coins/{id}/market_chart/range`.
- **Onchain DEX, Security & Long-Tail Intelligence (GeckoTerminal via CoinGecko API):** `/onchain/networks`, `/onchain/pools/megafilter`, `/onchain/networks/{net}/trending_pools`, `/new_pools`, `/pools/{addr}`, `/tokens/{addr}/info` (GT Score, mint/freeze authorities, honeypot flags, holder distribution), `/tokens/{addr}/pools`, `/tokens/{addr}/ohlcv/{timeframe}`, `/tokens/{addr}/top_holders`, `/tokens/{addr}/holders_chart`, `/tokens/{addr}/trades`.
- **Wallet Intelligence & RWAs:** `/onchain/wallets/{addr}/balances?networks=solana`, `/onchain/wallets/{addr}/pnl?networks=solana`, `/rwas/list`, `/rwas/markets`, `/rwas/{id}`.
- **Evidence Provenance & Evaluation:** Every market response is normalized with exact source endpoints and UTC timestamps, serialized into deterministic canonical JSON, hashed with SHA-256, assembled into a Merkle tree, stored offchain (PostgreSQL + S3 object storage), and reused without modification for research reconstruction and outcome evaluation. Missing data is explicitly recorded as unavailable - never fabricated.

*Data powered by [CoinGecko](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com) via CoinGecko API.*

---

## How Solana Is Used

Solana provides Scry's public accountability and economic infrastructure (`programs/scry` + `packages/solana`):

- **Custom Anchor Program (`programs/scry`):** Deployed on **Solana Devnet** with versioned accounts and deterministic PDAs:
  - `["researcher", wallet]` - Researcher identity PDA
  - `["evidence", sha256(snapshot_id)]` - Canonical Evidence Merkle Root commitment
  - `["dossier", sha256(dossier_id)]` & `["dossier_version", sha256(dossier_id), version_le]` - Immutable append-only dossier publication & version chain
  - `["forecast", sha256(forecast_id)]` - Pre-committed forecast parameters & resolution timestamp
  - `["outcome", sha256(forecast_id)]` - Evaluated forecast outcome & evidence hash
  - `["credential", researcher_wallet, sha256(credential_id)]` - Performance credential PDA
  - `["dispute", sha256(record_id), challenger_wallet]` - Public dispute & resolution record
  - `["bounty", sha256(bounty_id)]` + `["bounty_vault", sha256(bounty_id)]` - Native SOL research bounty escrow
  - `["subscription", subscriber, creator, nonce_le]` - Onchain subscription payment receipt
- **Offchain/Onchain Separation:** Large dossiers, model traces, and raw CoinGecko snapshots live offchain in PostgreSQL + S3; compact 32-byte SHA-256 commitments and Merkle roots live on Solana. Anyone can verify a dossier via `GET /api/v1/dossiers/:id/verify` by recomputing hashes offchain and comparing them live against the Solana Devnet PDA.
- **Wallet Identity & Authorization:** Supports Ed25519 Sign-In With Solana (SIWS) nonce authentication with single-use replay protection. Private keys are never requested or stored.

---

## Repository Structure

```text
scry/
├── apps/
│   ├── api/                 # Fastify REST + SSE backend (/api/v1)
│   └── worker/              # BullMQ durable background workers & scheduled evaluators
├── packages/
│   ├── shared/              # Domain types, errors, Pino redacting logger, canonical JSON & crypto
│   ├── validation/          # Zod schemas for APIs, analyst outputs, judge verdicts & forecasts
│   ├── database/            # Drizzle ORM PostgreSQL schema (90 tables, 13 domains), migrations & seed
│   ├── market-data/         # CoinGecko Analyst client, Redis cache, backoff, circuit breaker
│   ├── evidence/            # SHA-256 Merkle engine, S3 snapshots, integrity verification
│   ├── analysts/            # Provider-independent LLM adapter (Groq) + claim-to-evidence auditor
│   ├── research/            # Multi-stage independent Analyst Council & Decision Engine (Judge)
│   ├── evaluation/          # Versioned evaluators for all 8 decision types
│   ├── reputation/          # Brier score, calibration error, Wilson CIs & Bayesian shrinkage
│   ├── solana/              # PDA derivation, Anchor ix builders, RPC verifier, SIWS verifier
│   └── sdk/                 # Public TypeScript SDK
├── programs/
│   └── scry/                # Rust Anchor Solana program
├── docs/                    # Architecture, CoinGecko, Solana, Security, Reputation & Evaluation docs
└── tests/                   # Unit, live integration & security test suites
```

---

## Local Setup & Verification

1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate `DATABASE_URL`, `REDIS_URL`, `COINGECKO_API_KEY`, `GROQ_API_KEY`, `SOLANA_PROGRAM_ID`, and object storage keys.
3. **Push schema & seed system configuration:**
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
4. **Typecheck & run tests:**
   ```bash
   pnpm typecheck
   pnpm test
   ```
5. **Run API & background worker:**
   ```bash
   pnpm api:dev
   pnpm worker:dev
   ```
