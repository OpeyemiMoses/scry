'use client';

import { use, useEffect, useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';

interface RepDetail {
  researcherId?: string;
  credibilityScore?: number;
  brierScore?: number | null;
  calibrationError?: number | null;
  resolvedCount?: number;
  unresolvedCount?: number;
}

export default function ResearcherProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [rep, setRep] = useState<RepDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<RepDetail>(`/api/v1/reputation/${id}`).then((res) => {
      if (res.ok && res.data) setRep(res.data);
      setLoading(false);
    });
  }, [id]);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel mascotState="goggles" title="Loading researcher record..." description="Fetching calibration metrics and published history." />
        ) : (
          <ScryCard hoverable={false} className="p-7">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
              <ShieldCheck className="h-4 w-4" />
              <span>Researcher Track Record</span>
            </div>
            <h1 className="mt-2 font-mono text-[22px] font-semibold text-[#0D3B22]">{id}</h1>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Credibility</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                  {rep?.credibilityScore != null ? rep.credibilityScore.toFixed(1) : 'N/A'}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                  {rep?.brierScore != null ? rep.brierScore.toFixed(3) : 'N/A'}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolved</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#15803D]">
                  {rep?.resolvedCount ?? 0}
                </div>
              </div>
              <div className="rounded-[16px] bg-[#F5F9F5] p-4">
                <div className="font-mono text-[10px] uppercase text-[#5A7063]">Unresolved</div>
                <div className="mt-1 tabular-nums text-[22px] font-semibold text-[#5A7063]">
                  {rep?.unresolvedCount ?? 0}
                </div>
              </div>
            </div>
            <div className="mt-5 inline-flex items-center gap-2 text-[12px] text-[#5A7063]">
              <Award className="h-4 w-4 text-[#16A34A]" />
              <span>Measured exclusively from immutable published forecasts resolved against CoinGecko data.</span>
            </div>
          </ScryCard>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
