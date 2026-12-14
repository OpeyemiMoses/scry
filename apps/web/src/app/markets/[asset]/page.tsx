'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, FlaskConical, ShieldCheck, Star } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { MarketChart } from '@/components/app/MarketChart';
import { StatePanel } from '@/components/app/StatePanel';
import { SkeletonCard, SkeletonChart } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveDossierSummary } from '@/lib/api';

interface CoinDetailPayload {
  id: string;
  symbol: string;
  name: string;
  image?: { large?: string; small?: string; thumb?: string };
  market_cap_rank?: number | null;
  market_data?: {
    current_price?: { usd?: number };
    market_cap?: { usd?: number };
    fully_diluted_valuation?: { usd?: number };
    total_volume?: { usd?: number };
    high_24h?: { usd?: number };
    low_24h?: { usd?: number };
    price_change_percentage_24h?: number;
  };
}

export default function AssetIntelligencePage({
  params,
}: {
  params: Promise<{ asset: string }>;
}) {
  const { asset } = use(params);
  const { user, loginWithPrivy } = useScryAuth();
  const [detail, setDetail] = useState<CoinDetailPayload | null>(null);
  const [related, setRelated] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [watchlisted, setWatchlisted] = useState(false);
  const [savingWatchlist, setSavingWatchlist] = useState(false);

  const handleSaveWatchlist = async () => {
    if (!detail) return;
    if (!user) {
      loginWithPrivy();
      return;
    }
    setSavingWatchlist(true);
    try {
      const listRes = await clientApiFetch<Array<{ id: string; name: string; items?: Array<{ itemType: string; itemId: string }> }>>(
        '/api/v1/watchlists'
      );
      const firstList = listRes.ok && Array.isArray(listRes.data) ? listRes.data[0] : null;
      if (firstList) {
        const current = firstList.items || [];
        if (!current.some((i) => i.itemId === detail.id)) {
          await clientApiFetch(`/api/v1/watchlists/${firstList.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              items: [...current, { itemType: 'asset', itemId: detail.id }],
            }),
          });
        }
      } else {
        await clientApiFetch('/api/v1/watchlists', {
          method: 'POST',
          body: JSON.stringify({
            name: 'My Watchlist',
            items: [{ itemType: 'asset', itemId: detail.id }],
          }),
        });
      }
      setWatchlisted(true);
    } finally {
      setSavingWatchlist(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      clientApiFetch<CoinDetailPayload>(`/api/v1/markets/assets/${encodeURIComponent(asset)}`),
      clientApiFetch<LiveDossierSummary[]>(`/api/v1/markets/assets/${encodeURIComponent(asset)}/research`),
    ]).then(([dRes, rRes]) => {
      if (!active) return;
      if (dRes.ok && dRes.data) {
        setDetail(dRes.data);
      } else {
        setError(dRes.error?.message || 'Unable to load asset market data.');
      }
      if (rRes.ok && Array.isArray(rRes.data)) setRelated(rRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [asset]);

  const md = detail?.market_data;
  const pct24 = md?.price_change_percentage_24h ?? null;
  const positive = pct24 !== null && pct24 >= 0;

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <div className="space-y-6">
            <SkeletonCard lines={3} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <SkeletonCard lines={1} />
              <SkeletonCard lines={1} />
              <SkeletonCard lines={1} />
              <SkeletonCard lines={1} />
            </div>
            <SkeletonChart />
          </div>
        ) : error || !detail ? (
          <StatePanel
            mascotState="caution"
            title="Asset data unavailable"
            description={error || 'No matching market record was found for this asset.'}
            action={
              <ScryButton href="/markets" variant="primary" size="sm">
                <span>Back to Markets</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-5 rounded-[24px] border border-[#E6EAE7] bg-white p-6">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-3.5">
                  <AssetAvatar
                    src={detail.image?.large || detail.image?.small}
                    id={detail.id}
                    symbol={detail.symbol}
                    name={detail.name}
                    size={52}
                  />
                  <div>
                    <div className="text-[11px] font-medium text-[#64786C]">
                      Asset Intelligence · Rank #{detail.market_cap_rank ?? 'N/A'}
                    </div>
                    <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
                      {detail.name}{' '}
                      <span className="font-mono text-[16px] uppercase text-[#64786C]">
                        {detail.symbol}
                      </span>
                    </h1>
                  </div>
                </div>
                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <strong className="tabular-nums text-[34px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
                    {formatUsd(md?.current_price?.usd)}
                  </strong>
                  {pct24 !== null && (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-lg px-2.5 py-1 font-mono text-[12px] font-semibold tabular-nums ${
                        positive ? 'bg-[#EAF8EE] text-[#15803D]' : 'bg-[#FDEEEE] text-[#B63B37]'
                      }`}
                    >
                      {positive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                      {formatPct(pct24)} (24h)
                    </span>
                  )}
                </div>
                <CoinGeckoAttribution showGeckoTerminal />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={savingWatchlist}
                  onClick={() => void handleSaveWatchlist()}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[14px] border px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                    watchlisted
                      ? 'border-[#16A34A] bg-[#EAF8EE] text-[#15803D]'
                      : 'border-[#E6EAE7] bg-white text-[#0D3B22] hover:border-[#16A34A]'
                  }`}
                >
                  {watchlisted ? <Check className="h-4 w-4" /> : <Star className="h-4 w-4 text-[#16A34A]" />}
                  <span>{watchlisted ? 'In Watchlist' : savingWatchlist ? 'Saving...' : 'Watchlist'}</span>
                </button>
                <ScryButton
                  href={`/app/research/new?asset=${encodeURIComponent(detail.id)}`}
                  variant="primary"
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>Research {detail.symbol.toUpperCase()}</span>
                </ScryButton>
                <ScryButton href="/markets" variant="secondary">
                  <span>All Markets</span>
                  <ArrowRight className="h-4 w-4" />
                </ScryButton>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Market Cap', value: formatUsd(md?.market_cap?.usd) },
                { label: 'Fully Diluted Val.', value: formatUsd(md?.fully_diluted_valuation?.usd) },
                { label: '24h Trading Volume', value: formatUsd(md?.total_volume?.usd) },
                {
                  label: '24h Range',
                  value:
                    md?.low_24h?.usd && md?.high_24h?.usd
                      ? `${formatUsd(md.low_24h.usd)} / ${formatUsd(md.high_24h.usd)}`
                      : 'Unavailable',
                },
              ].map((stat) => (
                <ScryCard key={stat.label} hoverable={false} className="p-5">
                  <div className="text-[11px] font-medium text-[#64786C]">
                    {stat.label}
                  </div>
                  <div className="mt-1.5 tabular-nums text-[20px] font-semibold text-[#0D3B22]">
                    {stat.value}
                  </div>
                </ScryCard>
              ))}
            </div>

            <MarketChart assetId={detail.id} assetName={detail.name} initialDays="30" />

            <ScryCard hoverable={false}>
              <div className="flex items-center justify-between gap-3 border-b border-[#F0F2F1] pb-4">
                <h2 className="text-[18px] font-semibold text-[#0D3B22]">
                  Published Research on {detail.name} ({related.length})
                </h2>
                <ScryButton
                  href={`/app/research/new?asset=${encodeURIComponent(detail.id)}`}
                  variant="secondary"
                  size="sm"
                >
                  <span>Start new research</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>

              {related.length > 0 ? (
                <div className="mt-4 divide-y divide-[#F0F2F1]">
                  {related.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-0"
                    >
                      <div className="space-y-1">
                        <Link
                          href={`/dossiers/${d.id}`}
                          className="text-[15.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                        >
                          {d.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-3 text-[12px] capitalize text-[#556B5E]">
                          <span>
                            Verdict: {d.verdict.replace(/_/g, ' ')} · Confidence {Math.round(d.confidence * 100)}%
                          </span>
                          <DossierEngagementStats
                            reactionCount={d.reactionCount}
                            bookmarkCount={d.bookmarkCount}
                          />
                        </div>
                      </div>
                      <Link
                        href={`/verify/${d.id}`}
                        className="scry-underline-draw inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15803D]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Verify Record</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-[13.5px] text-[#556B5E]">
                  No public dossiers published for {detail.name} yet. Start an inquiry above to publish the first evidence-backed dossier.
                </p>
              )}
            </ScryCard>
          </>
        )}
      </main>

    </div>
  );
}
