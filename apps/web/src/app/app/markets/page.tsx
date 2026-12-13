'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Loader2, Search } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { AssetAvatar } from '@/components/AssetAvatar';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveMarketAsset } from '@/lib/api';

interface SearchCoin {
  id: string;
  name: string;
  symbol: string;
  large?: string;
  thumb?: string;
  market_cap_rank?: number | null;
}

function AppMarketsInner() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [assets, setAssets] = useState<LiveMarketAsset[]>([]);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchCoin[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveMarketAsset[]>('/api/v1/markets/assets?per_page=30&page=1').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAssets(res.data);
      setLoading(false);
    });
  }, []);

  // Live full-catalog CoinGecko search across 15,000+ assets
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    let active = true;
    const timer = setTimeout(() => {
      clientApiFetch<{ coins?: SearchCoin[] }>(
        `/api/v1/markets/search?q=${encodeURIComponent(q)}`
      ).then((res) => {
        if (!active) return;
        if (res.ok && Array.isArray(res.data?.coins)) {
          setSearchResults(res.data.coins.slice(0, 24));
        } else {
          setSearchResults([]);
        }
        setSearching(false);
      });
    }, 280);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    const res = await clientApiFetch<LiveMarketAsset[]>(
      `/api/v1/markets/assets?per_page=30&page=${nextPage}`
    );
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      setAssets((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const fresh = res.data!.filter((a) => !seen.has(a.id));
        return [...prev, ...fresh];
      });
      setPage(nextPage);
    }
    setLoadingMore(false);
  };

  return (
    <AppShell
      title="Markets"
      subtitle="Search any of CoinGecko's 15,000+ live assets or browse top markets by capitalization."
      loadingSidebar={loading}
      action={<CoinGeckoAttribution showGeckoTerminal />}
    >
      <div className="relative max-w-[480px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8F83]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any token on CoinGecko (e.g. PYTH, WIF, RENDER, SUI, ONDO)..."
          className="h-11 w-full rounded-[14px] border border-[#E6EAE7] bg-white pl-10 pr-10 text-[13.5px] focus:border-[#16A34A] focus:outline-none"
        />
        {searching && (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#16A34A]" />
        )}
      </div>

      {/* Live Full-Catalog CoinGecko Search Matches */}
      {query.trim() && (
        <ScryCard hoverable={false} className="bg-[#FAFAFA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
              Live CoinGecko Search Results ({searchResults.length})
            </span>
            {searching && <span className="text-[12px] text-[#64786C]">Searching catalog...</span>}
          </div>

          {searchResults.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {searchResults.map((coin) => (
                <div
                  key={coin.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E6EAE7] bg-white px-3.5 py-3 transition-all hover:border-[#16A34A]"
                >
                  <Link href={`/markets/${coin.id}`} className="flex min-w-0 items-center gap-2.5">
                    <AssetAvatar
                      src={coin.large || coin.thumb}
                      id={coin.id}
                      symbol={coin.symbol}
                      name={coin.name}
                      size={30}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0D3B22]">
                        {coin.name}
                      </div>
                      <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
                        {coin.symbol} · {coin.market_cap_rank ? `#${coin.market_cap_rank}` : 'Token'}
                      </div>
                    </div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-3">
                    <Link
                      href={`/app/research/new?asset=${encodeURIComponent(coin.id)}&symbol=${encodeURIComponent(coin.symbol)}&name=${encodeURIComponent(coin.name)}`}
                      className="text-[12px] font-semibold text-[#16A34A] hover:text-[#0D3B22]"
                    >
                      Research
                    </Link>
                    <Link href={`/markets/${coin.id}`} aria-label={`Inspect ${coin.name}`}>
                      <ArrowRight className="h-4 w-4 text-[#0D3B22]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : !searching ? (
            <p className="mt-3 text-[13px] text-[#556B5E]">
              No tokens matched &ldquo;{query}&rdquo; on CoinGecko.
            </p>
          ) : null}
        </ScryCard>
      )}

      {loading ? (
        <SkeletonMarketGrid count={9} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => {
              const pct = asset.price_change_percentage_24h;
              const pos = pct !== null && pct >= 0;
              return (
                <ScryCard key={asset.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <AssetAvatar src={asset.image} id={asset.id} symbol={asset.symbol} name={asset.name} size={38} />
                        <div>
                          <div className="text-[14.5px] font-semibold text-[#0D3B22]">{asset.name}</div>
                          <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
                            {asset.symbol} · #{asset.market_cap_rank ?? 'N/A'}
                          </div>
                        </div>
                      </div>
                      {pct !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                            pos ? 'bg-[#EAF8EE] text-[#15803D]' : 'bg-[#FDEEEE] text-[#B63B37]'
                          }`}
                        >
                          {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          {formatPct(pct)}
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline justify-between">
                      <strong className="tabular-nums text-[22px] font-semibold text-[#0D3B22]">
                        {formatUsd(asset.current_price)}
                      </strong>
                      <span className="font-mono text-[11px] text-[#64786C]">
                        Vol {formatUsd(asset.total_volume)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#F0F2F1] pt-3">
                    <ScryButton
                      href={`/app/research/new?asset=${encodeURIComponent(asset.id)}&symbol=${encodeURIComponent(asset.symbol)}&name=${encodeURIComponent(asset.name)}`}
                      variant="secondary"
                      size="sm"
                    >
                      <span>Research</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                    <Link href={`/markets/${asset.id}`} className="text-[12.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]">
                      Full view
                    </Link>
                  </div>
                </ScryCard>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <ScryButton
              type="button"
              variant="soft"
              size="sm"
              onClick={() => void handleLoadMore()}
            >
              <span>{loadingMore ? 'Loading more assets...' : `Load More Assets (Showing ${assets.length})`}</span>
            </ScryButton>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function AppMarketsPage() {
  return (
    <Suspense fallback={null}>
      <AppMarketsInner />
    </Suspense>
  );
}
