'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, ShieldCheck } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { SkeletonDossierList } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

export default function DossiersLibraryPage() {
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=50').then((res) => {
      if (res.ok && Array.isArray(res.data)) setDossiers(res.data);
      setLoading(false);
    });
  }, []);

  const filtered =
    categoryFilter === 'all'
      ? dossiers
      : dossiers.filter((d) => d.category === categoryFilter);

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 sm:py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Research Library</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Published Research Dossiers
            </h1>
            <p className="mt-2 text-[15px] text-[#556B5E]">
              Every published dossier preserves its live market snapshot, independent specialist debate, and permanent public verification record.
            </p>
          </div>
          <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
            <Plus className="h-4 w-4" />
            <span>Create Dossier</span>
          </ScryButton>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'directional_price', 'relative_performance', 'liquidity', 'risk_assessment', 'research_only'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-[12px] px-3.5 py-2 text-[12px] font-semibold capitalize transition-all ${
                  categoryFilter === cat
                    ? 'bg-[#0D3B22] text-white'
                    : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
                }`}
              >
                {cat.replace(/_/g, ' ')}
              </button>
            )
          )}
        </div>

        {loading ? (
          <SkeletonDossierList count={4} />
        ) : filtered.length === 0 ? (
          <StatePanel
            mascotState="idle"
            title="No dossiers match this category yet"
            description="Start a new Analyst Council inquiry to publish an inspectable dossier."
            action={
              <ScryButton href="/app/research/new" variant="primary" size="sm">
                <span>Start an Inquiry</span>
              </ScryButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filtered.map((d) => (
              <ScryCard key={d.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <AssetAvatar
                        id={d.assets?.[0]?.coingeckoId}
                        symbol={d.assets?.[0]?.symbol}
                        name={d.assets?.[0]?.name}
                        size={30}
                      />
                      <span className="text-[12px] font-semibold uppercase text-[#556B5E]">
                        {d.assets?.[0]?.symbol || 'Market'}
                      </span>
                    </div>
                    <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#15803D]">
                      {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                    </span>
                  </div>
                  <Link
                    href={`/dossiers/${d.id}`}
                    className="mt-3 block text-[18px] font-semibold leading-snug text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {d.title}
                  </Link>
                  <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-[#556B5E]">
                    {d.executiveSummary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F2F1] pt-3.5">
                  <div className="flex items-center gap-4">
                    <Link
                      href={`/verify/${d.id}`}
                      className="scry-underline-draw inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verify Record</span>
                    </Link>
                    <DossierEngagementStats
                      reactionCount={d.reactionCount}
                      bookmarkCount={d.bookmarkCount}
                    />
                  </div>
                  <ScryButton href={`/dossiers/${d.id}`} variant="secondary" size="sm">
                    <span>Read dossier</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>
              </ScryCard>
            ))}
          </div>
        )}
      </main>

    </div>
  );
}
