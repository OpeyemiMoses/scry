'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CoinGeckoAttribution } from '../CoinGeckoAttribution';
import {
  formatPct,
  formatUsd,
  shortHash,
  SOLANA_NETWORK,
  SOLANA_PROGRAM_ID,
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
              'Inspecting 24h momentum, intraday range, and CoinGecko OHLC structure from the canonical snapshot.',
            confidence: featuredDossier?.confidence ?? 0.68,
          },
          {
            id: 'risk-preview',
            role: 'independent_skeptic',
            conclusion:
              'Auditing downside invalidation thresholds, liquidity depth, and missing catalyst evidence prior to verdict.',
            confidence: 0.62,
          },
        ];

  const activeSub = submissions[selectedAnalystIdx] || submissions[0];
  const commitment = featuredDossier?.commitments?.[0];
  const pct = activeAsset?.price_change_percentage_24h ?? null;
  const isPositive = pct !== null && pct >= 0;

  return (
    <div className="scry-panel">
      {/* Subtle top-right mint orb glow echoing reference card warmth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#C9F2D0]/70 blur-[2px]"
      />

      {/* Card Header */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-[#D6E4DA] pb-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0D3B22] font-mono text-[13px] font-bold uppercase text-[#69E64C]">
            {(activeAsset?.symbol || 'SOL').slice(0, 4)}
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#5A7063]">
              Live CoinGecko Snapshot
            </div>
            <div className="flex items-baseline gap-2">
              <strong className="text-[19px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                {activeAsset?.name || 'Solana'}
              </strong>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5A7063]">
                {activeAsset?.symbol?.toUpperCase() || 'SOL'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Asset Switcher */}
        {selectableMarkets.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectableMarkets.map((asset) => {
              const active = asset.id === activeAsset?.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAssetId(asset.id)}
                  className={`rounded-[11px] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition-colors ${
                    active
                      ? 'bg-[#0D3B22] text-white'
                      : 'bg-white text-[#4A6355] hover:bg-[#E8F5EB]'
                  }`}
                >
                  {asset.symbol}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Quote Row */}
      <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[18px] border border-[#D6E4DA] bg-white p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
            Market Reference Price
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
          <div className="mt-2 font-mono text-[10px] text-[#6A8174]">
            {fetchedAt
              ? `Retrieved ${new Date(fetchedAt).toUTCString().slice(17, 25)} UTC`
              : 'Live CoinGecko Analyst API'}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 rounded-[18px] border border-[#D6E4DA] bg-white p-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5A7063]">
              Market Cap
            </div>
            <div className="mt-1.5 tabular-nums text-[15px] font-semibold text-[#0D3B22]">
              {formatUsd(activeAsset?.market_cap)}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5A7063]">
              24h Volume
            </div>
            <div className="mt-1.5 tabular-nums text-[15px] font-semibold text-[#0D3B22]">
              {formatUsd(activeAsset?.total_volume)}
            </div>
          </div>
          <div className="col-span-2 border-t border-[#EDF4EF] pt-2 font-mono text-[10px] text-[#5A7063]">
            Rank #{activeAsset?.market_cap_rank ?? 'N/A'} · Canonical JSON snapshot hashed
          </div>
        </div>
      </div>

      {/* Independent Council Selector */}
      <div className="relative mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
            Independent Council Submissions
          </span>
          <span className="font-mono text-[10px] text-[#15803D]">
            Blind stage preserved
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
                className={`rounded-[16px] border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#16A34A] bg-white shadow-[0_6px_20px_rgba(22,163,74,0.08)]'
                    : 'border-[#D6E4DA] bg-white/75 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#0D3B22]">
                    {roleLabel}
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#15803D]">
                    {Math.round(sub.confidence * 100)}% conf.
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#4C6557]">
                  {sub.conclusion}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Onchain Commitment Proof Box */}
      <div className="relative mt-4 rounded-[18px] border border-[#C6E4CE] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#15803D]">
            <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
            <span>Solana {SOLANA_NETWORK} Commitment</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#15803D]">
            <CheckCircle2 className="h-3 w-3" />
            <span>Immutable Hash</span>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-lg bg-[#F5F9F5] px-3 py-2">
            <span className="text-[#5A7063]">SHA-256 Digest</span>
            <span className="font-mono font-medium text-[#0D3B22]">
              {shortHash(commitment?.contentHash || 'e99maz6fth1hyt1x2nioxuufscowduqtnv', 8, 6)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[#F5F9F5] px-3 py-2">
            <span className="text-[#5A7063]">Anchor Program</span>
            <span className="font-mono font-medium text-[#0D3B22]">
              {shortHash(SOLANA_PROGRAM_ID, 6, 5)}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <footer className="relative mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D6E4DA] pt-3.5">
        <CoinGeckoAttribution showGeckoTerminal />
        <Link
          href={
            featuredDossier
              ? `/verify/${featuredDossier.id}`
              : `/markets/${activeAsset?.id || 'solana'}`
          }
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#16A34A] transition-colors hover:text-[#0D3B22]"
        >
          <span>Inspect verification</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </div>
  );
}
