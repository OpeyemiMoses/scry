'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Trophy } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonDossierList } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';

interface RankingRow {
  id: string;
  subjectId: string;
  subjectType: string;
  boardType: string;
  rank: number;
  score: number;
  sampleSize: number;
  brierScore?: number | null;
}

export default function AppRankingsPage() {
  const [rows, setRows] = useState<RankingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<RankingRow[]>('/api/v1/rankings').then((res) => {
      if (res.ok && Array.isArray(res.data)) setRows(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Calibration Rankings"
      subtitle="Transparent researcher and AI specialist rankings measured strictly by resolved CoinGecko outcomes and Brier calibration."
    >
      {loading ? (
        <SkeletonDossierList count={4} />
      ) : rows.length === 0 ? (
        <StatePanel
          mascotState="goggles"
          title="Rankings populate from resolved forecasts"
          description="Scry never fabricates leaderboard scores. As published forecasts resolve against live CoinGecko data, calibrated human researchers and AI specialists appear here automatically."
          action={
            <ScryButton href="/app/forecasts" variant="primary" size="sm" className="rounded-[14px]">
              <span>Create a Forecast</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <ScryCard key={r.id} hoverable={false} className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF8EE] font-mono text-[14px] font-bold text-[#15803D]">
                  #{r.rank}
                </span>
                <div>
                  <Link
                    href={
                      r.subjectType === 'analyst'
                        ? `/analysts/${r.subjectId}`
                        : `/researchers/${r.subjectId}`
                    }
                    className="text-[15px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {r.subjectId}
                  </Link>
                  <div className="font-mono text-[11px] uppercase text-[#64786C]">
                    {r.subjectType} · {r.sampleSize} resolved
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 text-right">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#64786C]">Credibility</div>
                  <div className="inline-flex items-center gap-1 tabular-nums text-[16px] font-semibold text-[#0D3B22]">
                    <Trophy className="h-3.5 w-3.5 text-[#16A34A]" />
                    {Number(r.score).toFixed(1)}
                  </div>
                </div>
                {r.brierScore != null && (
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#64786C]">Brier</div>
                    <div className="inline-flex items-center gap-1 tabular-nums text-[16px] font-semibold text-[#15803D]">
                      <Award className="h-3.5 w-3.5" />
                      {Number(r.brierScore).toFixed(3)}
                    </div>
                  </div>
                )}
              </div>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
