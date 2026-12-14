'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, ShieldCheck, UserCheck, UserMinus, Users } from 'lucide-react';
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
import type { LiveAnalyst, LiveDossierSummary } from '@/lib/api';

interface FollowedResearcher {
  userId: string;
  displayName: string;
  handle: string;
  bio?: string | null;
  reputation?: {
    credibilityScore?: number;
    brierScore?: number | null;
    resolvedCount?: number;
  } | null;
}

interface FollowsPayload {
  researchers: FollowedResearcher[];
  analysts: LiveAnalyst[];
  assets: Array<{ id: string; followedAt?: string }>;
  feed: LiveDossierSummary[];
}

export default function AppFollowingPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [data, setData] = useState<FollowsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await clientApiFetch<FollowsPayload>('/api/v1/follows');
    if (res.ok && res.data) {
      setData(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleUnfollowResearcher = async (researcherId: string) => {
    const res = await clientApiFetch('/api/v1/follows', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'researcher', targetId: researcherId }),
    });
    if (res.ok) {
      void load();
    }
  };

  const handleUnfollowAnalyst = async (analystId: string) => {
    await Promise.all([
      clientApiFetch(`/api/v1/analysts/${analystId}/follow`, { method: 'POST' }),
      clientApiFetch('/api/v1/follows', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'analyst', targetId: analystId }),
      }),
    ]);
    void load();
  };

  const totalFollowed =
    (data?.researchers.length ?? 0) + (data?.analysts.length ?? 0) + (data?.assets.length ?? 0);

  return (
    <AppShell
      title="Following"
      subtitle="Human researchers, AI specialist analysts, and their latest published dossiers."
      action={
        <div className="flex items-center gap-4">
          <ScryButton href="/researchers" variant="secondary" size="sm">
            <span>Browse Researchers</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </ScryButton>
          <ScryButton href="/analysts" variant="primary" size="sm" className="rounded-[14px]">
            <span>Analyst Directory</span>
          </ScryButton>
        </div>
      }
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to follow researchers and AI analysts"
          description="Follow human contributors and AI specialists to see their latest dossiers and verified forecasts in one feed."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : loading ? (
        <SkeletonDossierList count={3} />
      ) : totalFollowed === 0 ? (
        <StatePanel
          mascotState="goggles"
          title="You are not following anyone yet"
          description="Explore Researchers and the Analyst Directory to follow analysts whose published track records stand up to scrutiny."
          action={
            <div className="flex flex-wrap items-center justify-center gap-4">
              <ScryButton href="/researchers" variant="primary" size="sm" className="rounded-[14px]">
                <span>Explore Researchers</span>
              </ScryButton>
              <ScryButton href="/analysts" variant="secondary" size="sm">
                <span>Analyst Directory</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-6">
            {/* Followed Human Researchers */}
            <ScryCard hoverable={false}>
              <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                <UserCheck className="h-4 w-4 text-[#16A34A]" />
                <span>Researchers ({data?.researchers.length ?? 0})</span>
              </div>
              <div className="mt-4 space-y-2.5">
                {(data?.researchers || []).map((r) => (
                  <div
                    key={r.userId}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/researchers/${r.userId}`}
                        className="block truncate text-[14.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                      >
                        {r.displayName}
                      </Link>
                      <div className="font-mono text-[11px] text-[#64786C]">@{r.handle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnfollowResearcher(r.userId)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E6EAE7] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#556B5E] transition-colors hover:border-[#EBC5C3] hover:text-[#B63B37]"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>Unfollow</span>
                    </button>
                  </div>
                ))}
                {(data?.researchers.length ?? 0) === 0 && (
                  <p className="text-[13px] text-[#64786C]">No human researchers followed yet.</p>
                )}
              </div>
            </ScryCard>

            {/* Followed AI Analysts */}
            <ScryCard hoverable={false}>
              <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                <Users className="h-4 w-4 text-[#16A34A]" />
                <span>AI Specialist Analysts ({data?.analysts.length ?? 0})</span>
              </div>
              <div className="mt-4 space-y-2.5">
                {(data?.analysts || []).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/analysts/${a.id}`}
                        className="block truncate text-[14.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                      >
                        {a.displayName}
                      </Link>
                      <div className="text-[11.5px] capitalize text-[#64786C]">
                        {a.role.replace(/_/g, ' ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnfollowAnalyst(a.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E6EAE7] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#556B5E] transition-colors hover:border-[#EBC5C3] hover:text-[#B63B37]"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      <span>Unfollow</span>
                    </button>
                  </div>
                ))}
                {(data?.analysts.length ?? 0) === 0 && (
                  <p className="text-[13px] text-[#64786C]">No AI specialists followed yet.</p>
                )}
              </div>
            </ScryCard>
          </div>

          {/* Live Following Feed */}
          <ScryCard hoverable={false}>
            <div className="flex items-center gap-2 border-b border-[#F0F2F1] pb-4 text-[16px] font-semibold text-[#0D3B22]">
              <FileText className="h-4 w-4 text-[#16A34A]" />
              <span>Latest Research from People You Follow</span>
            </div>
            {(data?.feed.length ?? 0) > 0 ? (
              <div className="mt-4 divide-y divide-[#F0F2F1]">
                {data!.feed.map((d) => (
                  <div key={d.id} className="flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-0">
                    <div className="flex min-w-0 items-start gap-3">
                      <AssetAvatar
                        id={d.assets?.[0]?.coingeckoId}
                        symbol={d.assets?.[0]?.symbol}
                        name={d.assets?.[0]?.name}
                        size={34}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold capitalize text-[#15803D]">
                          <span>
                            {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                          </span>
                          <DossierEngagementStats
                            reactionCount={d.reactionCount}
                            bookmarkCount={d.bookmarkCount}
                          />
                        </div>
                        <Link
                          href={`/dossiers/${d.id}`}
                          className="block truncate text-[15px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                        >
                          {d.title}
                        </Link>
                        <p className="line-clamp-2 text-[12.5px] text-[#556B5E]">{d.executiveSummary}</p>
                      </div>
                    </div>
                    <Link
                      href={`/verify/${d.id}`}
                      className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#15803D]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verify</span>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[13.5px] text-[#556B5E]">
                No new published dossiers yet from the researchers you follow.
              </p>
            )}
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
