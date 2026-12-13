'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Share2,
  ShieldCheck,
  ThumbsUp,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { SkeletonCard, SkeletonDossierList } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { PublishDossierBanner } from '@/components/PublishDossierBanner';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { SOLANA_NETWORK, type LiveDossierDetail } from '@/lib/api';

interface ExtendedDossier extends LiveDossierDetail {
  authorUserId?: string;
  authorProfile?: {
    userId: string;
    displayName: string;
    handle: string;
  } | null;
  reactionCount?: number;
  bookmarkCount?: number;
  viewerState?: {
    bookmarked: boolean;
    endorsed: boolean;
    followingAuthor: boolean;
  };
  risks?: string[];
  invalidationConditions?: string[];
  evidence?: Array<{
    id: string;
    sourceEndpoint?: string;
    retrievalTimestamp?: string;
  }>;
  comments?: Array<{
    id: string;
    body: string;
    authorName?: string;
    authorHandle?: string | null;
    createdAt: string;
  }>;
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
  const [bookmarked, setBookmarked] = useState(false);
  const [endorsed, setEndorsed] = useState(false);
  const [endorseCount, setEndorseCount] = useState(0);
  const [followingAuthor, setFollowingAuthor] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadDossier = async () => {
    const res = await clientApiFetch<ExtendedDossier>(`/api/v1/dossiers/${id}`);
    if (res.ok && res.data) {
      setDossier(res.data);
      setBookmarked(Boolean(res.data.viewerState?.bookmarked));
      setEndorsed(Boolean(res.data.viewerState?.endorsed));
      setEndorseCount(res.data.reactionCount ?? 0);
      setFollowingAuthor(Boolean(res.data.viewerState?.followingAuthor));
    } else {
      setError(res.error?.message || 'Dossier not found or private.');
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadDossier();
  }, [id, user?.id]);

  const handleToggleBookmark = async () => {
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (bookmarked) {
      const res = await clientApiFetch(`/api/v1/bookmarks/${id}`, { method: 'DELETE' });
      if (res.ok) setBookmarked(false);
    } else {
      const res = await clientApiFetch('/api/v1/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'dossier', targetId: id }),
      });
      if (res.ok) setBookmarked(true);
    }
  };

  const handleToggleEndorse = async () => {
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const res = await clientApiFetch<{ reacted: boolean }>('/api/v1/reactions', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'dossier', targetId: id, reactionType: 'endorse' }),
    });
    if (res.ok && res.data) {
      setEndorsed(res.data.reacted);
      setEndorseCount((c) => Math.max(0, c + (res.data!.reacted ? 1 : -1)));
    }
  };

  const handleToggleFollowAuthor = async () => {
    if (!dossier?.authorProfile?.userId) return;
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const res = await clientApiFetch<{ following: boolean }>('/api/v1/follows', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'researcher', targetId: dossier.authorProfile.userId }),
    });
    if (res.ok && res.data) {
      setFollowingAuthor(res.data.following);
    }
  };

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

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
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <div className="space-y-6">
            <SkeletonCard lines={5} />
            <SkeletonDossierList count={2} />
          </div>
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
            <article className="rounded-[26px] border border-[#E6EAE7] bg-white p-6 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F2F1] pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <AssetAvatar
                    id={dossier.assets?.[0]?.coingeckoId}
                    symbol={dossier.assets?.[0]?.symbol}
                    name={dossier.assets?.[0]?.name}
                    size={36}
                  />
                  <span className="text-[12px] font-semibold capitalize text-[#556B5E]">
                    {dossier.assets?.[0]?.name || 'Market Research'} · {dossier.category.replace(/_/g, ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#15803D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {dossier.publicationState}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleToggleEndorse()}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      endorsed
                        ? 'border-[#16A34A] bg-[#EAF8EE] text-[#15803D]'
                        : 'border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#16A34A]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>{endorsed ? 'Endorsed' : 'Endorse'}</span>
                    <span className="font-mono text-[11px]">{endorseCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleBookmark()}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      bookmarked
                        ? 'border-[#16A34A] bg-[#EAF8EE] text-[#15803D]'
                        : 'border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#16A34A]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{bookmarked ? 'Saved' : 'Bookmark'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyShare()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#4A6355] transition-colors hover:border-[#16A34A]"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Share2 className="h-3.5 w-3.5" />}
                    <span>{copiedLink ? 'Copied' : 'Share'}</span>
                  </button>
                  <ScryButton href={`/verify/${dossier.id}`} variant="primary" size="sm" className="rounded-[13px]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verify &amp; Inspect</span>
                  </ScryButton>
                </div>
              </div>

              {dossier.authorProfile && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#F8F9F8] px-4 py-2.5 text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[#64786C]">Published by</span>
                    <Link
                      href={`/researchers/${dossier.authorProfile.userId}`}
                      className="font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                    >
                      {dossier.authorProfile.displayName}
                    </Link>
                    <span className="font-mono text-[11.5px] text-[#64786C]">
                      @{dossier.authorProfile.handle}
                    </span>
                  </div>
                  {user?.id !== dossier.authorProfile.userId && (
                    <button
                      type="button"
                      onClick={() => void handleToggleFollowAuthor()}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                        followingAuthor
                          ? 'bg-[#EAF8EE] text-[#15803D]'
                          : 'bg-[#0D3B22] text-white hover:bg-[#16A34A]'
                      }`}
                    >
                      {followingAuthor ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                      <span>{followingAuthor ? 'Following' : 'Follow Researcher'}</span>
                    </button>
                  )}
                </div>
              )}

              {!commitment && user && dossier.authorUserId === user.id && (
                <div className="mt-5">
                  <PublishDossierBanner
                    dossierId={dossier.id}
                    visibility={dossier.publicationState === 'published' ? 'public' : undefined}
                    onPublished={loadDossier}
                    compact
                  />
                </div>
              )}

              <h1 className="mt-6 font-serif text-[clamp(30px,4vw,46px)] leading-[1.12] text-[#0D3B22]">
                {dossier.title}
              </h1>

              <p className="mt-4 text-[16px] leading-[1.75] text-[#2E483A]">
                {dossier.executiveSummary}
              </p>

              <div className="mt-7 grid grid-cols-1 gap-3 rounded-[18px] bg-[#F8F9F8] p-5 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] text-[#64786C]">Final Verdict</div>
                  <div className="mt-1 text-[17px] font-semibold capitalize text-[#0D3B22]">
                    {dossier.verdict.replace(/_/g, ' ')}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64786C]">Confidence</div>
                  <div className="mt-1 tabular-nums text-[17px] font-semibold text-[#15803D]">
                    {Math.round(dossier.confidence * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64786C]">Published</div>
                  <div className="mt-1 text-[13px] font-medium text-[#0D3B22]">
                    {new Date(dossier.publishedAt || dossier.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64786C]">Public Record</div>
                  {commitment?.txSignature ? (
                    <a
                      href={`https://explorer.solana.com/tx/${commitment.txSignature}?cluster=${SOLANA_NETWORK}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="scry-underline-draw mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                    >
                      <span>View on Solana</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <div className="mt-1 text-[13px] text-[#64786C]">Draft</div>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <CoinGeckoAttribution showGeckoTerminal />
              </div>
            </article>

            {dossier.analystSubmissions && dossier.analystSubmissions.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-[19px] font-semibold text-[#0D3B22]">
                  Independent Analyst Council ({dossier.analystSubmissions.length})
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {dossier.analystSubmissions.map((sub) => (
                    <ScryCard key={sub.id} hoverable={false}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold capitalize text-[#0D3B22]">
                          {sub.role.replace(/_/g, ' ')}
                        </span>
                        <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D]">
                          {Math.round(sub.confidence * 100)}% confidence
                        </span>
                      </div>
                      <p className="mt-3 text-[14px] leading-relaxed text-[#2C4638]">
                        {sub.conclusion}
                      </p>
                      {sub.contradictingArguments && sub.contradictingArguments.length > 0 && (
                        <div className="mt-3 rounded-[12px] bg-[#FDF6E7] p-3 text-[12.5px] text-[#6B4B14]">
                          <strong>Opposing view: </strong>
                          {sub.contradictingArguments[0]}
                        </div>
                      )}
                    </ScryCard>
                  ))}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScryCard hoverable={false}>
                <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9A6712]">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Risks &amp; Invalidation Conditions</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#395345]">
                  {(dossier.risks || []).map((r, i) => (
                    <li key={i} className="rounded-[12px] bg-[#FDF6E7]/65 px-3.5 py-2.5">
                      {r}
                    </li>
                  ))}
                  {(dossier.invalidationConditions || []).map((inv, i) => (
                    <li key={`inv-${i}`} className="rounded-[12px] border border-[#ECEFEF] px-3.5 py-2.5">
                      <strong className="text-[#0D3B22]">Invalidation: </strong>
                      {inv}
                    </li>
                  ))}
                </ul>
              </ScryCard>

              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#15803D]">
                    Preserved Evidence ({dossier.evidence?.length || 0})
                  </span>
                  <Link
                    href={`/verify/${dossier.id}`}
                    className="scry-underline-draw inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#16A34A]"
                  >
                    <span>Verify snapshot</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-4 space-y-2.5">
                  {(dossier.evidence || []).length > 0 ? (
                    dossier.evidence!.map((ev, i) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 rounded-[12px] bg-[#F8F9F8] px-3.5 py-2.5 text-[12.5px]"
                      >
                        <span className="font-medium text-[#0D3B22]">
                          Market Snapshot #{i + 1}
                        </span>
                        <span className="text-[11.5px] text-[#64786C]">
                          {ev.retrievalTimestamp
                            ? new Date(ev.retrievalTimestamp).toUTCString().slice(0, 22)
                            : 'Preserved'}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[13px] text-[#556B5E]">
                      Open the verification page to inspect the preserved evidence snapshot and publication timestamp.
                    </p>
                  )}
                </div>
              </ScryCard>
            </div>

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
                  className="flex-1 rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] px-4 py-2.5 text-[13.5px] focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                  <span>{posting ? 'Posting...' : 'Post Comment'}</span>
                </ScryButton>
              </form>

              {dossier.comments && dossier.comments.length > 0 && (
                <div className="mt-5 space-y-3">
                  {dossier.comments.map((c) => (
                    <div key={c.id} className="rounded-[14px] border border-[#ECEFEF] p-3.5 text-[13.5px]">
                      <div className="mb-1 flex items-center gap-2 text-[12px]">
                        <span className="font-semibold text-[#0D3B22]">{c.authorName || 'Researcher'}</span>
                        {c.authorHandle && (
                          <span className="font-mono text-[11px] text-[#7B8F83]">@{c.authorHandle}</span>
                        )}
                      </div>
                      <div className="text-[#122119]">{c.body}</div>
                      <div className="mt-1.5 text-[11px] text-[#7B8F83]">
                        {new Date(c.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScryCard>
          </>
        )}
      </main>

    </div>
  );
}
