'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AssetAvatar } from '../AssetAvatar';
import { CoinGeckoAttribution } from '../CoinGeckoAttribution';
import {
  formatPct,
  formatUsd,
  type LiveDossierDetail,
  type LiveMarketAsset,
} from '@/lib/api';

interface InteractiveProvenanceDemoProps {
  markets: LiveMarketAsset[];
  featuredDossier: LiveDossierDetail | null;
  fetchedAt: string | null;
}

export function InteractiveProvenanceDemo({
  markets,
  featuredDossier,
  fetchedAt,
}: InteractiveProvenanceDemoProps) {
  const selectableMarkets = markets.length > 0 ? markets.slice(0, 4) : [];
  const [selectedAssetId, setSelectedAssetId] = useState<string>(
    selectableMarkets[0]?.id || 'solana'
  );
  const [selectedAnalystIdx, setSelectedAnalystIdx] = useState(0);

  const activeAsset =
    selectableMarkets.find((m) => m.id === selectedAssetId) || selectableMarkets[0] || null;

  const submissions =
    featuredDossier?.analystSubmissions && featuredDossier.analystSubmissions.length > 0
      ? featuredDossier.analystSubmissions.slice(0, 2)
      : [
          {
            id: 'technical-preview',
            role: 'technical_analyst',
            conclusion:
              'Evaluating 24h momentum, trading range, and historical market structure from the preserved snapshot.',
            confidence: featuredDossier?.confidence ?? 0.68,
          },
          {
            id: 'risk-preview',
            role: 'independent_skeptic',
            conclusion:
              'Examining downside invalidation thresholds, liquidity depth, and missing catalyst evidence prior to verdict.',
            confidence: 0.62,
          },
        ];

  const pct = activeAsset?.price_change_percentage_24h ?? null;
  const isPositive = pct !== null && pct >= 0;

  return (
    <div className="scry-panel">
      {/* Subtle warm radial emerald mist accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#4CD63C]/12 blur-2xl"
      />

      {/* Card Header with Real Asset Image */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-[#E6EAE7] pb-4">
        <div className="flex items-center gap-3.5">
          <AssetAvatar
            src={activeAsset?.image}
            id={activeAsset?.id || 'solana'}
            symbol={activeAsset?.symbol || 'SOL'}
            name={activeAsset?.name || 'Solana'}
            size={44}
          />
          <div>
            <div className="text-[11px] font-medium text-[#64786C]">
              Live Market Snapshot
            </div>
            <div className="flex items-baseline gap-2">
              <strong className="text-[19px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                {activeAsset?.name || 'Solana'}
              </strong>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#64786C]">
                {activeAsset?.symbol?.toUpperCase() || 'SOL'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Asset Switcher with Mini Icons */}
        {selectableMarkets.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectableMarkets.map((asset) => {
              const active = asset.id === activeAsset?.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAssetId(asset.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-all duration-200 ${
                    active
                      ? 'bg-[#0D3B22] text-white shadow-sm'
                      : 'bg-white text-[#4A6355] hover:bg-[#EFF5F0]'
                  }`}
                >
                  <AssetAvatar
                    src={asset.image}
                    id={asset.id}
                    symbol={asset.symbol}
                    name={asset.name}
                    size={16}
                    className="border-0 shadow-none"
                  />
                  <span>{asset.symbol}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Quote Row */}
      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[18px] border border-[#E6EAE7] bg-white p-4">
          <div className="text-[11px] font-medium text-[#64786C]">
            Reference Price
          </div>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="tabular-nums text-[28px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              {formatUsd(activeAsset?.current_price)}
            </span>
            {pct !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                  isPositive
                    ? 'bg-[#EAF8EE] text-[#15803D]'
                    : 'bg-[#FDEEEE] text-[#B63B37]'
                }`}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {formatPct(pct)}
              </span>
            )}
          </div>
          <div className="mt-2 text-[11px] text-[#6A8174]">
            {fetchedAt
              ? `Updated ${new Date(fetchedAt).toUTCString().slice(17, 25)} UTC`
              : 'Live market price'}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 rounded-[18px] border border-[#E6EAE7] bg-white p-4">
          <div>
            <div className="text-[11px] font-medium text-[#64786C]">Market Cap</div>
            <div className="mt-1.5 tabular-nums text-[15px] font-semibold text-[#0D3B22]">
              {formatUsd(activeAsset?.market_cap)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#64786C]">24h Volume</div>
            <div className="mt-1.5 tabular-nums text-[15px] font-semibold text-[#0D3B22]">
              {formatUsd(activeAsset?.total_volume)}
            </div>
          </div>
          <div className="col-span-2 border-t border-[#F0F2F1] pt-2 text-[11px] text-[#64786C]">
            Rank #{activeAsset?.market_cap_rank ?? 'N/A'} · Preserved with research record
          </div>
        </div>
      </div>

      {/* Independent Council Selector */}
      <div className="relative mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#556B5E]">
            Independent Specialist Views
          </span>
          <span className="text-[11px] font-medium text-[#15803D]">
            Submitted blindly
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {submissions.map((sub, idx) => {
            const active = idx === selectedAnalystIdx;
            const roleLabel = sub.role.replace(/_/g, ' ');
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedAnalystIdx(idx)}
                className={`rounded-[16px] border p-3.5 text-left transition-all duration-200 ${
                  active
                    ? 'border-[#16A34A] bg-white shadow-[0_8px_24px_rgba(22,163,74,0.08)]'
                    : 'border-[#E6EAE7] bg-white/80 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold capitalize text-[#0D3B22]">
                    {roleLabel}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#15803D]">
                    {Math.round(sub.confidence * 100)}%
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#556B5E]">
                  {sub.conclusion}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Human-Readable Public Verification Proof Box */}
      <div className="relative mt-4 rounded-[18px] border border-[#D4E9DA] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0D3B22]">
            <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
            <span>Public Verification Seal</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
            <CheckCircle2 className="h-3 w-3" />
            <span>Locked on Solana</span>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-[#F8F9F8] px-3 py-2">
            <span className="text-[#64786C]">Evidence Integrity</span>
            <span className="font-semibold text-[#15803D]">Tamper-proof</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#F8F9F8] px-3 py-2">
            <span className="text-[#64786C]">Revision History</span>
            <span className="font-semibold text-[#0D3B22]">Fully inspectable</span>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <footer className="relative mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EAE7] pt-3.5">
        <CoinGeckoAttribution showGeckoTerminal />
        <Link
          href={
            featuredDossier
              ? `/verify/${featuredDossier.id}`
              : `/markets/${activeAsset?.id || 'solana'}`
          }
          className="scry-underline-draw inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#16A34A] transition-colors hover:text-[#0D3B22]"
        >
          <span>Inspect record</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </div>
  );
}
