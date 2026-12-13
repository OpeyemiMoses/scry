'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search } from 'lucide-react';
import { AssetAvatar } from '@/components/AssetAvatar';
import { clientApiFetch } from '@/lib/client-api';

export interface SelectedAsset {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  network?: string;
}

const POPULAR_ASSETS: SelectedAsset[] = [
  { id: 'solana', symbol: 'SOL', name: 'Solana', network: 'solana' },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', network: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', network: 'ethereum' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter', network: 'solana' },
  { id: 'raydium', symbol: 'RAY', name: 'Raydium', network: 'solana' },
  { id: 'bonk', symbol: 'BONK', name: 'Bonk', network: 'solana' },
  { id: 'pyth-network', symbol: 'PYTH', name: 'Pyth Network', network: 'solana' },
  { id: 'dogwifcoin', symbol: 'WIF', name: 'dogwifhat', network: 'solana' },
];

interface SearchCoinRow {
  id: string;
  name: string;
  symbol: string;
  large?: string;
  thumb?: string;
  market_cap_rank?: number | null;
}

export function AssetSearchPicker({
  value,
  onChange,
  placeholder = 'Search any CoinGecko asset (e.g. PYTH, WIF, RENDER, SUI)...',
  compact = false,
}: {
  value: SelectedAsset;
  onChange: (asset: SelectedAsset) => void;
  placeholder?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchCoinRow[]>([]);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    let active = true;
    const timer = setTimeout(() => {
      clientApiFetch<{ coins?: SearchCoinRow[] }>(
        `/api/v1/markets/search?q=${encodeURIComponent(q)}`
      ).then((res) => {
        if (!active) return;
        if (res.ok && Array.isArray(res.data?.coins)) {
          setResults(res.data.coins.slice(0, 15));
        } else {
          setResults([]);
        }
        setSearching(false);
      });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  const handleSelect = (item: SelectedAsset) => {
    onChange(item);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-[#E6EAE7] bg-white px-3 text-left transition-colors hover:border-[#16A34A] focus:border-[#16A34A] focus:outline-none ${
          compact ? 'py-2 text-[12.5px]' : 'py-2.5 text-[13px]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <AssetAvatar
            src={value.image}
            id={value.id}
            symbol={value.symbol}
            name={value.name}
            size={compact ? 22 : 24}
          />
          <span className="truncate font-semibold text-[#0D3B22]">{value.name}</span>
          <span className="shrink-0 font-mono text-[11px] uppercase text-[#64786C]">
            {value.symbol}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#64786C]" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-[16px] border border-[#DCE5DF] bg-white shadow-[0_18px_48px_rgba(13,59,34,0.14)]">
          <div className="border-b border-[#F0F2F1] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B8F83]" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="h-9 w-full rounded-[10px] border border-[#E6EAE7] bg-[#F8F9F8] pl-9 pr-8 text-[12.5px] text-[#122119] placeholder:text-[#7B8F83] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
              {searching && (
                <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#16A34A]" />
              )}
            </div>
          </div>

          <div className="max-h-[260px] overflow-y-auto p-1.5">
            {query.trim() ? (
              results.length > 0 ? (
                results.map((coin) => (
                  <button
                    key={coin.id}
                    type="button"
                    onClick={() =>
                      handleSelect({
                        id: coin.id,
                        symbol: coin.symbol.toUpperCase(),
                        name: coin.name,
                        image: coin.large || coin.thumb,
                        network: 'solana',
                      })
                    }
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-[#EAF8EE]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <AssetAvatar
                        src={coin.large || coin.thumb}
                        id={coin.id}
                        symbol={coin.symbol}
                        name={coin.name}
                        size={26}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-[#0D3B22]">
                          {coin.name}
                        </span>
                        <span className="font-mono text-[10.5px] uppercase text-[#64786C]">
                          {coin.symbol}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] text-[#64786C]">
                      {coin.market_cap_rank ? `#${coin.market_cap_rank}` : 'Token'}
                    </span>
                  </button>
                ))
              ) : searching ? (
                <div className="px-3 py-4 text-center text-[12.5px] text-[#556B5E]">
                  Searching CoinGecko catalog...
                </div>
              ) : (
                <div className="px-3 py-4 text-center text-[12.5px] text-[#556B5E]">
                  No tokens matched &ldquo;{query}&rdquo;. Try another symbol or name.
                </div>
              )
            ) : (
              <>
                <div className="px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7B8F83]">
                  Popular Assets (type to search 15,000+ CoinGecko tokens)
                </div>
                {POPULAR_ASSETS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => handleSelect(a)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-[#EAF8EE]"
                  >
                    <span className="flex items-center gap-2.5">
                      <AssetAvatar id={a.id} symbol={a.symbol} name={a.name} size={24} />
                      <span className="text-[13px] font-semibold text-[#0D3B22]">{a.name}</span>
                    </span>
                    <span className="font-mono text-[10.5px] uppercase text-[#64786C]">{a.symbol}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
