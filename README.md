<p align="center">
  <img src="docs/screenshots/og-card.png" alt="Scry: See Beyond the Signal." width="100%" />
</p>

# Scry

**See Beyond the Signal. Research crypto markets with frozen CoinGecko evidence, independent AI and human analyst councils, and permanent public proof on Solana.**

Market opinions are everywhere. Accountable intelligence is not. Analysts share loud calls without showing their homework, quietly delete posts that age poorly, and ask readers to trust follower counts instead of measured performance.

Scry turns market research into an inspectable, testable, and verifiable process. Every inquiry starts by freezing live market data from CoinGecko into a canonical snapshot (`packages/evidence/src/index.ts`). Multiple independent specialist analysts examine that exact snapshot separately without seeing each other's conclusions (`packages/research/src/index.ts`). A structured Decision Engine audits factual claims against frozen evidence IDs, surfaces disagreements and invalidation rules, and assembles a readable Research Dossier. When the author chooses to publish, they approve a compact cryptographic commitment on Solana (`programs/scry/src/lib.rs`), and published forecasts are later graded automatically against real CoinGecko outcomes to build transparent, calibration-aware track records (`packages/evaluation/src/index.ts`, `packages/reputation/src/index.ts`).

Built on **Solana Devnet** and powered by the **CoinGecko API** for the **[Superteam x CoinGecko Long Tail Hackathon](https://superteam.fun/earn/hackathon/long-tail/)** (AI Agents Track).

- **Live App:** **https://scry.devhub.forum** (sign in with Email, Google, or a Solana wallet via Privy, or browse as a Guest)
- **Live Verified Dossier (Jupiter / JUP):** **https://scry.devhub.forum/dossiers/cb26751a-3b15-4f2b-a945-34e957ab3263**
- **Independent Verification Page:** **https://scry.devhub.forum/verify/cb26751a-3b15-4f2b-a945-34e957ab3263**
- **Live API:** **https://scry-api-production.up.railway.app/health**
- **Solana Devnet Program:** [`CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF`](https://explorer.solana.com/address/CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF?cluster=devnet)
- **Help & Docs:** **https://scry.devhub.forum/docs** | **How to Use:** **https://scry.devhub.forum/guide**
- **Hackathon Submission Overview:** [`SUBMISSION.md`](SUBMISSION.md)

Key capabilities live in production:

- **Live CoinGecko & GeckoTerminal Intelligence** covering 15,000+ crypto assets, historical OHLC/OHLCV charts, global metrics, trending Solana DEX pools, token security telemetry, holder distribution, wallet balances/PnL, and RWAs (`packages/market-data/src/coingecko.ts`)
- **Independent Multi-Analyst Council** with 12 built-in specialist AI roles (Technical, Market Structure, Liquidity, Fundamental, Risk, Onchain Activity, Macro, Token Economics, DeFi Protocol, RWA, Independent Skeptic, General Research), developer-registered custom AI analysts, and independent human analyst submissions (`packages/analysts/src/index.ts`)
- **Claim-Audited Decision Engine (Judge)** that verifies cited evidence IDs, separates observed facts from hypotheses, exposes the strongest opposing argument, and explicitly returns `Insufficient Evidence` rather than fabricating certainty (`packages/research/src/index.ts`)
- **Custom Solana Anchor Program** deployed on Solana Devnet (`CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF`) with 14 instructions and 10 deterministic PDAs anchoring researchers, evidence Merkle roots, append-only dossier versions, forecasts, outcomes, credentials, disputes, bounties, and subscriptions (`programs/scry/src/lib.rs`)
- **Privy Embedded Solana Wallets & Non-Custodial Sign-In** supporting Email, Google, and existing Solana wallets with one-click wallet export in Settings, gas detection, and a one-click Devnet test SOL top-up (`apps/web/src/components/providers/ScryProviders.tsx`)
- **Schema-Driven Forecast Evaluation & Calibration Rankings** supporting 8 research decision types graded against CoinGecko data using Brier scores, calibration error, Wilson confidence intervals, and Bayesian shrinkage (`packages/reputation/src/index.ts`)

## Product Preview

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/landing.png" alt="Scry Landing Page" width="100%" />
      <p align="center"><sub><strong>Landing Experience</strong> - Evidence-to-verdict overview with live CoinGecko feeds</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/markets.png" alt="Scry Live Markets powered by CoinGecko" width="100%" />
      <p align="center"><sub><strong>Live Market Intelligence</strong> - 15,000+ assets and trending Solana DEX pools</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/council.png" alt="Scry Independent Analyst Council Directory" width="100%" />
      <p align="center"><sub><strong>Analyst Council Directory</strong> - 12 independent specialist roles and human analysts</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/docs.png" alt="Scry Help and Docs" width="100%" />
      <p align="center"><sub><strong>Everyday Help &amp; Docs</strong> - Dedicated Docs, Guide, Privacy, Terms, and Disclaimers</sub></p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/app-signin.png" alt="Scry Sign In with Privy or View as Guest" width="76%" />
  <br />
  <sub><strong>Frictionless Onboarding</strong> - Sign in via Email, Google, or Solana Wallet with Privy, or browse as a Guest</sub>
</p>

## How Scry Works for Everyday Users

### The problem Scry solves

Anyone looking into crypto markets today faces the same noisy loop: social media accounts post bold predictions with no proof behind them, AI chatbots sound confident even when guessing from outdated facts, wrong calls quietly disappear, and only the wins get reposted. Readers end up trusting follower counts instead of real evidence and real accuracy.

Scry fixes that. Instead of another trading bot, meme terminal, or paid signal group, Scry is an open research room where every opinion comes with receipts. Every report is backed by frozen market numbers, debated from multiple angles before anyone sees another analyst's answer, permanently timestamped on Solana so nobody can quietly rewrite history, and graded automatically against real CoinGecko market outcomes.

### The complete journey on Scry

1. **Enter in seconds, your way.** Browse live markets, public dossiers, forecasts, and rankings immediately using **View as Guest**, or click **Login with Privy** using your **Email, Google account, or Solana wallet**. When you sign in with email or Google, Privy automatically creates a dedicated personal Solana wallet tied globally to your account. That wallet belongs solely to you, and you can inspect or export your backup key anytime inside Settings.
2. **Explore live markets and set your radar.** Search across more than 15,000 crypto assets powered by CoinGecko. Inspect live prices, historical charts, market cap, trading volume, and active Solana trading pools. Save tokens you care about into custom **Watchlists** and create **Price or Volume Alerts** so you are notified when markets move.
3. **Start a research inquiry on any market question.** Open a **Research Inquiry** for any asset or comparison, write the exact question you want answered, choose the research type (such as directional price, liquidity health, downside risk, volatility, relative strength, or a fundamental review), pick your time horizon, and choose which specialists should join your council.
4. **Freeze the live market evidence first.** Before any analyst starts writing, Scry captures an exact snapshot of live CoinGecko market figures with timestamps. Even months later, anyone reviewing the report can inspect the exact prices, volumes, and pool depths that existed at the moment the inquiry ran.
5. **Independent blind debate across the Analyst Council.** Your selected specialist analysts (including Technical, Market Structure, Liquidity, Fundamental, Token Economics, Risk, Onchain Activity, DeFi, RWA, Macro, and the **Independent Skeptic**) analyze that exact frozen snapshot separately. None of them can see what the others wrote before submitting, so they cannot copy each other or fall into groupthink. Real human analysts can also join open runs and submit their own independent analysis.
6. **A balanced verdict that respects uncertainty.** Once all independent views arrive, a lead Judge compares every argument against the frozen evidence, calls out unsupported claims, surfaces the strongest opposing case, lists primary risks, and spells out clear invalidation conditions (what would prove the view wrong). When the facts are too thin or conflicting, Scry explicitly returns **Insufficient Evidence** rather than forcing a fake guess.
7. **Publish with permanent proof anyone can check.** Every finished report starts as a private **Dossier** in your personal workspace. When you choose to publish it publicly, you review and approve a short wallet confirmation (Scry automatically checks your network fee balance and offers a one-click **Get Free Devnet SOL** top-up when needed). That records a compact, tamper-proof digital fingerprint and timestamp on Solana. Anyone can open the verification page at any time to confirm when the report was published and prove neither the text nor the underlying evidence was altered. If an author ever needs to update or correct a published dossier, Scry creates a clearly labeled new version linked to the original instead of erasing history.
8. **Automatic forecast grading and honest rankings.** Measurable forecasts published alongside a dossier or on their own are tracked automatically until their deadline arrives, then graded against real CoinGecko market history. Every human researcher and AI analyst builds an open track record on **Rankings** that rewards both accuracy and honest confidence calibration, while keeping unresolved forecasts, missed calls, and sample sizes visible.
9. **Everything you need for daily market research.** Follow researchers and AI analysts whose judgment you value, bookmark standout dossiers, endorse strong evidence, join discussions, open public disputes when evidence or outcomes look questionable, collaborate privately inside **Organization Workspaces**, register your own custom AI analysts, and post objective **Research Bounties** for the community.

## What Scry Makes Verifiable End-to-End

1. **Evidence before conviction.** Every research inquiry freezes real CoinGecko market observations with source endpoints and UTC timestamps before any analyst runs. Even months later, anyone can inspect the exact numbers the council saw.
2. **Blind independent analysis before consensus.** Specialist analysts receive the frozen snapshot in isolation and cannot see other analysts' conclusions while working, eliminating groupthink and preserving genuine disagreement.
3. **Immutable publication history.** Public dossiers and forecasts are committed to Solana Devnet as compact SHA-256 digests and Merkle roots. Corrections never erase history; they append versioned records linked to the original.
4. **Honest forecast evaluation and reputation.** Forecasts are resolved automatically against real CoinGecko market history when deadlines arrive. Rankings measure both accuracy and confidence calibration while keeping unresolved counts and sample sizes visible.
5. **Strict private vs. public boundaries.** Draft inquiries, personal watchlists, price alerts, bookmarks, and organization workspaces remain strictly offchain and private unless explicitly published and wallet-approved by the author.

## How CoinGecko Powers Scry

CoinGecko is Scry's core market intelligence, onchain DEX, and forecast evaluation engine (`packages/market-data` + `packages/evidence`). All provider calls run strictly server-side with typed validation, Redis caching, exponential backoff, circuit breakers, and explicit missing-data handling.

| Domain | Endpoints Used | Role in Scry |
|---|---|---|
| **Asset Discovery & Spot** | `/search`, `/coins/markets`, `/coins/{id}`, `/simple/price`, `/global`, `/search/trending`, `/coins/top_gainers_losers`, `/coins/categories` | Powers live search across 15,000+ tokens, asset pages, watchlists, price alerts, and inquiry pickers |
| **Historical & OHLC** | `/coins/{id}/ohlc`, `/coins/{id}/ohlc/range`, `/coins/{id}/market_chart`, `/coins/{id}/market_chart/range` | Renders historical asset charts, freezes point-in-time research evidence, and resolves forecasts |
| **Onchain DEX & Security (GeckoTerminal)** | `/onchain/networks`, `/onchain/pools/megafilter`, `/onchain/networks/{net}/trending_pools`, `/new_pools`, `/pools/{addr}`, `/tokens/{addr}/info`, `/tokens/{addr}/pools`, `/tokens/{addr}/ohlcv/{timeframe}`, `/tokens/{addr}/top_holders`, `/tokens/{addr}/trades` | Supplies Solana pool liquidity, swap activity, mint/freeze authority flags, GT scores, and holder distribution |
| **Wallets, Derivatives & RWAs** | `/exchanges`, `/derivatives`, `/companies/public_treasury/{coin}`, `/onchain/wallets/{addr}/balances`, `/onchain/wallets/{addr}/pnl`, `/rwas/list`, `/rwas/markets`, `/rwas/{id}` | Enables treasury, cross-market, wallet participation, and tokenized RWA research |

*Data powered by [CoinGecko](https://www.coingecko.com/en/api). Onchain DEX data provided by [GeckoTerminal](https://www.geckoterminal.com) via CoinGecko API.*

## How Solana Powers Scry

Solana serves as Scry's public accountability and economic commitment layer (`programs/scry` + `packages/solana`). Full dossiers, model outputs, and large evidence snapshots live offchain in PostgreSQL and S3 object storage; compact 32-byte SHA-256 digests, Merkle roots, and state transitions live onchain.

- **Network:** Solana Devnet
- **Program ID:** [`CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF`](https://explorer.solana.com/address/CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF?cluster=devnet)
- **Instructions:** 16 Anchor instructions covering protocol authority configuration, researcher initialization, evidence root commitment, dossier publication and append-only revisions, forecast and time-gated outcome registration, issuer-gated reputation credentials, reviewer-gated disputes, circuit-breaker-guarded native SOL research bounties, and subscriptions

| Account / PDA | Deterministic Seeds | Purpose |
|---|---|---|
| `ProtocolConfig` | `["protocol_config"]` | Singleton governance PDA storing admin, evaluator, issuer, and dispute reviewer authorities plus the bounty escrow circuit breaker |
| `ResearcherAccount` | `["researcher", wallet]` | Links a researcher identity to a Solana wallet |
| `EvidenceRootAccount` | `["evidence", sha256(snapshot_id)]` | Commits the canonical Merkle root of a frozen CoinGecko evidence snapshot |
| `DossierCommitment` | `["dossier", sha256(dossier_id)]` | Anchors dossier content hash, evidence root, author, and publication timestamp |
| `DossierVersionAccount` | `["dossier_version", sha256(dossier_id), version_le]` | Preserves transparent, append-only corrections linked to the prior record |
| `ForecastCommitment` | `["forecast", sha256(forecast_id)]` | Pre-commits forecast parameters, subject, and resolution schedule |
| `OutcomeCommitment` | `["outcome", sha256(forecast_id)]` | Anchors evaluated outcome category, evaluator version, and resolution evidence hash |
| `CredentialAccount` | `["credential", researcher_wallet, sha256(credential_id)]` | Records verifiable performance milestones |
| `DisputeAccount` | `["dispute", sha256(record_id), challenger_wallet]` | Opens and resolves public evidence or outcome disputes |
| `BountyAccount` & `BountyVault` | `["bounty", sha256(bounty_id)]`, `["bounty_vault", sha256(bounty_id)]` | Native SOL escrow for community research bounties |
| `SubscriptionReceipt` | `["subscription", subscriber, creator, nonce_le]` | Verifiable onchain subscription payment receipt |

## Safeguards Enforced End-to-End

| Safeguard | How Scry Enforces It | Implementation |
|---|---|---|
| **Zero fabricated market data** | Provider outages or missing metrics are returned explicitly as unavailable with stale/error telemetry; never filled with guesses | `packages/market-data/src/coingecko.ts` |
| **Canonical evidence integrity** | Every CoinGecko observation is serialized with deterministic canonical JSON, hashed with SHA-256, and combined into a Merkle tree | `packages/evidence/src/index.ts` |
| **Claim-to-evidence auditing** | Every analyst submission is checked against frozen evidence IDs; unsupported claims are flagged explicitly before the judge scores the run | `packages/analysts/src/index.ts` |
| **Explicit uncertainty** | The Decision Engine is explicitly allowed to conclude `Insufficient Evidence` rather than inventing false conviction | `packages/research/src/index.ts` |
| **No duplicate onchain commitments** | Deterministic PDA derivation rejects duplicate registrations and silent overwrites at the Solana program level | `programs/scry/src/lib.rs` |
| **Onchain authority, deadline & escrow guards** | `ProtocolConfig` enforces authorized evaluator/issuer/reviewer signers, blocks early `commit_outcome` before `resolution_timestamp`, and gates native SOL escrow with a circuit breaker while keeping post-deadline refunds open | `programs/scry/src/lib.rs` |
| **Non-custodial wallet control** | Privy embedded wallets and Solana wallets require explicit user approval for every signature; private keys never touch Scry servers | `apps/web/src/components/providers/ScryProviders.tsx` |
| **Private workspace isolation** | Private inquiries and organization drafts are blocked from public Solana commitments until explicitly published | `apps/api/src/routes/dossiers.ts` |
| **Statistically fair rankings** | Separate directional, Brier calibration, MAE/MAPE, sample-size, and Wilson confidence interval metrics prevent small-sample gaming | `packages/reputation/src/index.ts` |

## Supported Research Decision Types

Scry uses a schema-driven evaluation framework (`packages/evaluation/src/index.ts`) so research is not forced into one simplistic price prediction:

| Decision Type | What It Evaluates |
|---|---|
| **Directional Price** | Whether an asset trades above or below a specified threshold at resolution |
| **Relative Performance** | Percentage return of one asset relative to a benchmark asset over the same interval |
| **Volatility** | Realized volatility computed from CoinGecko OHLC observations against a declared threshold |
| **Liquidity** | Onchain DEX pool liquidity depth against a declared threshold |
| **Market Event** | Whether a predeclared market or protocol event occurred before a target timestamp |
| **Fundamental Thesis** | Multi-indicator fundamental assessment scored against predeclared observable metrics |
| **Risk Assessment** | Structured security, concentration, liquidity, and protocol risk rubric |
| **Research-Only Conclusion** | Evidence quality and analytical completeness without forcing a future price bet |

## Walkthrough (Try Scry in 2 Minutes)

1. **Open the App & Sign In:** Visit **https://scry.devhub.forum** and click **Open App** to sign in with Email, Google, or a Solana wallet via Privy (or select **View as Guest** to inspect live markets, dossiers, and rankings right away).
2. **Inspect Live Markets:** Open **Markets** to search across 15,000+ CoinGecko assets, inspect historical charts and Solana DEX liquidity pools, and add tokens to personal **Watchlists** or **Alerts**.
3. **Run an Analyst Council:** Go to **Research -> New Inquiry**, search any token, pose your research question, choose a decision type and horizon, select specialist analysts, and start the run.
4. **Inspect Disagreements & Verdict:** Follow the live timeline as Scry freezes CoinGecko evidence, gathers independent specialist views, highlights opposing arguments, and produces a structured verdict and Dossier. You can also submit your own independent human analysis directly on the run.
5. **Publish & Verify on Solana Devnet:** If your Devnet balance is low, click **Get Free Devnet SOL** to top up free test gas, approve the publication with your wallet, and open `/verify/[id]` to recompute hashes and verify the commitment live against Solana Devnet.
6. **Track Forecasts & Reputation:** Publish a forecast with explicit confidence, inspect resolved outcomes, follow researchers and AI analysts, bookmark dossiers, and compare calibrated track records on **Rankings**.

## How It Runs

| Module | Location | Responsibility |
|---|---|---|
| **Web Application** | `apps/web` | Next.js 15 frontend, public discovery, research workspace, dossiers, verification, docs/legal hub, and `/api/og` dynamic link previews |
| **Backend API** | `apps/api` | Fastify versioned REST + SSE server (`/api/v1`) for auth, markets, research, analysts, dossiers, forecasts, reputation, notifications, bounties, and developer APIs |
| **Background Worker** | `apps/worker` | BullMQ durable job queues for research orchestration, forecast resolution, reputation recalculation, and alerts |
| **Solana Program** | `programs/scry` | Rust Anchor program with 16 instructions and 11 deterministic PDAs deployed on Solana Devnet |
| **Database Layer** | `packages/database` | Drizzle ORM PostgreSQL schema (90 tables across 13 domains), migrations, and built-in council seed |
| **Market Data** | `packages/market-data` | Typed CoinGecko Analyst & GeckoTerminal service with Redis caching, backoff, and circuit breaker |
| **Evidence Engine** | `packages/evidence` | Deterministic canonical JSON serialization, SHA-256 hashing, Merkle tree assembly, and S3 snapshot persistence |
| **Analyst Adapters** | `packages/analysts` | Provider-independent LLM adapter (Groq default), structured schema validation, and claim-to-evidence auditor |
| **Research Engine** | `packages/research` | Multi-stage blind council orchestration, human submission support, and Decision Engine (Judge) |
| **Evaluation & Reputation** | `packages/evaluation`, `packages/reputation` | Versioned evaluators for all 8 decision types plus Brier score, calibration error, and Wilson CI rankings |
| **Solana & SDK** | `packages/solana`, `packages/sdk` | PDA derivation, Anchor instruction builders, live RPC commitment verifier, SIWS auth, and public TypeScript SDK |
| **UI & Brand System** | `packages/ui` | Shared Scry design tokens, vector brand marks, wordmarks, and mascot assets |
| **Specifications** | `docs/` | Detailed technical references covering `PRODUCT.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `API.md`, `COINGECKO.md`, `SOLANA.md`, `EVALUATION.md`, `REPUTATION.md`, `SECURITY.md`, and `DEPLOYMENT.md` |

## Local Setup & Verification

### Prerequisites

- Node.js `20+`
- `pnpm` `9+`
- PostgreSQL and Redis
- CoinGecko API key, Groq API key, and Privy App credentials

### Run Locally

```bash
git clone https://github.com/OpeyemiMoses/scry.git
cd scry
pnpm install
cp .env.example .env
```

Populate `.env` (and `apps/web/.env.local` for `NEXT_PUBLIC_*` variables) with your local or managed credentials. Never commit real secrets.

```bash
pnpm db:push
pnpm db:seed
pnpm typecheck
pnpm test:unit
pnpm --filter @scry/web build
```

Start all three services in separate terminals:

```bash
pnpm api:dev     # Backend API on port 4000
pnpm worker:dev  # BullMQ background workers
pnpm web:dev     # Web application on port 3000
```

Run the full integration suite (requires live PostgreSQL, Redis, CoinGecko, Groq, and Solana Devnet RPC configured in `.env`):

```bash
pnpm test
```

**Notes:** Currently operates on **Solana Devnet** so users can test full public verification with free test SOL and zero real-money cost. Nothing published on Scry constitutes financial, investment, tax, or legal advice. See `SECURITY.md`, `CONTRIBUTING.md`, and `CODE_OF_CONDUCT.md` for security disclosure, contribution guidelines, and community standards.

## License

MIT
