'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, ShieldCheck } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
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
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />

      <main className="scry-container py-10 sm:py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Research Library</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Published Research Dossiers
            </h1>
            <p className="mt-2 text-[15px] text-[#526A5D]">
              Every published dossier preserves its CoinGecko evidence snapshot, independent analyst debate, and cryptographic Solana commitment.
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
                className={`rounded-[12px] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#0D3B22] text-white'
                    : 'border border-[#D6E4DA] bg-white text-[#4A6456] hover:border-[#9ED4AE]'
                }`}
              >
                {cat.replace(/_/g, ' ')}
              </button>
            )
          )}
        </div>

        {loading ? (
          <StatePanel
            mascotState="walk"
            title="Loading research library..."
            description="Fetching published dossiers and Solana commitment metadata."
          />
        ) : filtered.length === 0 ? (
          <StatePanel
            mascotState="idle"
            title="No dossiers match this filter"
            description="Launch a new Analyst Council inquiry to publish an inspectable dossier."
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
                    <span className="rounded-md bg-[#0D3B22] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#69E64C]">
                      {d.assets?.[0]?.symbol || 'MULTI'}
                    </span>
                    <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-[#15803D]">
                      {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                    </span>
                  </div>
                  <Link
                    href={`/dossiers/${d.id}`}
                    className="mt-3 block text-[18px] font-semibold leading-snug text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {d.title}
                  </Link>
                  <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-[#526A5D]">
                    {d.executiveSummary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EDF4EF] pt-3.5">
                  <Link
                    href={`/verify/${d.id}`}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verify Onchain</span>
                  </Link>
                  <ScryButton href={`/dossiers/${d.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                    <span>Read dossier</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>
              </ScryCard>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
