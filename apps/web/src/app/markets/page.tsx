'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { AssetAvatar } from '@/components/AssetAvatar';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveMarketAsset } from '@/lib/api';

interface DexPool {
  id: string;
  attributes?: {
    name?: string;
    base_token_price_usd?: string;
    reserve_in_usd?: string;
    volume_usd?: { h24?: string };
  };
}

function MarketsContent() {
  const params = useSearchParams();
  const initialQuery = params.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [assets, setAssets] = useState<LiveMarketAsset[]>([]);
  const [pools, setPools] = useState<DexPool[]>([]);
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; name: string; symbol: string; large?: string; thumb?: string; market_cap_rank?: number | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'assets' | 'dex'>('assets');

  useEffect(() => {
    let active = true;
    Promise.all([
      clientApiFetch<LiveMarketAsset[]>('/api/v1/markets/assets?per_page=24'),
      clientApiFetch<{ data?: DexPool[] }>('/api/v1/markets/pools?network=solana&mode=trending'),
    ]).then(([aRes, pRes]) => {
      if (!active) return;
      if (aRes.ok && Array.isArray(aRes.data)) setAssets(aRes.data);
      if (pRes.ok && Array.isArray(pRes.data?.data)) setPools(pRes.data.data.slice(0, 12));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      clientApiFetch<{
        coins?: Array<{ id: string; name: string; symbol: string; large?: string; thumb?: string; market_cap_rank?: number | null }>;
      }>(`/api/v1/markets/search?q=${encodeURIComponent(q)}`).then((res) => {
        if (res.ok && Array.isArray(res.data?.coins)) {
          setSearchResults(res.data.coins.slice(0, 12));
        }
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />

      <main className="scry-container py-10 sm:py-12 space-y-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-[580px]">
            <span className="scry-eyebrow text-[#15803D]">Market Intelligence</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Live assets &amp; onchain liquidity.
            </h1>
            <p className="mt-2 text-[15px] text-[#556B5E]">
              Search any token, inspect real-time pricing and pool depth, and start evidence-backed inquiries.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:max-w-[400px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8F83]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by token name or symbol..."
                className="h-11 w-full rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] pl-10 pr-4 text-[13.5px] text-[#122119] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>
            <CoinGeckoAttribution showGeckoTerminal />
          </div>
        </div>

        {query.trim() && searchResults.length > 0 && (
          <ScryCard hoverable={false} className="bg-[#FAFAFA]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
              Search Matches ({searchResults.length})
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {searchResults.map((coin) => (
                <Link
                  key={coin.id}
                  href={`/markets/${coin.id}`}
                  className="flex items-center justify-between rounded-[14px] border border-[#E6EAE7] bg-white px-3.5 py-3 transition-all hover:border-[#16A34A]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AssetAvatar
                      src={coin.large || coin.thumb}
                      id={coin.id}
                      symbol={coin.symbol}
                      name={coin.name}
                      size={28}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0D3B22]">{coin.name}</div>
                      <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
                        {coin.symbol} · #{coin.market_cap_rank ?? 'N/A'}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#16A34A]" />
                </Link>
              ))}
            </div>
          </ScryCard>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('assets')}
            className={`rounded-[14px] px-4 py-2 text-[13px] font-semibold transition-all ${
              tab === 'assets'
                ? 'bg-[#0D3B22] text-white'
                : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
            }`}
          >
            Top Assets ({assets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('dex')}
            className={`rounded-[14px] px-4 py-2 text-[13px] font-semibold transition-all ${
              tab === 'dex'
                ? 'bg-[#0D3B22] text-white'
                : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
            }`}
          >
            Trending Solana Pools ({pools.length})
          </button>
        </div>

        {loading ? (
          <SkeletonMarketGrid count={9} />
        ) : tab === 'assets' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => {
              const pct = asset.price_change_percentage_24h;
              const positive = pct !== null && pct >= 0;
              return (
                <ScryCard key={asset.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <AssetAvatar
                          src={asset.image}
                          id={asset.id}
                          symbol={asset.symbol}
                          name={asset.name}
                          size={40}
                        />
                        <div>
                          <div className="text-[15px] font-semibold text-[#0D3B22]">{asset.name}</div>
                          <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
                            {asset.symbol} · Rank #{asset.market_cap_rank ?? 'N/A'}
                          </div>
                        </div>
                      </div>
                      {pct !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                            positive ? 'bg-[#EAF8EE] text-[#15803D]' : 'bg-[#FDEEEE] text-[#B63B37]'
                          }`}
                        >
                          {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          {formatPct(pct)}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-2">
                      <strong className="tabular-nums text-[24px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                        {formatUsd(asset.current_price)}
                      </strong>
                      <span className="font-mono text-[11px] text-[#64786C]">
                        MCap {formatUsd(asset.market_cap)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F0F2F1] pt-3.5">
                    <ScryButton
                      href={`/app/research/new?asset=${encodeURIComponent(asset.id)}`}
                      variant="secondary"
                      size="sm"
                    >
                      <span>Research asset</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                    <ScryButton href={`/markets/${asset.id}`} variant="soft" size="sm" className="!min-h-[34px] !px-3.5">
                      <span>Inspect</span>
                    </ScryButton>
                  </div>
                </ScryCard>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pools.map((pool) => {
              const attr = pool.attributes;
              const reserve = attr?.reserve_in_usd ? Number(attr.reserve_in_usd) : null;
              const vol24 = attr?.volume_usd?.h24 ? Number(attr.volume_usd.h24) : null;
              const price = attr?.base_token_price_usd ? Number(attr.base_token_price_usd) : null;
              return (
                <ScryCard key={pool.id} hoverable={false}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#15803D]">
                    Solana Liquidity Pool
                  </div>
                  <div className="mt-1.5 text-[16px] font-semibold text-[#0D3B22]">
                    {attr?.name || pool.id}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-[14px] bg-[#F8F9F8] p-3.5 text-[12px]">
                    <div>
                      <div className="text-[#64786C]">Base Price</div>
                      <div className="mt-0.5 tabular-nums font-semibold text-[#0D3B22]">{formatUsd(price)}</div>
                    </div>
                    <div>
                      <div className="text-[#64786C]">Liquidity</div>
                      <div className="mt-0.5 tabular-nums font-semibold text-[#15803D]">{formatUsd(reserve)}</div>
                    </div>
                    <div className="col-span-2 border-t border-[#ECEFEF] pt-2 text-[#64786C]">
                      24h Volume: <strong className="text-[#0D3B22]">{formatUsd(vol24)}</strong>
                    </div>
                  </div>
                </ScryCard>
              );
            })}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

export default function MarketsPage() {
  return (
    <Suspense fallback={<SkeletonMarketGrid count={6} />}>
      <MarketsContent />
    </Suspense>
  );
}
