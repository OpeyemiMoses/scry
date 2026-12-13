'use client';

import { use, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ScryMascot } from '@scry/ui';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { SkeletonCard } from '@/components/ScrySkeleton';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { PublishDossierBanner } from '@/components/PublishDossierBanner';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { SOLANA_NETWORK } from '@/lib/api';

interface VerifyPayload {
  verified: boolean;
  dossierId: string;
  authorUserId?: string;
  visibility?: string;
  checks: Record<string, boolean>;
  hashes?: {
    storedContentHash?: string | null;
    recomputedContentHash?: string | null;
    storedEvidenceRoot?: string | null;
    recomputedEvidenceRoot?: string | null;
  };
  solana?: {
    network?: string;
    programId?: string;
    onchainDossier?: {
      pda?: string;
      explorerUrl?: string;
      author?: string;
      createdAt?: string;
    } | null;
    commitments?: Array<{
      pdaAddress?: string;
      txSignature?: string;
      explorerTxUrl?: string;
      explorerPdaUrl?: string;
    }>;
  };
  offchain?: {
    contentHash?: string;
    evidenceRootHash?: string;
    versionNumber?: number;
  };
  onchain?: {
    pda?: string;
    txSignature?: string;
    network?: string;
    explorerUrl?: string;
  } | null;
}

interface ReconstructPayload {
  dossier?: { title?: string; primaryQuestion?: string; verdict?: string; confidence?: number };
  analystSubmissions?: Array<{ role: string; conclusion: string; confidence: number }>;
}

const CHECK_LABELS: Record<string, string> = {
  offchainIntegrity: 'Document Integrity Matched',
  offchainCanonicalHashMatch: 'Document Integrity Matched',
  evidenceIntegrity: 'Preserved Market Evidence Valid',
  evidenceMerkleIntegrityValid: 'Preserved Market Evidence Valid',
  onchainCommitmentFound: 'Solana Public Record Confirmed',
  onchainAccountFound: 'Solana Public Record Confirmed',
  contentHashMatch: 'Published Text Unaltered',
  onchainContentHashMatch: 'Published Text Unaltered',
  evidenceRootMatch: 'Evidence Snapshot Unaltered',
  onchainEvidenceRootMatch: 'Evidence Snapshot Unaltered',
};

export default function VerifyDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useScryAuth();
  const [verify, setVerify] = useState<VerifyPayload | null>(null);
  const [recon, setRecon] = useState<ReconstructPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showProofDetails, setShowProofDetails] = useState(false);

  const loadVerification = async () => {
    const [vRes, rRes] = await Promise.all([
      clientApiFetch<VerifyPayload>(`/api/v1/dossiers/${encodeURIComponent(id)}/verify`),
      clientApiFetch<ReconstructPayload>(`/api/v1/dossiers/${encodeURIComponent(id)}/reconstruct`),
    ]);
    if (vRes.ok && vRes.data) {
      setVerify(vRes.data);
      setError(null);
    } else {
      setError(vRes.error?.message || 'Unable to locate this verification record.');
    }
    if (rRes.ok && rRes.data) setRecon(rRes.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadVerification();
  }, [id]);

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <div className="space-y-6">
            <SkeletonCard lines={4} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SkeletonCard lines={3} />
              <SkeletonCard lines={3} />
            </div>
          </div>
        ) : error || !verify ? (
          <StatePanel
            mascotState="caution"
            title="Verification record not found"
            description={error || 'No public research record matches this reference.'}
            action={
              <ScryButton href="/dossiers" variant="primary" size="sm">
                <span>Browse Verified Dossiers</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            <div className="rounded-[26px] border border-[#D4E9DA] bg-white p-6 sm:p-8 shadow-[0_20px_56px_rgba(13,59,34,0.06)]">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-5">
                  <ScryMascot
                    state={verify.verified ? 'verified' : 'caution'}
                    goggles
                    size={112}
                    showGroundTrack={false}
                  />
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Independent Record Check</span>
                    </div>
                    <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[#0D3B22] sm:text-[30px]">
                      {verify.verified
                        ? 'Verified Authentic Record'
                        : 'Pending Public Confirmation'}
                    </h1>
                    <p className="mt-1 text-[13.5px] text-[#556B5E]">
                      {recon?.dossier?.title || 'Published market research dossier'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <ScryButton href={`/dossiers/${verify.dossierId}`} variant="secondary" size="sm">
                    <span>Read Full Dossier</span>
                  </ScryButton>
                  {(verify.solana?.onchainDossier?.pda || verify.solana?.commitments?.[0]?.explorerTxUrl || verify.onchain?.pda) && (
                    <a
                      href={
                        verify.solana?.commitments?.[0]?.explorerTxUrl ||
                        verify.solana?.onchainDossier?.explorerUrl ||
                        verify.onchain?.explorerUrl ||
                        `https://explorer.solana.com/address/${verify.solana?.onchainDossier?.pda || verify.onchain?.pda}?cluster=${SOLANA_NETWORK}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-[14px] bg-[#0D3B22] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#16A34A]"
                    >
                      <span>View on Solana Explorer</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(verify.checks || {}).map(([key, passed]) => (
                  <div
                    key={key}
                    className={`flex items-center justify-between rounded-[14px] border px-4 py-3 ${
                      passed
                        ? 'border-[#C6E8CF] bg-[#F4FBF6] text-[#0D3B22]'
                        : 'border-[#EBC5C3] bg-[#FDEEEE] text-[#B63B37]'
                    }`}
                  >
                    <span className="text-[12.5px] font-semibold">
                      {CHECK_LABELS[key] || key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-[#D66C68]" />
                    )}
                  </div>
                ))}
              </div>

              {!verify.verified && user && (!verify.authorUserId || verify.authorUserId === user.id) && (
                <div className="mt-6">
                  <PublishDossierBanner
                    dossierId={verify.dossierId}
                    visibility={verify.visibility}
                    onPublished={loadVerification}
                  />
                </div>
              )}
            </div>

            {recon && (
              <ScryCard hoverable={false}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F1] pb-4">
                  <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                    Preserved Research Reconstruction
                  </h2>
                  <CoinGeckoAttribution showGeckoTerminal />
                </div>

                <p className="mt-3 text-[13.5px] leading-relaxed text-[#556B5E]">
                  This reconstruction loads the original market snapshot and analyst reasoning recorded at publication time, never substituting today&apos;s market values.
                </p>

                {recon.analystSubmissions && recon.analystSubmissions.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {recon.analystSubmissions.map((sub, i) => (
                      <div key={i} className="rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-4">
                        <div className="flex items-center justify-between text-[11.5px] font-semibold capitalize text-[#15803D]">
                          <span>{sub.role.replace(/_/g, ' ')}</span>
                          <span>{Math.round(sub.confidence * 100)}% confidence</span>
                        </div>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#2C4638]">
                          {sub.conclusion}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ScryCard>
            )}

            {/* Collapsible Raw Proof Fingerprints (tucked away cleanly for auditors) */}
            <div className="rounded-[20px] border border-[#ECEFEF] bg-[#FAFAFA] px-5 py-4">
              <button
                type="button"
                onClick={() => setShowProofDetails((v) => !v)}
                className="flex w-full items-center justify-between text-[13px] font-semibold text-[#556B5E] hover:text-[#0D3B22]"
              >
                <span>View verification fingerprints</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    showProofDetails ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showProofDetails && (
                <div className="mt-4 grid grid-cols-1 gap-3 text-[12px] sm:grid-cols-2">
                  <div className="rounded-[12px] bg-white p-3">
                    <div className="text-[#64786C]">Document Fingerprint</div>
                    <div className="mt-1 break-all font-mono text-[#0D3B22]">
                      {verify.hashes?.recomputedContentHash ||
                        verify.hashes?.storedContentHash ||
                        verify.offchain?.contentHash ||
                        'Unavailable'}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-white p-3">
                    <div className="text-[#64786C]">Evidence Snapshot Fingerprint</div>
                    <div className="mt-1 break-all font-mono text-[#0D3B22]">
                      {verify.hashes?.recomputedEvidenceRoot ||
                        verify.hashes?.storedEvidenceRoot ||
                        verify.offchain?.evidenceRootHash ||
                        'Unavailable'}
                    </div>
                  </div>
                  {(verify.solana?.onchainDossier?.pda || verify.solana?.commitments?.[0]?.pdaAddress) && (
                    <div className="rounded-[12px] bg-white p-3 sm:col-span-2">
                      <div className="text-[#64786C]">Solana Public Record Address ({verify.solana?.network || SOLANA_NETWORK})</div>
                      <div className="mt-1 break-all font-mono text-[#0D3B22]">
                        {verify.solana?.onchainDossier?.pda || verify.solana?.commitments?.[0]?.pdaAddress}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>

    </div>
  );
}
