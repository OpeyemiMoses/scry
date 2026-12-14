'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, FileText, ShieldCheck, Target, UserCheck, UserPlus } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonCard } from '@/components/ScrySkeleton';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

interface ResearcherPayload {
  profile: {
    userId: string;
    displayName: string;
    handle: string;
    bio?: string | null;
    specializations?: string[];
  };
  reputation: {
    credibilityScore?: number;
    brierScore?: number | null;
    calibrationError?: number | null;
    resolvedCount?: number;
    unresolvedCount?: number;
  } | null;
  dossiers: LiveDossierSummary[];
  forecasts: Array<{
    id: string;
    subject: string;
    forecastType: string;
    confidence: number;
    status: string;
    resolutionAt: string;
  }>;
  followerCount?: number;
  isFollowing?: boolean;
}

export default function ResearcherProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, loginWithPrivy } = useScryAuth();
  const [data, setData] = useState<ResearcherPayload | null>(null);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<ResearcherPayload>(`/api/v1/researchers/${id}`).then((res) => {
      if (res.ok && res.data) {
        setData(res.data);
        setFollowing(Boolean(res.data.isFollowing));
        setFollowerCount(res.data.followerCount ?? 0);
      }
      setLoading(false);
    });
  }, [id, user?.id]);

  const handleToggleFollow = async () => {
    if (!user) {
      loginWithPrivy();
      return;
    }
    const res = await clientApiFetch<{ following: boolean }>('/api/v1/follows', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'researcher', targetId: id }),
    });
    if (res.ok && res.data) {
      setFollowing(res.data.following);
      setFollowerCount((c) => Math.max(0, c + (res.data!.following ? 1 : -1)));
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <SkeletonCard lines={4} />
        ) : !data ? (
          <StatePanel
            mascotState="caution"
            title="Researcher not found"
            description="No public researcher profile exists for this identifier."
            action={
              <ScryButton href="/researchers" variant="primary" size="sm">
                <span>Browse Researchers</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            <ScryCard hoverable={false} className="p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Researcher Track Record</span>
                  </div>
                  <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                    {data.profile.displayName}
                  </h1>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-[12.5px] text-[#5A7063]">
                    <span>@{data.profile.handle}</span>
                    <span>·</span>
                    <span>{followerCount} {followerCount === 1 ? 'follower' : 'followers'}</span>
                  </div>
                  {data.profile.bio && (
                    <p className="mt-3 max-w-[64ch] text-[14.5px] leading-relaxed text-[#4A6355]">
                      {data.profile.bio}
                    </p>
                  )}
                </div>

                {user?.id !== id && (
                  <ScryButton
                    type="button"
                    variant={following ? 'soft' : 'primary'}
                    size="sm"
                    onClick={() => void handleToggleFollow()}
                    className="rounded-[14px]"
                  >
                    {following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    <span>{following ? 'Following' : 'Follow Researcher'}</span>
                  </ScryButton>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Credibility</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {data.reputation?.credibilityScore != null
                      ? Number(data.reputation.credibilityScore).toFixed(1)
                      : 'N/A'}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {data.reputation?.brierScore != null
                      ? Number(data.reputation.brierScore).toFixed(3)
                      : 'N/A'}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolved</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#15803D]">
                    {data.reputation?.resolvedCount ?? 0}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Published Dossiers</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {data.dossiers.length}
                  </div>
                </div>
              </div>

              <div className="mt-5 inline-flex items-center gap-2 text-[12px] text-[#5A7063]">
                <Award className="h-4 w-4 text-[#16A34A]" />
                <span>Measured exclusively from immutable published forecasts resolved against CoinGecko data.</span>
              </div>
            </ScryCard>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScryCard hoverable={false}>
                <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                  <FileText className="h-4 w-4 text-[#16A34A]" />
                  <span>Published Dossiers ({data.dossiers.length})</span>
                </div>
                <div className="mt-4 divide-y divide-[#F0F2F1]">
                  {data.dossiers.map((d) => (
                    <div key={d.id} className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <AssetAvatar
                          id={d.assets?.[0]?.coingeckoId}
                          symbol={d.assets?.[0]?.symbol}
                          name={d.assets?.[0]?.name}
                          size={30}
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/dossiers/${d.id}`}
                            className="block truncate text-[14.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                          >
                            {d.title}
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11.5px] capitalize text-[#64786C]">
                            <span>
                              {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                            </span>
                            <DossierEngagementStats
                              reactionCount={d.reactionCount}
                              bookmarkCount={d.bookmarkCount}
                            />
                          </div>
                        </div>
                      </div>
                      <Link
                        href={`/verify/${d.id}`}
                        className="shrink-0 text-[12px] font-semibold text-[#15803D]"
                      >
                        Verify
                      </Link>
                    </div>
                  ))}
                  {data.dossiers.length === 0 && (
                    <p className="text-[13px] text-[#556B5E]">No public dossiers published yet.</p>
                  )}
                </div>
              </ScryCard>

              <ScryCard hoverable={false}>
                <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                  <Target className="h-4 w-4 text-[#16A34A]" />
                  <span>Published Forecasts ({data.forecasts.length})</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.forecasts.map((f) => (
                    <Link
                      key={f.id}
                      href={`/forecasts/${f.id}`}
                      className="block rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5 hover:border-[#B9DFC4] hover:bg-white"
                    >
                      <div className="text-[14px] font-semibold text-[#0D3B22]">{f.subject}</div>
                      <div className="mt-1 font-mono text-[11px] text-[#64786C]">
                        {Math.round(f.confidence * 100)}% confidence · {f.status}
                      </div>
                    </Link>
                  ))}
                  {data.forecasts.length === 0 && (
                    <p className="text-[13px] text-[#556B5E]">No public forecasts published yet.</p>
                  )}
                </div>
              </ScryCard>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
