# Security Policy

Security, data integrity, and user custody are foundational to Scry. We appreciate responsible disclosure from security researchers and community members.

## Supported Versions

Security fixes are applied directly to the `main` branch and deployed to our active Solana Devnet and production environments.

| Component | Status |
|---|---|
| `apps/web` (Next.js frontend) | Supported on `main` |
| `apps/api` (Fastify REST + SSE API) | Supported on `main` |
| `apps/worker` (BullMQ background workers) | Supported on `main` |
| `programs/scry` (Solana Anchor program) | Supported on `main` (Devnet) |
| `packages/*` (Shared domain libraries) | Supported on `main` |

## Security Guarantees

Scry is designed around strict separation of authority:

- **Non-custodial wallets:** Users authenticate via Privy (email, Google, or Solana wallet) or Sign-In With Solana (SIWS). Scry never requests, receives, or stores user private keys or seed phrases. Every public Solana transaction requires explicit user approval.
- **Server-side secrets only:** CoinGecko Analyst API keys, AI provider keys, database credentials, object storage credentials, and Privy app secrets are strictly server-side environment variables and are never bundled into frontend code or logged.
- **Private research isolation:** Private research inquiries, drafts, and organization workspaces are strictly access-controlled offchain and are blocked from public Solana publication until explicitly approved as public by the author.
- **Deterministic cryptographic proofs:** Evidence snapshots and dossier records use canonical JSON serialization, SHA-256 digests, and Merkle roots verified directly against deterministic Solana PDAs.

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report them privately using one of the following methods:

1. **GitHub Security Advisories:** Open a private vulnerability report under the **Security** tab of this repository.
2. **Direct maintainer contact:** Contact `@OpeyemiMoses` privately on GitHub if you need an alternate channel.

When reporting an issue, please include:

- A clear description of the vulnerability and its potential impact
- Affected component(s) or file path(s)
- Step-by-step instructions or a minimal proof of concept to reproduce the issue
- Any suggested remediation, if known

## Response Timeline

- **Acknowledgment:** Within 48 hours of receiving your report
- **Initial triage:** Within 5 business days with severity assessment and next steps
- **Fix & disclosure:** We coordinate a patch and responsible disclosure timeline with the reporter once resolved

## Out of Scope

- Findings caused by running the application with intentionally exposed `.env` files
- Solana Devnet test SOL faucets or testnet-only economic scenarios
- Third-party rate limits or temporary upstream outages in CoinGecko, Solana Devnet RPC, Groq, or Privy
