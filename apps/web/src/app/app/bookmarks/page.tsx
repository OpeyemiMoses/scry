'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonDossierList } from '@/components/ScrySkeleton';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface EnrichedBookmark {
  id: string;
  targetId: string;
  targetType: string;
  title?: string;
  summary?: string | null;
  verdict?: string | null;
  confidence?: number | null;
  category?: string | null;
  assets?: Array<{ coingeckoId?: string; symbol?: string; name?: string }>;
  reactionCount?: number;
  bookmarkCount?: number;
  href?: string;
  createdAt?: string;
}

export default function AppBookmarksPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [bookmarks, setBookmarks] = useState<EnrichedBookmark[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await clientApiFetch<EnrichedBookmark[]>('/api/v1/bookmarks');
    if (res.ok && Array.isArray(res.data)) {
      setBookmarks(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleRemove = async (bookmarkId: string) => {
    const res = await clientApiFetch(`/api/v1/bookmarks/${bookmarkId}`, { method: 'DELETE' });
    if (res.ok) {
      setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
    }
  };

  return (
    <AppShell
      title="Saved Bookmarks"
      subtitle="Research dossiers, forecasts, and market intelligence saved for quick reference."
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to access bookmarks"
          description="Save dossiers and forecasts across sessions under your global Scry account."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : loading ? (
        <SkeletonDossierList count={3} />
      ) : bookmarks.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="No bookmarks yet"
          description="Open any published dossier or forecast and click Bookmark to save it here."
          action={
            <ScryButton href="/dossiers" variant="primary" size="sm" className="rounded-[14px]">
              <span>Explore Dossiers</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="space-y-3">
          {bookmarks.map((b) => (
            <ScryCard key={b.id} hoverable={false} className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                {b.assets?.[0] ? (
                  <AssetAvatar
                    id={b.assets[0].coingeckoId}
                    symbol={b.assets[0].symbol}
                    name={b.assets[0].name}
                    size={36}
                    className="mt-0.5"
                  />
                ) : (
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF8EE] text-[#16A34A]">
                    <Bookmark className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] capitalize text-[#15803D]">
                    <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 font-semibold">
                      {b.targetType}
                    </span>
                    {b.verdict && (
                      <span className="font-medium text-[#556B5E]">
                        {b.verdict.replace(/_/g, ' ')}
                        {b.confidence != null ? ` · ${Math.round(b.confidence * 100)}%` : ''}
                      </span>
                    )}
                    {b.targetType === 'dossier' && (
                      <DossierEngagementStats
                        reactionCount={b.reactionCount}
                        bookmarkCount={b.bookmarkCount}
                      />
                    )}
                  </div>
                  <Link
                    href={b.href || `/dossiers/${b.targetId}`}
                    className="block truncate text-[15.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {b.title || `${b.targetType}: ${b.targetId}`}
                  </Link>
                  {b.summary && (
                    <p className="line-clamp-1 text-[13px] text-[#556B5E]">{b.summary}</p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <ScryButton
                  href={b.href || `/dossiers/${b.targetId}`}
                  variant="secondary"
                  size="sm"
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
                <button
                  type="button"
                  onClick={() => void handleRemove(b.id)}
                  aria-label="Remove bookmark"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#7B8F83] transition-colors hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
