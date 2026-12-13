'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { AssetAvatar } from '@/components/AssetAvatar';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { SkeletonMarketGrid } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveMarketAsset } from '@/lib/api';

function AppMarketsInner() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get('q') || '');
  const [assets, setAssets] = useState<LiveMarketAsset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveMarketAsset[]>('/api/v1/markets/assets?per_page=24').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAssets(res.data);
      setLoading(false);
    });
  }, []);

  const filtered = query.trim()
    ? assets.filter(
        (a) =>
          a.name.toLowerCase().includes(query.toLowerCase()) ||
          a.symbol.toLowerCase().includes(query.toLowerCase())
      )
    : assets;

  return (
    <AppShell
      title="Markets"
      subtitle="Live spot prices, market depth, and instant research launchpad."
      loadingSidebar={loading}
      action={<CoinGeckoAttribution showGeckoTerminal />}
    >
      <div className="relative max-w-[420px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8F83]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter tracked markets..."
          className="h-11 w-full rounded-[14px] border border-[#E6EAE7] bg-white pl-10 pr-4 text-[13.5px] focus:border-[#16A34A] focus:outline-none"
        />
      </div>

      {loading ? (
        <SkeletonMarketGrid count={9} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => {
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
                  <ScryButton href={`/app/research/new?asset=${encodeURIComponent(asset.id)}`} variant="secondary" size="sm">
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
