# Solana Onchain Commitment Architecture

- **Framework:** Anchor 0.31.1 (`programs/scry/src/lib.rs`)
- **Network:** Solana Devnet (`SOLANA_NETWORK=devnet`, clearly surfaced in every API response and explorer link).
- **Immutability Guarantee:** `register_dossier` creates both the `DossierAccount` PDA and `DossierVersionAccount` (v1). Subsequent corrections call `register_dossier_version` (v2, v3, ...), creating new append-only version PDAs linked via `previous_content_hash` — published v1 commitments can never be overwritten.
- **Privacy Guard:** Private and organization-scoped dossiers/forecasts are blocked at the API boundary from public onchain publication until visibility is explicitly changed to `public`.
- **Independent Verification:** `GET /api/v1/dossiers/:id/verify` recomputes every offchain SHA-256 leaf hash, verifies every Merkle proof, recomputes the canonical dossier hash, fetches the live Solana Devnet PDA account via RPC, checks the Anchor account discriminator & owner program ID, and compares every 32-byte hash.
