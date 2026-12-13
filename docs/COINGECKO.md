# CoinGecko Integration Specification

- **Base URL:** `https://pro-api.coingecko.com/api/v3`
- **Auth Header:** `x-cg-pro-api-key` (strictly server-side via `COINGECKO_API_KEY`; never exposed to browsers).
- **Caching & Resilience:** Redis TTL caching (15s-600s depending on endpoint volatility), exponential backoff on 429/5xx, 5-failure circuit breaker (30s cooldown), and persistent `provider_health` latency/status logging.
- **No Fabrication Rule:** Failed or unavailable endpoints are logged in `unavailableSources` inside the Evidence Snapshot and explicitly shown to the Analyst Council and Judge so confidence reflects data completeness.
- **Attribution:** Every response envelope carries CoinGecko / GeckoTerminal attribution metadata for mandatory UI/report display.
