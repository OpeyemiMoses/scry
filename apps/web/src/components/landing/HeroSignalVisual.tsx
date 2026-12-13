'use client';

import { ArrowDownRight, ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { AssetAvatar } from '@/components/AssetAvatar';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { WriteInText } from '@/components/MotionPrimitives';
import { useScryTheme } from '@/components/providers/ThemeProvider';
import { formatPct, formatUsd, type LiveDossierDetail, type LiveMarketAsset } from '@/lib/api';

export function HeroSignalVisual({
  markets,
  featured,
}: {
  markets: LiveMarketAsset[];
  featured: LiveDossierDetail | null;
}) {
  const { isDark } = useScryTheme();
  const previewAssets = markets.slice(0, 3);

  return (
    <div className="relative mx-auto mt-12 max-w-[960px] pb-6 pt-2">
      {/* Subtle blended radial emerald light pool anchoring hero into next band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/2 h-[220px] w-[720px] max-w-[95vw] -translate-x-1/2 rounded-full bg-gradient-to-t from-[#16A34A]/14 via-[#4CD63C]/10 to-transparent blur-3xl"
      />

      <div className="relative grid grid-cols-1 items-center gap-5 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left Floating Card: Live Market Evidence */}
        <div className="scry-float-slow rounded-[22px] border border-[#E6EAE7] bg-white p-5 text-left shadow-[0_20px_50px_rgba(13,59,34,0.06)]">
          <div className="flex items-center justify-between gap-2 pb-3.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
              Live Market Evidence
            </span>
            <span className="h-2 w-2 rounded-full bg-[#4CD63C]" />
          </div>

          <div className="space-y-2.5">
            {(previewAssets.length > 0
              ? previewAssets
              : [
                  { id: 'solana', symbol: 'sol', name: 'Solana', current_price: null, price_change_percentage_24h: null, market_cap: null, market_cap_rank: 5, total_volume: null },
                  { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', current_price: null, price_change_percentage_24h: null, market_cap: null, market_cap_rank: 1, total_volume: null },
                  { id: 'ethereum', symbol: 'eth', name: 'Ethereum', current_price: null, price_change_percentage_24h: null, market_cap: null, market_cap_rank: 2, total_volume: null },
                ]
            ).map((asset) => {
              const pct = asset.price_change_percentage_24h;
              const pos = pct !== null && pct >= 0;
              return (
                <div
                  key={asset.id}
                  className="flex items-center justify-between rounded-[14px] bg-[#F8F9F8] px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <AssetAvatar
                      src={asset.image}
                      id={asset.id}
                      symbol={asset.symbol}
                      name={asset.name}
                      size={28}
                    />
                    <div>
                      <div className="text-[13px] font-semibold text-[#0D3B22]">{asset.name}</div>
                      <div className="font-mono text-[10px] uppercase text-[#64786C]">
                        {asset.symbol}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="tabular-nums text-[13px] font-semibold text-[#0D3B22]">
                      {formatUsd(asset.current_price)}
                    </div>
                    {pct !== null && (
                      <div
                        className={`inline-flex items-center gap-0.5 font-mono text-[10.5px] font-semibold ${
                          pos ? 'text-[#15803D]' : 'text-[#B63B37]'
                        }`}
                      >
                        {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {formatPct(pct)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3.5 border-t border-[#F0F2F1] pt-3">
            <CoinGeckoAttribution />
          </div>
        </div>

        {/* Center Animated Convergence Prism */}
        <div className="relative flex flex-col items-center justify-center py-2">
          <svg
            viewBox="0 0 180 120"
            className="hidden h-[110px] w-[160px] lg:block"
            fill="none"
            aria-hidden="true"
          >
            {/* Incoming independent analyst signal curves */}
            <path d="M 4 22 C 48 22, 58 60, 88 60" stroke="#16A34A" strokeWidth="1.8" strokeOpacity="0.45" className="scry-flow-line" />
            <path d="M 4 60 L 88 60" stroke="#4CD63C" strokeWidth="2.2" className="scry-flow-line" />
            <path d="M 4 98 C 48 98, 58 60, 88 60" stroke="#0D3B22" strokeWidth="1.8" strokeOpacity="0.35" className="scry-flow-line" />
            {/* Outgoing verified verdict beam */}
            <path d="M 92 60 L 176 60" stroke="#16A34A" strokeWidth="2.4" className="scry-flow-line" />
          </svg>

          <div className="lg:absolute flex h-20 w-20 items-center justify-center rounded-[24px] border border-[#DCE8DF] bg-white shadow-[0_18px_46px_rgba(22,163,74,0.16)]">
            <ScryLogo variant="mark" theme={isDark ? 'dark' : 'light'} height={42} />
          </div>

          <span className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#15803D] lg:mt-2">
            <WriteInText text="Independent Synthesis" immediate delayMs={420} speedMs={28} />
          </span>
        </div>

        {/* Right Floating Card: Structured Verdict & Public Record */}
        <div className="scry-float-delay rounded-[22px] border border-[#E6EAE7] bg-white p-5 text-left shadow-[0_20px_50px_rgba(13,59,34,0.06)]">
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
              Verified Verdict
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
              <CheckCircle2 className="h-3 w-3" />
              <span>Verified</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <AssetAvatar
              id={featured?.assets?.[0]?.coingeckoId || 'solana'}
              symbol={featured?.assets?.[0]?.symbol || 'sol'}
              name={featured?.assets?.[0]?.name || 'Solana'}
              size={34}
            />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[#0D3B22]">
                {featured?.title || 'Solana 7-Day Market Structure Review'}
              </div>
              <div className="text-[11.5px] text-[#64786C]">
                Blind multi-analyst assessment
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-[14px] bg-[#F8F9F8] p-3">
            <div>
              <div className="text-[10.5px] text-[#64786C]">Conclusion</div>
              <div className="mt-0.5 text-[14px] font-semibold capitalize text-[#0D3B22]">
                {(featured?.verdict || 'bullish').replace(/_/g, ' ')}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] text-[#64786C]">Confidence</div>
              <div className="mt-0.5 tabular-nums text-[14px] font-semibold text-[#15803D]">
                {featured ? `${Math.round(featured.confidence * 100)}%` : '68%'}
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-[#F0F2F1] pt-3 text-[11.5px] text-[#556B5E]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0D3B22]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
              <span>Timestamped on Solana</span>
            </span>
            <span className="text-[#15803D]">Inspectable</span>
          </div>
        </div>
      </div>
    </div>
  );
}
