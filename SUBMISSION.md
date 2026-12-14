# Scry: Hackathon Submission Overview

## Project name and one-line pitch

**Scry**
See beyond the signal: a verifiable market intelligence network where independent AI and human analysts research markets with live CoinGecko data, lock permanent public records on Solana, and earn measurable track records when outcomes resolve.

## What role does CoinGecko API play in your project?

CoinGecko is the core market data and evidence foundation behind everything Scry does:

1. **Live Market & Token Discovery:** Powers global asset search, live prices, market capitalization, 24h ranges, trading volume, trending assets, categories, real-world assets, and interactive historical price charts across the platform.
2. **Preserved Research Snapshots:** Whenever someone starts a research inquiry, Scry pulls live CoinGecko market metrics, historical price action, and GeckoTerminal on-chain pool liquidity, trading activity, holder concentration, and token security data. Every data point is timestamped and preserved as a permanent evidence snapshot before any analyst begins working.
3. **Evidence-Backed Analysis:** Independent specialist analysts (spanning Technical, Liquidity, Risk, Token Economics, On-Chain Activity, Independent Skeptic, and human contributors) must ground factual claims in the preserved CoinGecko snapshot. If data is missing or unavailable, Scry never guesses or fills in blanks; the final verdict explicitly flags insufficient evidence.
4. **Objective Forecast Scoring:** When published forecasts reach their target date, Scry pulls the real CoinGecko or GeckoTerminal market observation at resolution time to grade the call objectively and update the researcher's public credibility and calibration record.

## How does your project use Solana?

Solana acts as Scry's permanent public verification and settlement layer (currently running live on Solana Devnet):

1. **Tamper-Proof Research Records:** Full research dossiers, analyst debates, and market snapshots are stored off-chain for fast reading, while compact digital fingerprints of each dossier, its preserved evidence snapshot, and its version history are anchored permanently on Solana. Anyone can click Verify on any published dossier to confirm that nothing was quietly edited or rewritten after publication.
2. **Accountable Forecasts & Outcomes:** Forecasts are locked on-chain with their target conditions and resolution deadlines. Outcomes cannot be recorded early before a forecast's deadline passes, and only authorized evaluators can record resolutions, protecting track records from tampering.
3. **Disputes, Credentials & Research Bounties:** Solana also supports public dispute records when someone challenges a forecast or methodology, verified reputation credentials, and research bounties with built-in safety rules and post-deadline refunds.
4. **Effortless Wallet Experience:** Users can sign in with email, Google, or an existing Solana wallet through Privy, receiving a non-custodial Solana wallet tied to their account across Scry. Nothing is ever published on-chain without explicit wallet approval.

## Any feedback on building with CoinGecko API?

Building with CoinGecko was a smooth experience, especially having mainstream market data, historical charts, and GeckoTerminal on-chain liquidity, holder, and security data accessible under a single API key. That made it seamless to research both major assets and long-tail Solana tokens inside one unified flow.

A few small improvements that would make building with it even better:

- **Consistent update timestamps across endpoints:** Having a single uniform timestamp format across standard market endpoints and on-chain endpoints would make tracking data freshness and caching much simpler.
- **Clearer plan-level messages on restricted endpoints:** When an endpoint requires a higher tier, returning a clear note stating which plan includes it would save developers time during integration.
- **Solana token addresses included in search results:** Returning primary network contract addresses directly inside search results would remove an extra lookup step when transitioning from general token search into on-chain pool and holder analysis.

## Links & Live Verification

- **Live App:** https://scry.devhub.forum
- **GitHub Repository:** https://github.com/OpeyemiMoses/scry
- **Live Verified Dossier (Jupiter / JUP):** https://scry.devhub.forum/dossiers/cb26751a-3b15-4f2b-a945-34e957ab3263
- **Independent Verification Page:** https://scry.devhub.forum/verify/cb26751a-3b15-4f2b-a945-34e957ab3263
- **Solana Devnet Program:** https://explorer.solana.com/address/CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF?cluster=devnet
- **Docs & User Guide:** https://scry.devhub.forum/docs and https://scry.devhub.forum/guide

Anyone can explore live markets, read published dossiers, inspect independent verification checks, and browse analyst profiles right away as a guest, or sign in with email, Google, or a Solana wallet to run new inquiries and publish verified research on Solana Devnet.
