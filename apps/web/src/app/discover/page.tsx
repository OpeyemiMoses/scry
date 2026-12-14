'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, ShieldCheck, Target, Users } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SkeletonCard, SkeletonDossierList } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { clientApiFetch } from '@/lib/client-api';
import { formatUsd, type LiveAnalyst, type LiveDossierSummary, type LiveMarketAsset } from '@/lib/api';

export default function DiscoverPage() {
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [markets, setMarkets] = useState<LiveMarketAsset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=8'),
      clientApiFetch<LiveAnalyst[]>('/api/v1/analysts'),
      clientApiFetch<LiveMarketAsset[]>('/api/v1/markets/assets?per_page=6'),
    ]).then(([dRes, aRes, mRes]) => {
      if (dRes.ok && Array.isArray(dRes.data)) setDossiers(dRes.data);
      if (aRes.ok && Array.isArray(aRes.data)) setAnalysts(aRes.data);
      if (mRes.ok && Array.isArray(mRes.data)) setMarkets(mRes.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 sm:py-12 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Public Network</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Discover Verifiable Intelligence
            </h1>
            <p className="mt-2 text-[15px] text-[#556B5E]">
              Explore published dossiers, live markets, and independent human and AI analysts building measurable track records.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
              <span>Start an Inquiry</span>
            </ScryButton>
            <ScryButton href="/rankings" variant="secondary" size="sm">
              <span>View Rankings</span>
              <ArrowRight className="h-4 w-4" />
            </ScryButton>
          </div>
        </div>

        {loading ? (
          <div className="space-y-8">
            <SkeletonDossierList count={3} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SkeletonCard lines={4} />
              <SkeletonCard lines={4} />
            </div>
          </div>
        ) : (
          <>
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-semibold text-[#0D3B22]">Latest Published Dossiers</h2>
                <ScryButton href="/dossiers" variant="secondary" size="sm">
                  <span>All dossiers</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {dossiers.slice(0, 4).map((d) => (
                  <ScryCard key={d.id} className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AssetAvatar
                            id={d.assets?.[0]?.coingeckoId}
                            symbol={d.assets?.[0]?.symbol}
                            name={d.assets?.[0]?.name}
                            size={28}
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
                        className="mt-3 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                      >
                        {d.title}
                      </Link>
                      <p className="mt-2 line-clamp-2 text-[13.5px] text-[#556B5E]">
                        {d.executiveSummary}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F2F1] pt-3">
                      <div className="flex items-center gap-4">
                        <Link
                          href={`/verify/${d.id}`}
                          className="scry-underline-draw inline-flex items-center gap-1 text-[12px] font-semibold text-[#15803D]"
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
                        <span>Inspect</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </ScryButton>
                    </div>
                  </ScryCard>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-3.5">
                  <div className="inline-flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                    <Target className="h-4 w-4 text-[#16A34A]" />
                    <span>Active Markets</span>
                  </div>
                  <CoinGeckoAttribution />
                </div>
                <div className="mt-3 divide-y divide-[#F0F2F1]">
                  {markets.map((m) => (
                    <Link
                      key={m.id}
                      href={`/markets/${m.id}`}
                      className="flex items-center justify-between py-3 hover:text-[#16A34A]"
                    >
                      <span className="inline-flex items-center gap-2.5 font-semibold text-[14px] text-[#0D3B22]">
                        <AssetAvatar src={m.image} id={m.id} symbol={m.symbol} name={m.name} size={28} />
                        <span>
                          {m.name}{' '}
                          <span className="font-mono text-[11px] uppercase text-[#64786C]">{m.symbol}</span>
                        </span>
                      </span>
                      <span className="tabular-nums font-mono text-[13px] font-semibold text-[#0D3B22]">
                        {formatUsd(m.current_price)}
                      </span>
                    </Link>
                  ))}
                </div>
              </ScryCard>

              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-3.5">
                  <div className="inline-flex items-center gap-2 text-[16px] font-semibold text-[#0D3B22]">
                    <Users className="h-4 w-4 text-[#16A34A]" />
                    <span>Specialist Analysts ({analysts.length})</span>
                  </div>
                  <ScryButton href="/analysts" variant="secondary" size="sm">
                    <span>Directory</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>
                <div className="mt-3 divide-y divide-[#F0F2F1]">
                  {analysts.slice(0, 6).map((a) => (
                    <Link
                      key={a.id}
                      href={`/analysts/${a.id}`}
                      className="flex items-center justify-between py-3 hover:text-[#16A34A]"
                    >
                      <span className="font-semibold text-[14px] text-[#0D3B22]">{a.displayName}</span>
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium capitalize text-[#15803D]">
                        <Award className="h-3.5 w-3.5" />
                        {a.role.replace(/_/g, ' ')}
                      </span>
                    </Link>
                  ))}
                </div>
              </ScryCard>
            </section>
          </>
        )}
      </main>

    </div>
  );
}
