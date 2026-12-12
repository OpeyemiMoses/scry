import { sha256Hex } from '@scry/shared';
import {
  getDb,
  eq,
  asc,
  evidenceSnapshots,
  evidenceRecords,
  evidenceHashes,
  evidenceMerkleRoots,
} from '@scry/database';
import { buildMerkleTree, verifyMerkleProof } from './merkle.js';

export interface SnapshotIntegrityReport {
  snapshotId: string;
  valid: boolean;
  storedMerkleRoot: string;
  recomputedMerkleRoot: string;
  merkleRootMatch: boolean;
  recordChecks: Array<{
    evidenceCode: string;
    recordId: string;
    storedHash: string;
    recomputedHash: string;
    hashMatch: boolean;
    proofValid: boolean;
    source: string;
    sourceEndpoint: string;
    retrievalTimestamp: string;
  }>;
  onchainCommitment: {
    pdaAddress: string | null;
    txSignature: string | null;
    committedAt: string | null;
  };
}

/**
 * Independently recomputes every evidence leaf SHA-256 hash from preserved canonical JSON,
 * verifies every Merkle inclusion proof, and recomputes the Merkle root.
 * Never fetches current live market data to substitute for historical evidence.
 */
export async function verifySnapshotIntegrity(snapshotId: string): Promise<SnapshotIntegrityReport> {
  const db = getDb();
  const [snapshot] = await db.select().from(evidenceSnapshots).where(eq(evidenceSnapshots.id, snapshotId));
  if (!snapshot) {
    throw new Error(`Evidence snapshot '${snapshotId}' not found`);
  }

  const [rootRow] = await db.select().from(evidenceMerkleRoots).where(eq(evidenceMerkleRoots.snapshotId, snapshotId));
  const records = await db
    .select()
    .from(evidenceRecords)
    .where(eq(evidenceRecords.snapshotId, snapshotId))
    .orderBy(asc(evidenceRecords.evidenceCode));

  const hashes = await Promise.all(
    records.map(async (rec) => {
      const [h] = await db.select().from(evidenceHashes).where(eq(evidenceHashes.evidenceRecordId, rec.id));
      return h ?? null;
    })
  );

  const recomputedLeaves: string[] = [];
  const recordChecks = records.map((rec, i) => {
    const recomputedHash = sha256Hex(Buffer.from(rec.canonicalJson, 'utf8'));
    recomputedLeaves.push(recomputedHash);
    const hashMatch = recomputedHash === rec.contentHash;
    const storedProof = hashes[i]?.merkleProof ?? [];
    const proofValid = verifyMerkleProof(recomputedHash, storedProof, snapshot.merkleRoot);
    return {
      evidenceCode: rec.evidenceCode,
      recordId: rec.id,
      storedHash: rec.contentHash,
      recomputedHash,
      hashMatch,
      proofValid,
      source: rec.source,
      sourceEndpoint: rec.sourceEndpoint,
      retrievalTimestamp: rec.retrievalTimestamp.toISOString(),
    };
  });

  const tree = buildMerkleTree(recomputedLeaves);
  const merkleRootMatch = tree.root === snapshot.merkleRoot;
  const allValid = merkleRootMatch && recordChecks.every((c) => c.hashMatch && c.proofValid);

  return {
    snapshotId,
    valid: allValid,
    storedMerkleRoot: snapshot.merkleRoot,
    recomputedMerkleRoot: tree.root,
    merkleRootMatch,
    recordChecks,
    onchainCommitment: {
      pdaAddress: rootRow?.onchainAddress ?? null,
      txSignature: rootRow?.txSignature ?? null,
      committedAt: rootRow?.committedAt ? rootRow.committedAt.toISOString() : null,
    },
  };
}
