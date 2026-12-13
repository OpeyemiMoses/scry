'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpRight, FlaskConical, ShieldCheck } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { MarketChart } from '@/components/app/MarketChart';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveDossierSummary } from '@/lib/api';

interface CoinDetailPayload {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank?: number | null;
  categories?: string[];
  description?: { en?: string };
  market_data?: {
    current_price?: { usd?: number };
    market_cap?: { usd?: number };
    fully_diluted_valuation?: { usd?: number };
    total_volume?: { usd?: number };
    high_24h?: { usd?: number };
    low_24h?: { usd?: number };
    price_change_percentage_24h?: number;
    price_change_percentage_7d?: number;
    circulating_supply?: number;
    total_supply?: number | null;
  };
}

export default function AssetIntelligencePage({
  params,
}: {
  params: Promise<{ asset: string }>;
}) {
  const { asset } = use(params);
  const [detail, setDetail] = useState<CoinDetailPayload | null>(null);
  const [related, setRelated] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        setError(dRes.error?.message || 'Unable to load asset from CoinGecko API.');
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
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />

      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel
            mascotState="goggles"
            title={`Loading ${asset.toUpperCase()} intelligence...`}
            description="Retrieving live CoinGecko market metrics, supply data, and related Scry dossiers."
          />
        ) : error || !detail ? (
          <StatePanel
            mascotState="caution"
            title="Asset data unavailable"
            description={error || 'CoinGecko returned no matching market record for this identifier.'}
            action={
              <ScryButton href="/markets" variant="primary" size="sm">
                <span>Back to Markets</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            {/* Asset Header */}
            <div className="flex flex-wrap items-end justify-between gap-5 rounded-[24px] border border-[#D6E4DA] bg-white p-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0D3B22] font-mono text-[13px] font-bold uppercase text-[#69E64C]">
                    {detail.symbol.slice(0, 4)}
                  </span>
                  <div>
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[#5A7063]">
                      CoinGecko Asset Intelligence · Rank #{detail.market_cap_rank ?? 'N/A'}
                    </div>
                    <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
                      {detail.name}{' '}
                      <span className="font-mono text-[16px] uppercase text-[#5A7063]">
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

              <div className="flex flex-wrap items-center gap-3">
                <ScryButton
                  href={`/app/research/new?asset=${encodeURIComponent(detail.id)}`}
                  variant="primary"
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>Start Inquiry on {detail.symbol.toUpperCase()}</span>
                </ScryButton>
                <ScryButton href="/markets" variant="secondary">
                  <span>All Markets</span>
                  <ArrowRight className="h-4 w-4" />
                </ScryButton>
              </div>
            </div>

            {/* Key Market Structure Stats */}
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
                  <div className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
                    {stat.label}
                  </div>
                  <div className="mt-1.5 tabular-nums text-[20px] font-semibold text-[#0D3B22]">
                    {stat.value}
                  </div>
                </ScryCard>
              ))}
            </div>

            {/* Historical Chart */}
            <MarketChart assetId={detail.id} assetName={detail.name} initialDays="30" />

            {/* Related Scry Research Dossiers */}
            <ScryCard hoverable={false}>
              <div className="flex items-center justify-between gap-3 border-b border-[#E6EFE9] pb-4">
                <h2 className="text-[18px] font-semibold text-[#0D3B22]">
                  Published Scry Dossiers on {detail.name} ({related.length})
                </h2>
                <ScryButton
                  href={`/app/research/new?asset=${encodeURIComponent(detail.id)}`}
                  variant="secondary"
                  size="sm"
                  className="!min-h-0 !px-0"
                >
                  <span>Publish new research</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>

              {related.length > 0 ? (
                <div className="mt-4 divide-y divide-[#EDF4EF]">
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
                        <div className="font-mono text-[11px] text-[#5A7063]">
                          Verdict: {d.verdict.replace(/_/g, ' ')} · Confidence {Math.round(d.confidence * 100)}%
                        </div>
                      </div>
                      <Link
                        href={`/verify/${d.id}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-[#15803D]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Verify on Solana</span>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-[13.5px] text-[#5A7063]">
                  No public dossiers published for {detail.name} yet. Launch the Analyst Council above to create the first evidence-backed dossier.
                </p>
              )}
            </ScryCard>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
