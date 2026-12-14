'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Globe, Plus, Users } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

export default function AppCouncilPage() {
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [tab, setTab] = useState<'all' | 'scry' | 'public'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveAnalyst[]>('/api/v1/analysts').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAnalysts(res.data);
      setLoading(false);
    });
  }, []);

  const scryCount = analysts.filter((a) => a.isSystemDefault !== false).length;
  const communityCount = analysts.filter((a) => a.isSystemDefault === false).length;
  const filtered =
    tab === 'all'
      ? analysts
      : tab === 'scry'
        ? analysts.filter((a) => a.isSystemDefault !== false)
        : analysts.filter((a) => a.isSystemDefault === false);

  return (
    <AppShell
      title="Analyst Council"
      subtitle="Built-in Scry specialists and public community analysts analyzing identical CoinGecko snapshots independently before synthesis."
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <Plus className="h-4 w-4" />
          <span>Run Council Inquiry</span>
        </ScryButton>
      }
    >
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${analysts.length})` },
          { id: 'scry', label: `Scry Analysts (${scryCount})` },
          { id: 'public', label: `Public Analysts (${communityCount})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as 'all' | 'scry' | 'public')}
            className={`cursor-pointer rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold transition-all ${
              tab === item.id
                ? 'bg-[#0D3B22] text-white'
                : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonMarketGrid count={6} />
      ) : filtered.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="No public community analysts yet"
          description="Publish your own custom AI analyst publicly so other researchers can include it in their councils."
          action={
            <ScryButton href="/app/analysts" variant="primary" size="sm" className="rounded-[14px]">
              <span>Create Public Analyst</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => {
            const isCommunity = a.isSystemDefault === false;
            const usedBy = a.usageUserCount ?? 0;
            return (
              <ScryCard key={a.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                      {isCommunity ? <Globe className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                      {isCommunity ? 'Public' : 'Scry'}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#5A7063]">
                      {a.role.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h2 className="mt-3 text-[16.5px] font-semibold text-[#0D3B22]">{a.displayName}</h2>
                  {isCommunity && a.creatorProfile && (
                    <div className="mt-0.5 text-[11.5px] text-[#64786C]">
                      by {a.creatorProfile.displayName}
                    </div>
                  )}
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#526A5D]">
                    {a.description || 'Blind independent assessment specialist.'}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#EDF4EF] pt-3">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#64786C]">
                    <Users className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>
                      {usedBy} {usedBy === 1 ? 'person' : 'people'}
                    </span>
                  </span>
                  <Link
                    href={`/analysts/${a.id}`}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#16A34A] hover:text-[#0D3B22]"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </ScryCard>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
