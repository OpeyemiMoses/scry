'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Globe, Lock, UserCheck, UserPlus, Users } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonCard } from '@/components/ScrySkeleton';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

interface AnalystDetail extends LiveAnalyst {
  followerCount?: number;
  isFollowing?: boolean;
  performance?: Array<{
    resolvedForecasts?: number;
    brierScore?: number | null;
    directionalAccuracy?: number | null;
    calibrationError?: number | null;
  }>;
}

interface AnalystHistorySub {
  id: string;
  role: string;
  conclusion: string;
  confidence: number;
  createdAt: string;
}

export default function AnalystProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, loginWithPrivy } = useScryAuth();
  const [analyst, setAnalyst] = useState<AnalystDetail | null>(null);
  const [history, setHistory] = useState<AnalystHistorySub[]>([]);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      clientApiFetch<AnalystDetail>(`/api/v1/analysts/${id}`),
      clientApiFetch<AnalystHistorySub[]>(`/api/v1/analysts/${id}/history`),
    ]).then(([aRes, hRes]) => {
      if (aRes.ok && aRes.data) {
        setAnalyst(aRes.data);
        setFollowing(Boolean(aRes.data.isFollowing));
        setFollowerCount(aRes.data.followerCount ?? 0);
      }
      if (hRes.ok && Array.isArray(hRes.data)) {
        setHistory(hRes.data);
      }
      setLoading(false);
    });
  }, [id, user?.id]);

  const handleToggleFollow = async () => {
    if (!user) {
      loginWithPrivy();
      return;
    }
    const res = await clientApiFetch<{ following: boolean }>(`/api/v1/analysts/${id}/follow`, {
      method: 'POST',
    });
    if (res.ok && res.data) {
      setFollowing(res.data.following);
      setFollowerCount((c) => Math.max(0, c + (res.data!.following ? 1 : -1)));
    }
  };

  const perf = Array.isArray(analyst?.performance) ? analyst?.performance[0] : null;

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <SkeletonCard lines={4} />
        ) : !analyst ? (
          <StatePanel
            mascotState="caution"
            title="Analyst not found"
            description="No public analyst matches this ID."
            action={
              <ScryButton href="/analysts" variant="primary" size="sm">
                <span>Back to Directory</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            <ScryCard hoverable={false} className="p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                    {analyst.isPublic === false ? (
                      <Lock className="h-4 w-4" />
                    ) : analyst.isSystemDefault === false ? (
                      <Globe className="h-4 w-4" />
                    ) : (
                      <Users className="h-4 w-4" />
                    )}
                    <span>
                      {analyst.isPublic === false
                        ? 'Private Analyst'
                        : analyst.isSystemDefault === false
                          ? 'Public Analyst'
                          : 'Scry Specialist'}{' '}
                      · {analyst.role.replace(/_/g, ' ')} · {followerCount}{' '}
                      {followerCount === 1 ? 'follower' : 'followers'}
                    </span>
                  </div>
                  <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                    {analyst.displayName}
                  </h1>
                  {analyst.creatorProfile && (
                    <div className="mt-1 text-[13px] text-[#5A7063]">
                      Published by{' '}
                      <Link
                        href={`/researchers/${analyst.creatorProfile.userId}`}
                        className="font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                      >
                        {analyst.creatorProfile.displayName}
                      </Link>{' '}
                      <span className="font-mono text-[11.5px]">@{analyst.creatorProfile.handle}</span>
                    </div>
                  )}
                  <p className="mt-2 max-w-[64ch] text-[14.5px] leading-relaxed text-[#526A5D]">
                    {analyst.description ||
                      'Specialist analyst operating under blind independent submission protocols.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <ScryButton
                    type="button"
                    variant={following ? 'soft' : 'secondary'}
                    size="sm"
                    onClick={() => void handleToggleFollow()}
                    className={following ? 'rounded-[14px]' : ''}
                  >
                    {following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    <span>{following ? 'Following' : 'Follow Analyst'}</span>
                  </ScryButton>
                  <ScryButton
                    href={`/app/research/new?analyst=${analyst.id}`}
                    variant="primary"
                    size="sm"
                    className="rounded-[14px]"
                  >
                    <span>Add to Council</span>
                  </ScryButton>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">People Used</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#15803D]">
                    {analyst.usageUserCount ?? 0}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Research Runs</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {analyst.usageRunCount ?? history.length}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {perf?.brierScore != null ? Number(perf.brierScore).toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Calibration Error</div>
                  <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                    {perf?.calibrationError != null ? Number(perf.calibrationError).toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-[16px] bg-[#F8F9F8] p-4">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Verification</div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Auditable</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 inline-flex items-center gap-2 text-[12px] text-[#5A7063]">
                <Award className="h-4 w-4 text-[#16A34A]" />
                <span>Scry displays sample size alongside every score and never fabricates historical accuracy.</span>
              </div>
            </ScryCard>

            <ScryCard hoverable={false}>
              <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                Recent Independent Assessments ({history.length})
              </h2>
              <div className="mt-4 space-y-3">
                {history.slice(0, 8).map((item) => (
                  <div key={item.id} className="rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-4">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold capitalize text-[#15803D]">
                        {Math.round(item.confidence * 100)}% confidence
                      </span>
                      <span className="text-[#64786C]">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#2C4638]">
                      {item.conclusion}
                    </p>
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-[13px] text-[#556B5E]">
                    No completed council assessments logged yet for this specialist.
                  </p>
                )}
              </div>
            </ScryCard>
          </>
        )}
      </main>
    </div>
  );
}
