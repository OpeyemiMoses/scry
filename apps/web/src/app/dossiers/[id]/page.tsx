'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { shortHash, SOLANA_NETWORK, type LiveDossierDetail } from '@/lib/api';

interface ExtendedDossier extends LiveDossierDetail {
  methodology?: string;
  risks?: string[];
  invalidationConditions?: string[];
  evidence?: Array<{
    id: string;
    sourceEndpoint?: string;
    contentHash?: string;
    retrievalTimestamp?: string;
  }>;
  comments?: Array<{
    id: string;
    body: string;
    createdAt: string;
  }>;
  verdictRecord?: {
    strongestOpposingArgument?: string;
    judgeExplanation?: string;
    confidenceExplanation?: string;
  } | null;
}

export default function PublicDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, openAuthModal } = useScryAuth();
  const [dossier, setDossier] = useState<ExtendedDossier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [posting, setPosting] = useState(false);

  const loadDossier = async () => {
    const res = await clientApiFetch<ExtendedDossier>(`/api/v1/dossiers/${id}`);
    if (res.ok && res.data) {
      setDossier(res.data);
    } else {
      setError(res.error?.message || 'Dossier not found or private.');
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadDossier();
  }, [id]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (!commentBody.trim()) return;
    setPosting(true);
    const res = await clientApiFetch(`/api/v1/dossiers/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: commentBody.trim() }),
    });
    if (res.ok) {
      setCommentBody('');
      await loadDossier();
    }
    setPosting(false);
  };

  const commitment = dossier?.commitments?.[0];

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel
            mascotState="goggles"
            title="Loading research dossier..."
            description="Retrieving evidence inventory, specialist submissions, and Solana commitment details."
          />
        ) : error || !dossier ? (
          <StatePanel
            mascotState="caution"
            title="Dossier unavailable"
            description={error || 'This dossier does not exist or requires workspace permission.'}
            action={
              <ScryButton href="/dossiers" variant="primary" size="sm">
                <span>Browse Dossiers</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            {/* Editorial Report Header */}
            <article className="rounded-[26px] border border-[#D6E4DA] bg-white p-6 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F0EA] pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#0D3B22] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-[#69E64C]">
                    {dossier.assets?.[0]?.symbol || 'RESEARCH'}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.09em] text-[#5A7063]">
                    {dossier.category.replace(/_/g, ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF8EE] px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase text-[#15803D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {dossier.publicationState}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <ScryButton href={`/verify/${dossier.id}`} variant="primary" size="sm" className="rounded-[13px]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verify &amp; Reconstruct</span>
                  </ScryButton>
                </div>
              </div>

              <h1 className="mt-6 font-serif text-[clamp(30px,4vw,46px)] leading-[1.12] text-[#0D3B22]">
                {dossier.title}
              </h1>

              <p className="mt-4 text-[16px] leading-[1.75] text-[#2E483A]">
                {dossier.executiveSummary}
              </p>

              {/* Verdict & Commitment Bar */}
              <div className="mt-7 grid grid-cols-1 gap-3 rounded-[18px] bg-[#F5F9F5] p-5 sm:grid-cols-4">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Final Verdict</div>
                  <div className="mt-1 text-[17px] font-semibold capitalize text-[#0D3B22]">
                    {dossier.verdict.replace(/_/g, ' ')}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Confidence</div>
                  <div className="mt-1 tabular-nums text-[17px] font-semibold text-[#15803D]">
                    {Math.round(dossier.confidence * 100)}%
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Published</div>
                  <div className="mt-1 font-mono text-[12px] text-[#0D3B22]">
                    {new Date(dossier.publishedAt || dossier.createdAt).toUTCString().slice(0, 22)}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Solana Commitment</div>
                  {commitment?.txSignature ? (
                    <a
                      href={`https://explorer.solana.com/tx/${commitment.txSignature}?cluster=${SOLANA_NETWORK}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                    >
                      <span>{shortHash(commitment.txSignature, 6, 5)}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <div className="mt-1 font-mono text-[12px] text-[#5A7063]">Offchain draft</div>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <CoinGeckoAttribution showGeckoTerminal />
              </div>
            </article>

            {/* Specialist Submissions & Disagreements */}
            {dossier.analystSubmissions && dossier.analystSubmissions.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-[19px] font-semibold text-[#0D3B22]">
                  Independent Analyst Council ({dossier.analystSubmissions.length})
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {dossier.analystSubmissions.map((sub) => (
                    <ScryCard key={sub.id} hoverable={false}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[#0D3B22]">
                          {sub.role.replace(/_/g, ' ')}
                        </span>
                        <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D]">
                          {Math.round(sub.confidence * 100)}% conf.
                        </span>
                      </div>
                      <p className="mt-3 text-[14px] leading-relaxed text-[#2C4638]">
                        {sub.conclusion}
                      </p>
                      {sub.contradictingArguments && sub.contradictingArguments.length > 0 && (
                        <div className="mt-3 rounded-[12px] bg-[#FDF6E7] p-3 text-[12px] text-[#6B4B14]">
                          <strong>Opposing view: </strong>
                          {sub.contradictingArguments[0]}
                        </div>
                      )}
                    </ScryCard>
                  ))}
                </div>
              </section>
            )}

            {/* Risks, Invalidation & Preserved Evidence */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScryCard hoverable={false}>
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A6712]">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Primary Risks &amp; Invalidation Conditions</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#395345]">
                  {(dossier.risks || []).map((r, i) => (
                    <li key={i} className="rounded-[12px] bg-[#FDF6E7]/65 px-3.5 py-2.5">
                      {r}
                    </li>
                  ))}
                  {(dossier.invalidationConditions || []).map((inv, i) => (
                    <li key={`inv-${i}`} className="rounded-[12px] border border-[#E6EFE9] px-3.5 py-2.5">
                      <strong className="text-[#0D3B22]">Invalidation: </strong>
                      {inv}
                    </li>
                  ))}
                </ul>
              </ScryCard>

              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
                    Preserved Evidence Inventory ({dossier.evidence?.length || 0})
                  </span>
                  <Link
                    href={`/verify/${dossier.id}`}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#16A34A]"
                  >
                    <span>Reconstruct</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-4 space-y-2.5">
                  {(dossier.evidence || []).length > 0 ? (
                    dossier.evidence!.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 rounded-[12px] bg-[#F5F9F5] px-3.5 py-2.5 text-[12px]"
                      >
                        <span className="truncate font-mono text-[#0D3B22]">
                          {ev.sourceEndpoint || 'coingecko_snapshot'}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-[#5A7063]">
                          {shortHash(ev.contentHash, 8, 6)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[13px] text-[#5A7063]">
                      Open the verification page to inspect the canonical snapshot hash and Merkle root.
                    </p>
                  )}
                </div>
              </ScryCard>
            </div>

            {/* Discussion */}
            <ScryCard hoverable={false}>
              <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                <MessageSquare className="h-4 w-4 text-[#16A34A]" />
                <span>Peer Review &amp; Discussion ({dossier.comments?.length || 0})</span>
              </div>

              <form onSubmit={handleComment} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Challenge an assumption or add supporting evidence..."
                  className="flex-1 rounded-[14px] border border-[#D6E4DA] bg-[#F5F9F5] px-4 py-2.5 text-[13.5px] focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                  <span>{posting ? 'Posting...' : 'Post Comment'}</span>
                </ScryButton>
              </form>

              {dossier.comments && dossier.comments.length > 0 && (
                <div className="mt-5 space-y-3">
                  {dossier.comments.map((c) => (
                    <div key={c.id} className="rounded-[14px] border border-[#E6EFE9] p-3.5 text-[13.5px]">
                      <div className="text-[#16281E]">{c.body}</div>
                      <div className="mt-1.5 font-mono text-[10.5px] text-[#7B9285]">
                        {new Date(c.createdAt).toUTCString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScryCard>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
