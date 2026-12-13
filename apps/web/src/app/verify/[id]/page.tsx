'use client';

import { use, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileCode2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ScryMascot } from '@scry/ui';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { clientApiFetch } from '@/lib/client-api';
import { shortHash, SOLANA_NETWORK, SOLANA_PROGRAM_ID } from '@/lib/api';

interface VerifyPayload {
  verified: boolean;
  dossierId: string;
  checks: Record<string, boolean>;
  offchain?: {
    contentHash?: string;
    evidenceRootHash?: string;
    versionNumber?: number;
  };
  onchain?: {
    pda?: string;
    txSignature?: string;
    network?: string;
    contentHash?: string;
    evidenceRootHash?: string;
    explorerUrl?: string;
  } | null;
}

interface ReconstructPayload {
  reconstructionType?: string;
  dossier?: { title?: string; primaryQuestion?: string; verdict?: string; confidence?: number };
  evidenceSnapshot?: { id?: string; merkleRoot?: string; createdAt?: string };
  analystSubmissions?: Array<{ role: string; conclusion: string; confidence: number; modelId?: string }>;
}

export default function VerifyDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [verify, setVerify] = useState<VerifyPayload | null>(null);
  const [recon, setRecon] = useState<ReconstructPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      clientApiFetch<VerifyPayload>(`/api/v1/dossiers/${encodeURIComponent(id)}/verify`),
      clientApiFetch<ReconstructPayload>(`/api/v1/dossiers/${encodeURIComponent(id)}/reconstruct`),
    ]).then(([vRes, rRes]) => {
      if (!active) return;
      if (vRes.ok && vRes.data) {
        setVerify(vRes.data);
      } else {
        setError(vRes.error?.message || 'Unable to verify this dossier ID.');
      }
      if (rRes.ok && rRes.data) setRecon(rRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel
            mascotState="goggles"
            title="Recomputing SHA-256 digests and checking Solana Devnet..."
            description="Fetching offchain canonical snapshot, verifying Merkle evidence root, and reading the Solana Anchor PDA."
          />
        ) : error || !verify ? (
          <StatePanel
            mascotState="caution"
            title="Verification record not found"
            description={error || 'No public dossier commitment matches this ID.'}
            action={
              <ScryButton href="/dossiers" variant="primary" size="sm">
                <span>Browse Verified Dossiers</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            {/* Top Verification Proof Hero */}
            <div className="rounded-[26px] border border-[#BBE5C6] bg-white p-6 sm:p-8 shadow-[0_20px_56px_rgba(13,59,34,0.06)]">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-5">
                  <ScryMascot
                    state={verify.verified ? 'verified' : 'caution'}
                    goggles
                    size={112}
                    showGroundTrack={false}
                  />
                  <div>
                    <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#15803D]">
                      <ShieldCheck className="h-4 w-4" />
                      <span>Independent Cryptographic Verification</span>
                    </div>
                    <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-[#0D3B22] sm:text-[30px]">
                      {verify.verified
                        ? 'Verified against Solana Devnet'
                        : 'Verification Incomplete or Offchain Only'}
                    </h1>
                    <p className="mt-1 font-mono text-[12px] text-[#5A7063]">
                      Dossier ID: {verify.dossierId}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <ScryButton href={`/dossiers/${verify.dossierId}`} variant="secondary" size="sm">
                    <span>Open Dossier</span>
                  </ScryButton>
                  {verify.onchain?.pda && (
                    <a
                      href={
                        verify.onchain.explorerUrl ||
                        `https://explorer.solana.com/address/${verify.onchain.pda}?cluster=${SOLANA_NETWORK}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-[14px] bg-[#0D3B22] px-4 text-[13px] font-semibold text-white hover:bg-[#16A34A]"
                    >
                      <span>View on Solana Explorer</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Cryptographic Checks Grid */}
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(verify.checks || {}).map(([key, passed]) => (
                  <div
                    key={key}
                    className={`flex items-center justify-between rounded-[14px] border px-4 py-3 ${
                      passed
                        ? 'border-[#C6E8CF] bg-[#F2FBF4] text-[#0D3B22]'
                        : 'border-[#EBC5C3] bg-[#FDEEEE] text-[#B63B37]'
                    }`}
                  >
                    <span className="font-mono text-[11.5px] font-semibold">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#D66C68]" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Offchain vs Onchain Hash Comparison */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScryCard hoverable={false}>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
                  Offchain Recomputed Digests
                </div>
                <dl className="mt-4 space-y-3 text-[12.5px]">
                  <div className="rounded-[12px] bg-[#F5F9F5] p-3">
                    <dt className="text-[#5A7063]">Canonical Dossier SHA-256</dt>
                    <dd className="mt-1 break-all font-mono font-medium text-[#0D3B22]">
                      {verify.offchain?.contentHash || 'Unavailable'}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-[#F5F9F5] p-3">
                    <dt className="text-[#5A7063]">Evidence Merkle Root</dt>
                    <dd className="mt-1 break-all font-mono font-medium text-[#0D3B22]">
                      {verify.offchain?.evidenceRootHash || 'Unavailable'}
                    </dd>
                  </div>
                </dl>
              </ScryCard>

              <ScryCard hoverable={false}>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
                  Solana {SOLANA_NETWORK} Account State
                </div>
                <dl className="mt-4 space-y-3 text-[12.5px]">
                  <div className="rounded-[12px] bg-[#F5F9F5] p-3">
                    <dt className="text-[#5A7063]">Dossier Commitment PDA</dt>
                    <dd className="mt-1 break-all font-mono font-medium text-[#0D3B22]">
                      {verify.onchain?.pda || 'Not committed onchain'}
                    </dd>
                  </div>
                  <div className="rounded-[12px] bg-[#F5F9F5] p-3">
                    <dt className="text-[#5A7063]">Anchor Program ID</dt>
                    <dd className="mt-1 break-all font-mono font-medium text-[#0D3B22]">
                      {SOLANA_PROGRAM_ID}
                    </dd>
                  </div>
                  {verify.onchain?.txSignature && (
                    <div className="rounded-[12px] bg-[#F5F9F5] p-3">
                      <dt className="text-[#5A7063]">Confirmation Transaction</dt>
                      <dd className="mt-1 break-all font-mono font-medium text-[#15803D]">
                        {shortHash(verify.onchain.txSignature, 18, 14)}
                      </dd>
                    </div>
                  )}
                </dl>
              </ScryCard>
            </div>

            {/* Research Reconstruction Viewer */}
            {recon && (
              <ScryCard hoverable={false}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EFE9] pb-4">
                  <div className="inline-flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                      Research Reconstruction ({recon.reconstructionType || 'preserved_inputs'})
                    </h2>
                  </div>
                  <CoinGeckoAttribution showGeckoTerminal />
                </div>

                <p className="mt-3 text-[13px] leading-relaxed text-[#5A7063]">
                  Reconstruction uses the original preserved CoinGecko snapshot and recorded model outputs rather than silently substituting current market data.
                </p>

                {recon.analystSubmissions && recon.analystSubmissions.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {recon.analystSubmissions.map((sub, i) => (
                      <div key={i} className="rounded-[14px] border border-[#E4EFE7] bg-[#F8FCF9] p-4">
                        <div className="flex items-center justify-between font-mono text-[10.5px] uppercase text-[#15803D]">
                          <span>{sub.role.replace(/_/g, ' ')}</span>
                          <span>{Math.round(sub.confidence * 100)}% conf.</span>
                        </div>
                        <p className="mt-2 text-[13px] text-[#2C4638]">{sub.conclusion}</p>
                      </div>
                    ))}
                  </div>
                )}
              </ScryCard>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
