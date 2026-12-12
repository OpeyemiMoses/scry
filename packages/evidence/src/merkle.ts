import { sha256Hex } from '@scry/shared';

export interface MerkleProofNode {
  hash: string;
  position: 'left' | 'right';
}

export interface MerkleTreeResult {
  root: string;
  leaves: string[];
  depth: number;
  proofs: MerkleProofNode[][];
}

function hashPair(leftHex: string, rightHex: string): string {
  const combined = Buffer.concat([Buffer.from(leftHex, 'hex'), Buffer.from(rightHex, 'hex')]);
  return sha256Hex(combined);
}

/**
 * Deterministic SHA-256 Merkle tree over ordered 32-byte hex leaf hashes.
 * Odd levels duplicate the rightmost node (Bitcoin/Solana convention).
 */
export function buildMerkleTree(leafHashes: string[]): MerkleTreeResult {
  if (leafHashes.length === 0) {
    throw new Error('Cannot build Merkle tree with zero leaves');
  }
  const layers: string[][] = [leafHashes.slice()];
  while (layers[layers.length - 1]!.length > 1) {
    const current = layers[layers.length - 1]!;
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i]!;
      const right = current[i + 1] ?? left;
      next.push(hashPair(left, right));
    }
    layers.push(next);
  }

  const root = layers[layers.length - 1]![0]!;
  const depth = layers.length - 1;
  const proofs: MerkleProofNode[][] = leafHashes.map((_, leafIdx) => {
    const proof: MerkleProofNode[] = [];
    let idx = leafIdx;
    for (let level = 0; level < layers.length - 1; level++) {
      const layer = layers[level]!;
      const isRight = idx % 2 === 1;
      const siblingIdx = isRight ? idx - 1 : idx + 1;
      const sibling = layer[siblingIdx] ?? layer[idx]!;
      proof.push({
        hash: sibling,
        position: isRight ? 'left' : 'right',
      });
      idx = Math.floor(idx / 2);
    }
    return proof;
  });

  return { root, leaves: leafHashes, depth, proofs };
}

export function verifyMerkleProof(leafHash: string, proof: MerkleProofNode[], expectedRoot: string): boolean {
  let computed = leafHash;
  for (const node of proof) {
    computed = node.position === 'left' ? hashPair(node.hash, computed) : hashPair(computed, node.hash);
  }
  return computed === expectedRoot;
}
