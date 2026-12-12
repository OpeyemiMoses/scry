# Scry Security Model

## Authentication & Authorization
- Passwords hashed with `crypto.scryptSync` + 16-byte random salt + constant-time `timingSafeEqual` verification.
- Solana wallet login uses single-use 10-minute nonces (`wallet_verifications`) verified with Ed25519 (`tweetnacl`); replaying any used nonce is rejected with `401`.
- Developer API keys use `scry_live_` prefix, SHA-256 hashed at rest (raw key returned once at creation), scoped (`read`, `research:write`, `analysts:write`, `dossiers:write`, `forecasts:write`, `webhooks:write`), and metered in `api_usage`.
- Private and organization-scoped inquiries, dossiers, and forecasts are blocked from external readers (`403`) and blocked from public Solana onchain publication (`403`).

## Secrets & Logging
- Server-only secrets (`COINGECKO_API_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, `OBJECT_STORAGE_SECRET_KEY`) live strictly in gitignored `.env` / Railway service variables.
- Pino logger automatically redacts authorization headers, API keys, passwords, and private keys.
- `.env.example` contains placeholders only.

## Blockchain Security (`programs/scry`)
- Deterministic PDA seeds with `init` constraints prevent duplicate record overwrites.
- Checked arithmetic (`checked_add`) prevents integer overflow on versions and bounty escrow lamports.
- Strict signer & ownership constraints (`author`, `creator`, `authority`) protect revisions, bounty releases, and refunds.
