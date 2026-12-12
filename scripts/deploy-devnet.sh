#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"
RPC_URL="${SOLANA_RPC_URL:-https://api.devnet.solana.com}"
AUTH_KEYPAIR="./keypairs/devnet-authority.json"
PROG_KEYPAIR="./target/deploy/scry-keypair.json"
SO_FILE="./target/deploy/scry.so"

AUTH_PUBKEY=$(solana-keygen pubkey "$AUTH_KEYPAIR")
PROG_ID=$(solana-keygen pubkey "$PROG_KEYPAIR")

echo "Authority wallet: $AUTH_PUBKEY"
echo "Scry Program ID:  $PROG_ID"
echo "Checking Devnet SOL balance..."
solana balance "$AUTH_PUBKEY" --url "$RPC_URL"

echo "Deploying $SO_FILE to Solana Devnet..."
solana program deploy "$SO_FILE" \
  --program-id "$PROG_KEYPAIR" \
  --keypair "$AUTH_KEYPAIR" \
  --url "$RPC_URL"

echo "Verifying program account on Solana Devnet..."
solana program show "$PROG_ID" --url "$RPC_URL"

echo "Running live Solana Devnet E2E test suite..."
SOLANA_RPC_URL="$RPC_URL" SOLANA_NETWORK=devnet pnpm vitest run tests/integration/solana-devnet.test.ts
