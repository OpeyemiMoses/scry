import fs from 'node:fs';
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from '@solana/web3.js';

const BPF_LOADER_UPGRADEABLE_ID = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111');
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const CHUNK_SIZE = 900;
const DELAY_MS = 280; // ~3.5 req/s stays safely below public Devnet RPC 429 rate limits

function loadKeypair(filePath) {
  const arr = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return Keypair.fromSecretKey(Uint8Array.from(arr));
}

function encodeInitializeBuffer() {
  const buf = Buffer.alloc(4);
  buf.writeUInt32LE(0, 0);
  return buf;
}

function encodeWrite(offset, chunk) {
  const buf = Buffer.alloc(4 + 4 + 8 + chunk.length);
  buf.writeUInt32LE(1, 0);
  buf.writeUInt32LE(offset, 4);
  buf.writeBigUInt64LE(BigInt(chunk.length), 8);
  chunk.copy(buf, 16);
  return buf;
}

async function rawSendTx(txBase64) {
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'sendTransaction',
      params: [txBase64, { encoding: 'base64', skipPreflight: true, maxRetries: 0 }],
    }),
  });
  return res.status;
}

async function main() {
  const conn = new Connection(RPC_URL, 'confirmed');
  const authority = loadKeypair('./keypairs/devnet-authority.json');
  const programKeypair = loadKeypair('./target/deploy/scry-keypair.json');
  const soBytes = fs.readFileSync('./target/deploy/scry.so');
  const bufferSpace = 37 + soBytes.length;

  console.log('Authority:', authority.publicKey.toBase58());
  console.log('Program ID:', programKeypair.publicKey.toBase58());
  console.log('Program size:', soBytes.length, 'bytes');

  let bufferKeypair;
  if (fs.existsSync('./keypairs/devnet-buffer.json')) {
    const candidate = loadKeypair('./keypairs/devnet-buffer.json');
    const info = await conn.getAccountInfo(candidate.publicKey, 'confirmed');
    if (info && info.owner.equals(BPF_LOADER_UPGRADEABLE_ID) && info.data.length >= bufferSpace) {
      bufferKeypair = candidate;
      console.log('Resuming existing Devnet buffer:', bufferKeypair.publicKey.toBase58());
    }
  }

  if (!bufferKeypair) {
    bufferKeypair = Keypair.generate();
    fs.writeFileSync('./keypairs/devnet-buffer.json', JSON.stringify(Array.from(bufferKeypair.secretKey)));
    const rent = await conn.getMinimumBalanceForRentExemption(bufferSpace);
    console.log('Creating fresh Devnet buffer:', bufferKeypair.publicKey.toBase58(), 'Rent:', (rent / 1e9).toFixed(4), 'SOL');
    const initTx = new Transaction().add(
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 50_000 }),
      SystemProgram.createAccount({
        fromPubkey: authority.publicKey,
        newAccountPubkey: bufferKeypair.publicKey,
        lamports: rent,
        space: bufferSpace,
        programId: BPF_LOADER_UPGRADEABLE_ID,
      }),
      new TransactionInstruction({
        programId: BPF_LOADER_UPGRADEABLE_ID,
        keys: [
          { pubkey: bufferKeypair.publicKey, isSigner: false, isWritable: true },
          { pubkey: authority.publicKey, isSigner: false, isWritable: false },
        ],
        data: encodeInitializeBuffer(),
      })
    );
    const sig = await sendAndConfirmTransaction(conn, initTx, [authority, bufferKeypair], { commitment: 'confirmed' });
    console.log('Buffer initialized:', sig);
  }

  const allChunks = [];
  for (let offset = 0; offset < soBytes.length; offset += CHUNK_SIZE) {
    allChunks.push({ offset, data: soBytes.subarray(offset, Math.min(offset + CHUNK_SIZE, soBytes.length)) });
  }

  for (let round = 1; round <= 6; round++) {
    const acct = await conn.getAccountInfo(bufferKeypair.publicKey, 'confirmed');
    if (!acct || acct.data.length < bufferSpace) {
      throw new Error('Buffer account disappeared or invalid size');
    }
    const onchainBuf = acct.data.subarray(37, 37 + soBytes.length);
    const missing = allChunks.filter((c) => !onchainBuf.subarray(c.offset, c.offset + c.data.length).equals(c.data));
    console.log(`Round ${round}: ${allChunks.length - missing.length}/${allChunks.length} chunks already onchain, ${missing.length} remaining.`);
    if (missing.length === 0) {
      console.log('100% of program bytes verified onchain in buffer:', bufferKeypair.publicKey.toBase58());
      return;
    }

    let { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
    let bhTime = Date.now();
    let rateLimited = 0;

    for (let i = 0; i < missing.length; i++) {
      if (Date.now() - bhTime > 30_000) {
        const fresh = await conn.getLatestBlockhash('confirmed');
        blockhash = fresh.blockhash;
        lastValidBlockHeight = fresh.lastValidBlockHeight;
        bhTime = Date.now();
      }
      const item = missing[i];
      const tx = new Transaction({ feePayer: authority.publicKey, blockhash, lastValidBlockHeight }).add(
        ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 35_000 }),
        new TransactionInstruction({
          programId: BPF_LOADER_UPGRADEABLE_ID,
          keys: [
            { pubkey: bufferKeypair.publicKey, isSigner: false, isWritable: true },
            { pubkey: authority.publicKey, isSigner: true, isWritable: false },
          ],
          data: encodeWrite(item.offset, item.data),
        })
      );
      tx.sign(authority);
      const status = await rawSendTx(tx.serialize().toString('base64'));
      if (status === 429) {
        rateLimited += 1;
        await new Promise((r) => setTimeout(r, 2000));
      } else {
        await new Promise((r) => setTimeout(r, DELAY_MS));
      }
      if ((i + 1) % 50 === 0 || i + 1 === missing.length) {
        console.log(`  Round ${round} sent ${i + 1}/${missing.length} (429s: ${rateLimited})`);
      }
    }

    // Wait 5s for final chunks to land before checking onchain buffer bytes
    await new Promise((r) => setTimeout(r, 5000));
  }

  throw new Error('Did not finish uploading all buffer chunks within 6 rounds');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
