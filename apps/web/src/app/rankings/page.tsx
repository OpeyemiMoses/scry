'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';

interface RankingRow {
  id?: string;
  researcherId?: string;
  displayName?: string;
  credibilityScore?: number;
  brierScore?: number | null;
  resolvedCount?: number;
  calibrationError?: number | null;
}

export default function RankingsPage() {
  const [rows, setRows] = useState<RankingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<RankingRow[]>('/api/v1/rankings').then((res) => {
      if (res.ok && Array.isArray(res.data)) setRows(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-8">
        <div className="max-w-[640px]">
          <span className="scry-eyebrow text-[#15803D]">Reputation Methodology v1</span>
          <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
            Calibration &amp; Credibility Rankings
          </h1>
          <p className="mt-2 text-[15px] text-[#526A5D]">
            Rankings separate sample size, probabilistic Brier score, and calibration error so analysts with too few resolved observations are never inflated as established experts.
          </p>
        </div>

        {loading ? (
          <StatePanel mascotState="walk" title="Loading calibration rankings..." description="Computing verified researcher performance records." />
        ) : rows.length === 0 ? (
          <StatePanel
            mascotState="idle"
            title="No established rankings yet"
            description="Scry never fabricates leaderboard scores. As published forecasts resolve against CoinGecko historical data, verified researcher rankings appear here automatically."
          />
        ) : (
          <ScryCard hoverable={false} padded={false} className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-[#E6EFE9] bg-[#F8FCF9] font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#5A7063]">
                  <tr>
                    <th className="px-5 py-3.5">Rank</th>
                    <th className="px-5 py-3.5">Researcher</th>
                    <th className="px-5 py-3.5">Credibility</th>
                    <th className="px-5 py-3.5">Brier Score</th>
                    <th className="px-5 py-3.5">Resolved Sample</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4EF]">
                  {rows.map((r, i) => (
                    <tr key={r.id || r.researcherId || i} className="hover:bg-[#F8FCF9]">
                      <td className="px-5 py-4 font-mono font-semibold text-[#15803D]">#{i + 1}</td>
                      <td className="px-5 py-4 font-semibold text-[#0D3B22]">
                        <Link href={`/researchers/${r.researcherId || r.id || ''}`} className="inline-flex items-center gap-2 hover:text-[#16A34A]">
                          <Award className="h-4 w-4 text-[#16A34A]" />
                          {r.displayName || r.researcherId || 'Researcher'}
                        </Link>
                      </td>
                      <td className="px-5 py-4 tabular-nums font-semibold text-[#0D3B22]">
                        {r.credibilityScore != null ? r.credibilityScore.toFixed(1) : 'N/A'}
                      </td>
                      <td className="px-5 py-4 tabular-nums font-mono text-[#4A6456]">
                        {r.brierScore != null ? r.brierScore.toFixed(3) : 'N/A'}
                      </td>
                      <td className="px-5 py-4 tabular-nums font-mono text-[#5A7063]">
                        {r.resolvedCount ?? 0} resolved
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScryCard>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
