import type { z } from 'zod';
import type { analystStructuredOutputSchema } from '@scry/validation';

export type AnalystStructuredOutput = z.infer<typeof analystStructuredOutputSchema>;

export interface ClaimAuditResult {
  totalClaims: number;
  verifiedClaims: number;
  unsupportedClaimsCount: number;
  invalidEvidenceIds: string[];
  auditedClaims: Array<{
    claimType: 'observed_fact' | 'derived_calculation' | 'hypothesis';
    statement: string;
    evidenceIds: string[];
    verifiedAgainstEvidence: boolean;
    reason?: string;
  }>;
}

/**
 * Verifies that every factual/calculated claim from an AI or human analyst
 * references real evidence IDs present in the frozen Evidence Snapshot.
 */
export function auditAnalystClaims(
  output: AnalystStructuredOutput,
  validEvidenceCodes: Set<string>
): ClaimAuditResult {
  const invalidSet = new Set<string>();
  let verifiedClaims = 0;
  let unsupportedClaimsCount = 0;

  const auditedClaims = output.claims.map((claim) => {
    const unknownIds = claim.evidenceIds.filter((id) => !validEvidenceCodes.has(id));
    for (const id of unknownIds) invalidSet.add(id);

    const validCited = claim.evidenceIds.filter((id) => validEvidenceCodes.has(id));
    const requiresCitation = claim.claimType === 'observed_fact' || claim.claimType === 'derived_calculation';
    const verified = requiresCitation
      ? validCited.length > 0 && unknownIds.length === 0
      : unknownIds.length === 0;

    if (verified) {
      verifiedClaims += 1;
    } else {
      unsupportedClaimsCount += 1;
    }

    return {
      claimType: claim.claimType,
      statement: claim.statement,
      evidenceIds: claim.evidenceIds,
      verifiedAgainstEvidence: verified,
      reason: verified
        ? undefined
        : unknownIds.length > 0
          ? `Cited non-existent evidence IDs: ${unknownIds.join(', ')}`
          : `Claim type '${claim.claimType}' requires at least one valid evidence ID citation`,
    };
  });

  return {
    totalClaims: auditedClaims.length,
    verifiedClaims,
    unsupportedClaimsCount,
    invalidEvidenceIds: Array.from(invalidSet),
    auditedClaims,
  };
}
