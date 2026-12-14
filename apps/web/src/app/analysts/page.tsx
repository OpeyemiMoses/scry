'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Globe, Users } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

export default function AnalystsDirectoryPage() {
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
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />
      <main className="scry-container py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Independent Council</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              AI &amp; Community Analyst Directory
            </h1>
            <p className="mt-2 text-[15px] text-[#526A5D]">
              Explore built-in Scry specialists and public AI analysts published by the community, complete with live adoption and track records.
            </p>
          </div>
          <ScryButton href="/app/analysts" variant="primary" size="sm" className="rounded-[14px]">
            <span>Create AI Analyst</span>
          </ScryButton>
        </div>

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
            title="No public community analysts published yet"
            description="Publish a custom AI analyst publicly from your workspace so other researchers can add it to their councils."
            action={
              <ScryButton href="/app/analysts" variant="primary" size="sm" className="rounded-[14px]">
                <span>Publish an Analyst</span>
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
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                        {isCommunity ? <Globe className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                        {isCommunity ? 'Public' : 'Scry'}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[#5A7063]">
                        {a.role.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <Link
                      href={`/analysts/${a.id}`}
                      className="mt-3 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                    >
                      {a.displayName}
                    </Link>
                    {isCommunity && a.creatorProfile && (
                      <div className="mt-0.5 text-[11.5px] text-[#64786C]">
                        Published by{' '}
                        <Link
                          href={`/researchers/${a.creatorProfile.userId}`}
                          className="font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                        >
                          {a.creatorProfile.displayName}
                        </Link>
                      </div>
                    )}
                    <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#526A5D]">
                      {a.description || 'Independent specialist contributing blind structured assessments to Scry research councils.'}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#EDF4EF] pt-3.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#64786C]">
                      <Users className="h-3.5 w-3.5 text-[#16A34A]" />
                      <span>
                        {usedBy} {usedBy === 1 ? 'person' : 'people'} used
                      </span>
                    </span>
                    <ScryButton href={`/analysts/${a.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                      <span>Inspect profile</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </ScryCard>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
