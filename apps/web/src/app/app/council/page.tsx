'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, Users } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

export default function AppCouncilPage() {
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveAnalyst[]>('/api/v1/analysts').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAnalysts(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Analyst Council"
      subtitle="Twelve configurable specialist roles analyzing identical CoinGecko snapshots independently before synthesis."
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <Plus className="h-4 w-4" />
          <span>Run Council Inquiry</span>
        </ScryButton>
      }
    >
      {loading ? (
        <StatePanel mascotState="walk" title="Loading specialist council..." description="Fetching active specialist roles and prompt versions." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {analysts.map((a) => (
            <ScryCard key={a.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                    <Users className="h-3 w-3" />
                    {a.kind}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#5A7063]">
                    {a.role.replace(/_/g, ' ')}
                  </span>
                </div>
                <h2 className="mt-3 text-[16.5px] font-semibold text-[#0D3B22]">{a.displayName}</h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#526A5D]">
                  {a.description || 'Blind independent assessment specialist.'}
                </p>
              </div>
              <div className="mt-4 border-t border-[#EDF4EF] pt-3">
                <Link
                  href={`/analysts/${a.id}`}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#16A34A] hover:text-[#0D3B22]"
                >
                  <span>Inspect calibration</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
