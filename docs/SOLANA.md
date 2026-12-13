# Solana Onchain Commitment Architecture

- **Framework:** Anchor 0.31.1 (`programs/scry/src/lib.rs`, compiled to `sBPFv3` / `e_flags: 0x3` via Anza `platform-tools v1.58`)
- **Network:** Solana Devnet (`SOLANA_NETWORK=devnet`, clearly surfaced in every API response and explorer link).
- **Live Devnet Program ID:** `CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF` ([Explorer](https://explorer.solana.com/address/CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF?cluster=devnet))
- **ProgramData Account:** `HujepqYJxtG2xTMxrV7Ng7JP3dY884DbcMXhZMWqPNMF` (Upgraded at slot `532769904`, tx `3SHyhnTpSrGYzQqcVNRXrWa2XFxPmWnT1hTDNtTB3FumbjVLAm8xRjpMU1myA9vkZ3ddDHc3DqmV12QXuCfzspMA`)
- **ProtocolConfig PDA:** `Efe44rDabB4j9ikHs2mXHHeehE6c5M3Kr4o8HzNNimQZ` (`seeds = ["protocol_config"]`) storing `admin`, `evaluator_authority`, `credential_issuer`, `dispute_reviewer`, and `bounty_escrow_enabled`.
- **Protocol Authority & Timing Safeguards:**
  - `commit_outcome` requires the configured `evaluator_authority` signer and verifies `clock.unix_timestamp >= forecast.resolution_timestamp` so no external wallet can prematurely resolve or spoof a forecast outcome.
  - `resolve_dispute` requires the configured `dispute_reviewer` signer and validates the deterministic `["dispute", record_id_hash, challenger]` PDA seeds.
  - `register_credential` requires the configured `credential_issuer` signer so wallets cannot self-mint reputation credentials.
  - Native SOL `bounty_vault` escrow enforces the `bounty_escrow_enabled` circuit breaker on `fund_bounty` and `release_bounty`, enforces rent-exempt minimum deposits, blocks funding after deadline or above `reward_lamports`, verifies vault solvency before payout, and always keeps `refund_bounty` open after deadline even when escrow is paused.
- **Immutability Guarantee:** `register_dossier` creates both the `DossierAccount` PDA and `DossierVersionAccount` (v1). Subsequent corrections call `register_dossier_version` (v2, v3, ...), creating new append-only version PDAs linked via `previous_content_hash`. Published v1 commitments can never be overwritten.
- **Privacy Guard:** Private and organization-scoped dossiers/forecasts are blocked at the API boundary from public onchain publication until visibility is explicitly changed to `public`.
- **Independent Verification:** `GET /api/v1/dossiers/:id/verify` recomputes every offchain SHA-256 leaf hash, verifies every Merkle proof, recomputes the canonical dossier hash, fetches the live Solana Devnet PDA account via RPC, checks the Anchor account discriminator & owner program ID, and compares every 32-byte hash.
