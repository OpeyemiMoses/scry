'use client';

import { use, useEffect, useState } from 'react';
import { Award, CheckCircle2, Users } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

interface AnalystDetail extends LiveAnalyst {
  performance?: {
    resolvedForecasts?: number;
    brierScore?: number | null;
    directionalAccuracy?: number | null;
    calibrationError?: number | null;
  } | null;
}

export default function AnalystProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [analyst, setAnalyst] = useState<AnalystDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      clientApiFetch<AnalystDetail>(`/api/v1/analysts/${id}`),
      clientApiFetch<AnalystDetail['performance']>(`/api/v1/analysts/${id}/performance`),
    ]).then(([aRes, pRes]) => {
      if (aRes.ok && aRes.data) {
        setAnalyst({ ...aRes.data, performance: pRes.ok ? pRes.data : null });
      }
      setLoading(false);
    });
  }, [id]);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel mascotState="goggles" title="Loading analyst profile..." description="Fetching prompt versions and historical Brier calibration metrics." />
        ) : !analyst ? (
          <StatePanel
            mascotState="caution"
            title="Analyst not found"
            description="No public analyst matches this ID."
            action={<ScryButton href="/analysts" variant="primary" size="sm"><span>Back to Directory</span></ScryButton>}
          />
        ) : (
          <ScryCard hoverable={false} className="p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                  <Users className="h-4 w-4" />
                  <span>{analyst.kind} · {analyst.role.replace(/_/g, ' ')}</span>
                </div>
                <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                  {analyst.displayName}
                </h1>
                <p className="mt-2 max-w-[64ch] text-[14.5px] leading-relaxed text-[#526A5D]">
                  {analyst.description || 'Specialist analyst operating under blind independent submission protocols.'}
                </p>
              </div>
              <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
                <span>Include in Council</span>
              </ScryButton>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                  {analyst.performance?.brierScore != null ? analyst.performance.brierScore.toFixed(3) : 'N/A'}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Calibration Error</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                  {analyst.performance?.calibrationError != null ? analyst.performance.calibrationError.toFixed(3) : 'N/A'}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolved Forecasts</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#15803D]">
                  {analyst.performance?.resolvedForecasts ?? 0}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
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
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
