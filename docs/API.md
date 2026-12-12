# Scry API Reference (`/api/v1`)

All responses use a consistent typed envelope:
- Success: `{ "ok": true, "data": ..., "meta": { ... } }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ..., "requestId": "..." } }`

## Endpoint Families
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/wallet/nonce`, `POST /auth/wallet/verify`, `POST /auth/wallet/init-researcher-tx`
- **Markets (CoinGecko Analyst + GeckoTerminal):** `GET /markets/search`, `/markets/assets`, `/markets/assets/:id`, `/markets/assets/:id/history`, `/markets/assets/:id/markets`, `/markets/assets/:id/research`, `/markets/pools`, `/markets/pools/:id`, `/markets/onchain/:network/tokens/:address`, `/markets/wallets/:address`, `/markets/rwas`, `/markets/rwas/:id`, `/markets/trending`, `/markets/categories`, `/markets/global`, `/markets/treasury/:coinId`
- **Research & Council:** `POST /research/inquiries`, `GET /research/inquiries`, `GET /research/inquiries/:id`, `POST /research/inquiries/:id/run`, `GET /research/runs/:id`, `GET /research/runs/:id/events` (JSON & SSE), `GET /research/runs/:id/analysts`, `POST /research/runs/:id/human-submission`, `GET /research/runs/:id/verdict`
- **Analysts:** `GET /analysts`, `POST /analysts`, `GET /analysts/:id`, `PATCH /analysts/:id`, `POST /analysts/:id/versions`, `GET /analysts/:id/performance`, `GET /analysts/:id/history`, `POST /analysts/:id/follow`
- **Dossiers & Verification:** `POST /dossiers`, `GET /dossiers`, `GET /dossiers/:id`, `POST /dossiers/:id/revisions`, `POST /dossiers/:id/publish`, `GET /dossiers/:id/verify`, `GET /dossiers/:id/reconstruct`, `POST /dossiers/:id/comments`
- **Forecasts & Disputes:** `POST /forecasts`, `GET /forecasts`, `GET /forecasts/:id`, `POST /forecasts/:id/publish`, `POST /forecasts/:id/evaluate`, `GET /forecasts/:id/evaluations`, `GET /forecasts/:id/outcome`, `POST /forecasts/:id/disputes`
- **Reputation & Discovery:** `GET /discover`, `/researchers`, `/researchers/:id`, `/reputation/:researcherId`, `/rankings`, `/performance/leaderboard`, `/performance/categories`
- **Social, Alerts, Economy, Orgs, Developer & Admin:** `/watchlists`, `/bookmarks`, `/follows`, `/reactions`, `/notifications`, `/notifications/preferences`, `/alerts`, `/bounties`, `/bounties/:id/submit`, `/subscriptions/plans`, `/organizations`, `/developer/api-keys`, `/developer/usage`, `/developer/webhooks`, `/developer/documentation`, `/admin/overview`, `/admin/provider-health`, `/admin/audit-logs`, `POST /admin/disputes/:id/resolve`
