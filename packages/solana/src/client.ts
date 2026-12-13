import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from '@solana/web3.js';
import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { BlockchainError, loadEnv, optionalEnv, sha256Bytes } from '@scry/shared';

export type SolanaNetwork = 'devnet' | 'mainnet-beta';

export function getSolanaConfig(): {
  network: SolanaNetwork;
  rpcUrl: string;
  programId: PublicKey;
} {
  loadEnv();
  const network = (optionalEnv('SOLANA_NETWORK', 'devnet') as SolanaNetwork);
  const rpcUrl = optionalEnv(
    'SOLANA_RPC_URL',
    network === 'mainnet-beta' ? 'https://api.mainnet-beta.solana.com' : 'https://api.devnet.solana.com'
  );
  const programIdStr = optionalEnv('SOLANA_PROGRAM_ID', 'CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF');
  return {
    network,
    rpcUrl,
    programId: new PublicKey(programIdStr),
  };
}

export function getExplorerTxUrl(signature: string, network: SolanaNetwork = 'devnet'): string {
  return network === 'mainnet-beta'
    ? `https://explorer.solana.com/tx/${signature}`
    : `https://explorer.solana.com/tx/${signature}?cluster=${network}`;
}

export function getExplorerAddressUrl(address: string, network: SolanaNetwork = 'devnet'): string {
  return network === 'mainnet-beta'
    ? `https://explorer.solana.com/address/${address}`
    : `https://explorer.solana.com/address/${address}?cluster=${network}`;
}

/**
 * Computes Anchor's 8-byte instruction discriminator: sha256("global:<snake_case_name>")[0..8]
 */
export function anchorInstructionDiscriminator(name: string): Buffer {
  return crypto.createHash('sha256').update(`global:${name}`).digest().subarray(0, 8);
}

/**
 * Computes Anchor's 8-byte account discriminator: sha256("account:<AccountStructName>")[0..8]
 */
export function anchorAccountDiscriminator(accountName: string): Buffer {
  return crypto.createHash('sha256').update(`account:${accountName}`).digest().subarray(0, 8);
}

export function idToHash32(id: string): Buffer {
  return sha256Bytes(Buffer.from(id, 'utf8'));
}

export function hexToBytes32(hex: string): Buffer {
  const clean = hex.replace(/^0x/, '');
  const buf = Buffer.from(clean, 'hex');
  if (buf.length !== 32) {
    throw new BlockchainError(`Expected 32-byte hex hash, got ${buf.length} bytes`);
  }
  return buf;
}

function u16LE(v: number): Buffer {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v, 0);
  return b;
}

function u32LE(v: number): Buffer {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v, 0);
  return b;
}

function u64LE(v: bigint | number): Buffer {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(v), 0);
  return b;
}

function i64LE(v: bigint | number): Buffer {
  const b = Buffer.alloc(8);
  b.writeBigInt64LE(BigInt(v), 0);
  return b;
}

// ============================= PDA DERIVATIONS =============================

export function deriveProtocolConfigPda(programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('protocol_config')], programId);
}

export function deriveResearcherPda(wallet: PublicKey, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('researcher'), wallet.toBuffer()], programId);
}

export function deriveEvidenceRootPda(snapshotId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('evidence'), idToHash32(snapshotId)], programId);
}

export function deriveDossierPda(dossierId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('dossier'), idToHash32(dossierId)], programId);
}

export function deriveDossierVersionPda(
  dossierId: string,
  version: number,
  programId = getSolanaConfig().programId
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('dossier_version'), idToHash32(dossierId), u32LE(version)],
    programId
  );
}

export function deriveForecastPda(forecastId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('forecast'), idToHash32(forecastId)], programId);
}

export function deriveOutcomePda(forecastId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('outcome'), idToHash32(forecastId)], programId);
}

export function deriveCredentialPda(
  researcherWallet: PublicKey,
  credentialId: string,
  programId = getSolanaConfig().programId
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('credential'), researcherWallet.toBuffer(), idToHash32(credentialId)],
    programId
  );
}

export function deriveDisputePda(
  recordId: string,
  challengerWallet: PublicKey,
  programId = getSolanaConfig().programId
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('dispute'), idToHash32(recordId), challengerWallet.toBuffer()],
    programId
  );
}

export function deriveBountyPda(bountyId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('bounty'), idToHash32(bountyId)], programId);
}

export function deriveBountyVaultPda(bountyId: string, programId = getSolanaConfig().programId): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([Buffer.from('bounty_vault'), idToHash32(bountyId)], programId);
}

export function deriveSubscriptionPda(
  subscriber: PublicKey,
  creator: PublicKey,
  nonce: bigint | number,
  programId = getSolanaConfig().programId
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('subscription'), subscriber.toBuffer(), creator.toBuffer(), u64LE(nonce)],
    programId
  );
}

// ============================= WALLET SIGNATURE VERIFICATION =============================

export function verifySolanaWalletSignature(params: {
  walletAddress: string;
  message: string;
  signature: string;
}): boolean {
  try {
    const pubkey = new PublicKey(params.walletAddress);
    const messageBytes = new TextEncoder().encode(params.message);
    let sigBytes: Uint8Array;
    if (/^[0-9a-fA-F]{128}$/.test(params.signature)) {
      sigBytes = Buffer.from(params.signature, 'hex');
    } else if (params.signature.includes('=') || params.signature.includes('+') || params.signature.includes('/')) {
      sigBytes = Buffer.from(params.signature, 'base64');
    } else {
      sigBytes = bs58.decode(params.signature);
    }
    if (sigBytes.length !== 64) return false;
    return nacl.sign.detached.verify(messageBytes, sigBytes, pubkey.toBytes());
  } catch {
    return false;
  }
}

// ============================= INSTRUCTION BUILDERS =============================

export function buildInitializeProtocolIx(params: {
  admin: PublicKey;
  evaluatorAuthority: PublicKey;
  reviewerAuthority: PublicKey;
  credentialIssuer: PublicKey;
  bountyEscrowEnabled: boolean;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveProtocolConfigPda(programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('initialize_protocol'),
    params.evaluatorAuthority.toBuffer(),
    params.reviewerAuthority.toBuffer(),
    params.credentialIssuer.toBuffer(),
    Buffer.from([params.bountyEscrowEnabled ? 1 : 0]),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.admin, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildUpdateProtocolConfigIx(params: {
  admin: PublicKey;
  newAdmin: PublicKey;
  evaluatorAuthority: PublicKey;
  reviewerAuthority: PublicKey;
  credentialIssuer: PublicKey;
  bountyEscrowEnabled: boolean;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveProtocolConfigPda(programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('update_protocol_config'),
    params.newAdmin.toBuffer(),
    params.evaluatorAuthority.toBuffer(),
    params.reviewerAuthority.toBuffer(),
    params.credentialIssuer.toBuffer(),
    Buffer.from([params.bountyEscrowEnabled ? 1 : 0]),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.admin, isSigner: true, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildInitializeResearcherIx(params: {
  authority: PublicKey;
  profileHashHex: string;
  handleHashHex: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveResearcherPda(params.authority, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('initialize_researcher'),
    hexToBytes32(params.profileHashHex),
    hexToBytes32(params.handleHashHex),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildCommitEvidenceRootIx(params: {
  author: PublicKey;
  snapshotId: string;
  merkleRootHex: string;
  leafCount: number;
  schemaVersion?: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const snapshotIdHash = idToHash32(params.snapshotId);
  const [pda] = deriveEvidenceRootPda(params.snapshotId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('commit_evidence_root'),
    snapshotIdHash,
    hexToBytes32(params.merkleRootHex),
    u32LE(params.leafCount),
    u16LE(params.schemaVersion ?? 1),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.author, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildRegisterDossierIx(params: {
  author: PublicKey;
  dossierId: string;
  recordType?: number;
  evidenceRootHashHex: string;
  contentHashHex: string;
  schemaVersion?: number;
  visibility?: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; versionPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const dossierIdHash = idToHash32(params.dossierId);
  const [pda] = deriveDossierPda(params.dossierId, programId);
  const [versionPda] = deriveDossierVersionPda(params.dossierId, 1, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('register_dossier'),
    dossierIdHash,
    Buffer.from([params.recordType ?? 0]),
    hexToBytes32(params.evidenceRootHashHex),
    hexToBytes32(params.contentHashHex),
    u16LE(params.schemaVersion ?? 1),
    Buffer.from([params.visibility ?? 0]),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: versionPda, isSigner: false, isWritable: true },
      { pubkey: params.author, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, versionPda };
}

export function buildRegisterDossierVersionIx(params: {
  author: PublicKey;
  dossierId: string;
  newVersion: number;
  newContentHashHex: string;
  newEvidenceRootHashHex: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; versionPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const dossierIdHash = idToHash32(params.dossierId);
  const [pda] = deriveDossierPda(params.dossierId, programId);
  const [versionPda] = deriveDossierVersionPda(params.dossierId, params.newVersion, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('register_dossier_version'),
    dossierIdHash,
    u32LE(params.newVersion),
    hexToBytes32(params.newContentHashHex),
    hexToBytes32(params.newEvidenceRootHashHex),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: versionPda, isSigner: false, isWritable: true },
      { pubkey: params.author, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, versionPda };
}

export function buildRegisterForecastIx(params: {
  author: PublicKey;
  forecastId: string;
  subjectHashHex: string;
  forecastTypeCode: number;
  contentHashHex: string;
  evidenceRootHashHex: string;
  resolutionConditionHashHex: string;
  resolutionTimestamp: number;
  schemaVersion?: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveForecastPda(params.forecastId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('register_forecast'),
    idToHash32(params.forecastId),
    hexToBytes32(params.subjectHashHex),
    Buffer.from([params.forecastTypeCode]),
    hexToBytes32(params.contentHashHex),
    hexToBytes32(params.evidenceRootHashHex),
    hexToBytes32(params.resolutionConditionHashHex),
    i64LE(params.resolutionTimestamp),
    u16LE(params.schemaVersion ?? 1),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.author, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildCommitOutcomeIx(params: {
  evaluator: PublicKey;
  forecastId: string;
  outcomeHashHex: string;
  evidenceReferenceHashHex: string;
  evaluatorVersion?: number;
  resultCategoryCode: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; forecastPda: PublicKey; protocolConfigPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [protocolConfigPda] = deriveProtocolConfigPda(programId);
  const [forecastPda] = deriveForecastPda(params.forecastId, programId);
  const [pda] = deriveOutcomePda(params.forecastId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('commit_outcome'),
    idToHash32(params.forecastId),
    hexToBytes32(params.outcomeHashHex),
    hexToBytes32(params.evidenceReferenceHashHex),
    u16LE(params.evaluatorVersion ?? 1),
    Buffer.from([params.resultCategoryCode]),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: protocolConfigPda, isSigner: false, isWritable: false },
      { pubkey: forecastPda, isSigner: false, isWritable: true },
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.evaluator, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, forecastPda, protocolConfigPda };
}

export function buildRegisterCredentialIx(params: {
  issuer: PublicKey;
  researcher: PublicKey;
  credentialId: string;
  credentialTypeCode: number;
  metadataHashHex: string;
  scoreBps: number;
  sampleSize: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [protocolConfigPda] = deriveProtocolConfigPda(programId);
  const [pda] = deriveCredentialPda(params.researcher, params.credentialId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('register_credential'),
    idToHash32(params.credentialId),
    Buffer.from([params.credentialTypeCode]),
    hexToBytes32(params.metadataHashHex),
    u32LE(params.scoreBps),
    u32LE(params.sampleSize),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: protocolConfigPda, isSigner: false, isWritable: false },
      { pubkey: params.researcher, isSigner: false, isWritable: false },
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.issuer, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildResolveDisputeIx(params: {
  reviewer: PublicKey;
  recordId: string;
  challenger: PublicKey;
  statusCode: 1 | 2;
  resolutionHashHex: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [protocolConfigPda] = deriveProtocolConfigPda(programId);
  const [pda] = deriveDisputePda(params.recordId, params.challenger, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('resolve_dispute'),
    Buffer.from([params.statusCode]),
    hexToBytes32(params.resolutionHashHex),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: protocolConfigPda, isSigner: false, isWritable: false },
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.reviewer, isSigner: true, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildOpenDisputeIx(params: {
  challenger: PublicKey;
  recordId: string;
  recordTypeCode: number;
  reasonHashHex: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveDisputePda(params.recordId, params.challenger, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('open_dispute'),
    idToHash32(params.recordId),
    Buffer.from([params.recordTypeCode]),
    hexToBytes32(params.reasonHashHex),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: params.challenger, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda };
}

export function buildCreateBountyIx(params: {
  creator: PublicKey;
  bountyId: string;
  specHashHex: string;
  rewardLamports: bigint;
  deadlineTimestamp: number;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; vaultPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveBountyPda(params.bountyId, programId);
  const [vaultPda] = deriveBountyVaultPda(params.bountyId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('create_bounty'),
    idToHash32(params.bountyId),
    hexToBytes32(params.specHashHex),
    u64LE(params.rewardLamports),
    i64LE(params.deadlineTimestamp),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, vaultPda };
}

export function buildFundBountyIx(params: {
  funder: PublicKey;
  bountyId: string;
  amountLamports: bigint;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; vaultPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [protocolConfigPda] = deriveProtocolConfigPda(programId);
  const [pda] = deriveBountyPda(params.bountyId, programId);
  const [vaultPda] = deriveBountyVaultPda(params.bountyId, programId);
  const data = Buffer.concat([
    anchorInstructionDiscriminator('fund_bounty'),
    u64LE(params.amountLamports),
  ]);
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: protocolConfigPda, isSigner: false, isWritable: false },
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.funder, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, vaultPda };
}

export function buildReleaseBountyIx(params: {
  creator: PublicKey;
  recipient: PublicKey;
  bountyId: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; vaultPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [protocolConfigPda] = deriveProtocolConfigPda(programId);
  const [pda] = deriveBountyPda(params.bountyId, programId);
  const [vaultPda] = deriveBountyVaultPda(params.bountyId, programId);
  const data = anchorInstructionDiscriminator('release_bounty');
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: protocolConfigPda, isSigner: false, isWritable: false },
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.recipient, isSigner: false, isWritable: true },
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, vaultPda };
}

export function buildRefundBountyIx(params: {
  creator: PublicKey;
  bountyId: string;
  programId?: PublicKey;
}): { instruction: TransactionInstruction; pda: PublicKey; vaultPda: PublicKey } {
  const programId = params.programId ?? getSolanaConfig().programId;
  const [pda] = deriveBountyPda(params.bountyId, programId);
  const [vaultPda] = deriveBountyVaultPda(params.bountyId, programId);
  const data = anchorInstructionDiscriminator('refund_bounty');
  const instruction = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: pda, isSigner: false, isWritable: true },
      { pubkey: vaultPda, isSigner: false, isWritable: true },
      { pubkey: params.creator, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { instruction, pda, vaultPda };
}

// ============================= LIVE RPC CLIENT & VERIFIER =============================

export class SolanaCommitmentClient {
  public readonly connection: Connection;
  public readonly network: SolanaNetwork;
  public readonly programId: PublicKey;

  constructor(config?: { network?: SolanaNetwork; rpcUrl?: string; programId?: string }) {
    const defaults = getSolanaConfig();
    this.network = config?.network ?? defaults.network;
    this.connection = new Connection(config?.rpcUrl ?? defaults.rpcUrl, 'confirmed');
    this.programId = config?.programId ? new PublicKey(config.programId) : defaults.programId;
  }

  public loadAuthorityKeypair(): Keypair {
    loadEnv();
    const rawJson = optionalEnv('SOLANA_AUTHORITY_KEYPAIR_JSON', '');
    if (rawJson.trim()) {
      const parsed = JSON.parse(rawJson) as number[];
      return Keypair.fromSecretKey(Uint8Array.from(parsed));
    }
    const keyPath = optionalEnv('SOLANA_AUTHORITY_KEYPAIR_PATH', './keypairs/devnet-authority.json');
    let resolved = keyPath;
    if (!fs.existsSync(resolved)) {
      resolved = path.resolve(process.cwd(), '../../', keyPath);
    }
    if (!fs.existsSync(resolved)) {
      throw new BlockchainError(`Solana authority keypair not found at ${keyPath}`);
    }
    const raw = JSON.parse(fs.readFileSync(resolved, 'utf8')) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(raw));
  }

  public async buildUnsignedTransaction(
    feePayer: PublicKey,
    instructions: TransactionInstruction[]
  ): Promise<{ serializedBase64: string; blockhash: string; lastValidBlockHeight: number }> {
    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash('confirmed');
    const tx = new Transaction({ feePayer, blockhash, lastValidBlockHeight });
    tx.add(...instructions);
    const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
    return {
      serializedBase64: serialized.toString('base64'),
      blockhash,
      lastValidBlockHeight,
    };
  }

  public async sendWithKeypair(signer: Keypair, instructions: TransactionInstruction[]): Promise<{
    signature: string;
    slot: number;
    explorerUrl: string;
  }> {
    const tx = new Transaction().add(...instructions);
    const signature = await sendAndConfirmTransaction(this.connection, tx, [signer], {
      commitment: 'confirmed',
    });
    const status = await this.connection.getSignatureStatus(signature, { searchTransactionHistory: true });
    return {
      signature,
      slot: status.value?.slot ?? 0,
      explorerUrl: getExplorerTxUrl(signature, this.network),
    };
  }

  public async fetchProtocolConfigOnchain() {
    const [pda] = deriveProtocolConfigPda(this.programId);
    const info = await this.connection.getAccountInfo(pda, 'confirmed');
    if (!info) return null;
    const data = info.data;
    const expectedDisc = anchorAccountDiscriminator('ProtocolConfig');
    if (!data.subarray(0, 8).equals(expectedDisc)) {
      throw new BlockchainError('Invalid ProtocolConfig discriminator');
    }
    let offset = 8;
    const admin = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const evaluatorAuthority = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const reviewerAuthority = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const credentialIssuer = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const bountyEscrowEnabled = data.readUInt8(offset) === 1; offset += 1;
    const schemaVersion = data.readUInt16LE(offset); offset += 2;
    const createdAt = Number(data.readBigInt64LE(offset)); offset += 8;
    const updatedAt = Number(data.readBigInt64LE(offset));
    return {
      pda: pda.toBase58(),
      explorerUrl: getExplorerAddressUrl(pda.toBase58(), this.network),
      admin,
      evaluatorAuthority,
      reviewerAuthority,
      credentialIssuer,
      bountyEscrowEnabled,
      schemaVersion,
      createdAt: new Date(createdAt * 1000).toISOString(),
      updatedAt: new Date(updatedAt * 1000).toISOString(),
    };
  }

  public async fetchDossierOnchain(dossierId: string) {
    const [pda] = deriveDossierPda(dossierId, this.programId);
    const info = await this.connection.getAccountInfo(pda, 'confirmed');
    if (!info) return null;
    if (!info.owner.equals(this.programId)) {
      throw new BlockchainError(`Account ${pda.toBase58()} is not owned by Scry program`);
    }
    const data = info.data;
    const expectedDisc = anchorAccountDiscriminator('DossierAccount');
    if (!data.subarray(0, 8).equals(expectedDisc)) {
      throw new BlockchainError('Invalid DossierAccount discriminator');
    }
    let offset = 8;
    const dossierIdHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const author = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const recordType = data.readUInt8(offset); offset += 1;
    const latestVersion = data.readUInt32LE(offset); offset += 4;
    const evidenceRootHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const contentHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const schemaVersion = data.readUInt16LE(offset); offset += 2;
    const visibility = data.readUInt8(offset); offset += 1;
    const createdAt = Number(data.readBigInt64LE(offset)); offset += 8;
    const updatedAt = Number(data.readBigInt64LE(offset)); offset += 8;

    return {
      pda: pda.toBase58(),
      explorerUrl: getExplorerAddressUrl(pda.toBase58(), this.network),
      dossierIdHash,
      author,
      recordType,
      latestVersion,
      evidenceRootHash,
      contentHash,
      schemaVersion,
      visibility,
      createdAt: new Date(createdAt * 1000).toISOString(),
      updatedAt: new Date(updatedAt * 1000).toISOString(),
    };
  }

  public async fetchEvidenceRootOnchain(snapshotId: string) {
    const [pda] = deriveEvidenceRootPda(snapshotId, this.programId);
    const info = await this.connection.getAccountInfo(pda, 'confirmed');
    if (!info) return null;
    const data = info.data;
    const expectedDisc = anchorAccountDiscriminator('EvidenceRootAccount');
    if (!data.subarray(0, 8).equals(expectedDisc)) {
      throw new BlockchainError('Invalid EvidenceRootAccount discriminator');
    }
    let offset = 8;
    const snapshotIdHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const author = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const merkleRoot = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const leafCount = data.readUInt32LE(offset); offset += 4;
    const schemaVersion = data.readUInt16LE(offset); offset += 2;
    const createdAt = Number(data.readBigInt64LE(offset));
    return {
      pda: pda.toBase58(),
      explorerUrl: getExplorerAddressUrl(pda.toBase58(), this.network),
      snapshotIdHash,
      author,
      merkleRoot,
      leafCount,
      schemaVersion,
      createdAt: new Date(createdAt * 1000).toISOString(),
    };
  }

  public async fetchOutcomeOnchain(forecastId: string) {
    const [pda] = deriveOutcomePda(forecastId, this.programId);
    const info = await this.connection.getAccountInfo(pda, 'confirmed');
    if (!info) return null;
    const data = info.data;
    const expectedDisc = anchorAccountDiscriminator('OutcomeAccount');
    if (!data.subarray(0, 8).equals(expectedDisc)) {
      throw new BlockchainError('Invalid OutcomeAccount discriminator');
    }
    let offset = 8;
    const forecastIdHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const outcomeHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const evidenceReferenceHash = data.subarray(offset, offset + 32).toString('hex'); offset += 32;
    const evaluatorVersion = data.readUInt16LE(offset); offset += 2;
    const resultCategory = data.readUInt8(offset); offset += 1;
    const evaluator = new PublicKey(data.subarray(offset, offset + 32)).toBase58(); offset += 32;
    const resolvedAt = Number(data.readBigInt64LE(offset));
    return {
      pda: pda.toBase58(),
      explorerUrl: getExplorerAddressUrl(pda.toBase58(), this.network),
      forecastIdHash,
      outcomeHash,
      evidenceReferenceHash,
      evaluatorVersion,
      resultCategory,
      evaluator,
      resolvedAt: new Date(resolvedAt * 1000).toISOString(),
    };
  }
}

export const FORECAST_TYPE_CODES: Record<string, number> = {
  absolute_price: 0,
  percentage_return: 1,
  relative_performance: 2,
  volatility: 3,
  liquidity: 4,
  market_cap: 5,
  market_event: 6,
  protocol_event: 7,
  asset_ranking: 8,
  time_bound_thesis: 9,
  risk_forecast: 10,
};

export const OUTCOME_RESULT_CODES: Record<string, number> = {
  correct: 0,
  incorrect: 1,
  partially_correct: 2,
  expired: 3,
  invalidated: 4,
  inconclusive: 5,
  disputed: 6,
  unresolvable: 7,
};
