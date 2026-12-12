# Scry Schema-Driven Outcome Evaluation Engine (v1.0.0)

Every decision type implements a common versioned `DecisionEvaluator` interface (`packages/evaluation`):

1. `directional_price` — CoinGecko spot or historical OHLC close vs target threshold/band.
2. `relative_performance` — Overlapping CoinGecko OHLC return spread between primary and comparison assets.
3. `volatility` — Annualized realized log-return volatility from CoinGecko OHLC series.
4. `liquidity` — GeckoTerminal/CoinGecko DEX pool USD reserve vs threshold.
5. `market_event` — Predeclared verifiable event rubric.
6. `fundamental_thesis` — Predeclared measurable fundamental indicators.
7. `risk_assessment` — GeckoTerminal onchain security audit (`gt_score`, `mint_authority`, `freeze_authority`, `is_honeypot`, holder concentration).
8. `research_only` — Evidence provenance and citation completeness audit without forcing a price prediction.

Possible outcomes: `correct`, `incorrect`, `partially_correct`, `expired`, `invalidated`, `inconclusive`, `disputed`, `unresolvable`. Missing or unavailable market data yields `unresolvable` or `inconclusive` — never fabricated outcomes.
