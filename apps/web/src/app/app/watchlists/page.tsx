'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Plus, Star, Trash2, X } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { AssetAvatar } from '@/components/AssetAvatar';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { formatPct, formatUsd, type LiveMarketAsset } from '@/lib/api';

interface WatchlistItemEntry {
  itemType: string;
  itemId: string;
}

interface Watchlist {
  id: string;
  name: string;
  items?: WatchlistItemEntry[];
}

const ASSET_CHOICES = [
  { id: 'solana', label: 'Solana (SOL)' },
  { id: 'bitcoin', label: 'Bitcoin (BTC)' },
  { id: 'ethereum', label: 'Ethereum (ETH)' },
  { id: 'jupiter-exchange-solana', label: 'Jupiter (JUP)' },
  { id: 'raydium', label: 'Raydium (RAY)' },
  { id: 'bonk', label: 'Bonk (BONK)' },
  { id: 'chainlink', label: 'Chainlink (LINK)' },
  { id: 'aave', label: 'Aave (AAVE)' },
];

export default function AppWatchlistsPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [lists, setLists] = useState<Watchlist[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, LiveMarketAsset>>({});
  const [name, setName] = useState('');
  const [assetId, setAssetId] = useState('solana');
  const [addChoiceByList, setAddChoiceByList] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const res = await clientApiFetch<Watchlist[]>('/api/v1/watchlists');
    if (res.ok && Array.isArray(res.data)) {
      setLists(res.data);
      const assetIds = Array.from(
        new Set(
          res.data
            .flatMap((w) => w.items || [])
            .filter((i) => i.itemType === 'asset' && i.itemId)
            .map((i) => i.itemId)
        )
      );
      if (assetIds.length > 0) {
        const mRes = await clientApiFetch<LiveMarketAsset[]>(
          `/api/v1/markets/assets?ids=${encodeURIComponent(assetIds.join(','))}&per_page=${Math.max(10, assetIds.length)}`
        );
        if (mRes.ok && Array.isArray(mRes.data)) {
          const map: Record<string, LiveMarketAsset> = {};
          for (const a of mRes.data) map[a.id] = a;
          setLivePrices(map);
        }
      }
    }
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      loginWithPrivy();
      return;
    }
    const res = await clientApiFetch('/api/v1/watchlists', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim() || 'Solana Core Assets',
        items: [{ itemType: 'asset', itemId: assetId }],
      }),
    });
    if (res.ok) {
      setName('');
      setNotice('Watchlist created with live CoinGecko tracking.');
      void load();
    } else {
      setNotice(res.error?.message || 'Unable to create watchlist.');
    }
  };

  const handleAddItem = async (w: Watchlist) => {
    const chosen = addChoiceByList[w.id] || 'bitcoin';
    const current = w.items || [];
    if (current.some((i) => i.itemId === chosen)) {
      setNotice(`${chosen.toUpperCase()} is already in "${w.name}".`);
      return;
    }
    const updatedItems = [...current, { itemType: 'asset', itemId: chosen }];
    const res = await clientApiFetch(`/api/v1/watchlists/${w.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ items: updatedItems }),
    });
    if (res.ok) {
      setNotice(`Added ${chosen.toUpperCase()} to "${w.name}".`);
      void load();
    }
  };

  const handleRemoveItem = async (w: Watchlist, itemId: string) => {
    const updatedItems = (w.items || []).filter((i) => i.itemId !== itemId);
    const res = await clientApiFetch(`/api/v1/watchlists/${w.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ items: updatedItems }),
    });
    if (res.ok) {
      void load();
    }
  };

  const handleDeleteList = async (id: string) => {
    const res = await clientApiFetch(`/api/v1/watchlists/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setLists((prev) => prev.filter((w) => w.id !== id));
      setNotice('Watchlist removed.');
    }
  };

  return (
    <AppShell
      title="Watchlists"
      subtitle="Track live CoinGecko prices, 24h changes, and jump directly into research for your watched assets."
      action={<CoinGeckoAttribution />}
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to manage watchlists"
          description="Sign in with Privy to create and sync custom asset watchlists across your global Scry account."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <ScryCard hoverable={false} className="self-start">
            <h2 className="text-[17px] font-semibold text-[#0D3B22]">New Watchlist</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Watchlist Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Solana DeFi & LSTs"
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Starting Asset</span>
                <select
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
                >
                  {ASSET_CHOICES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <Plus className="h-4 w-4" />
                <span>Create Watchlist</span>
              </ScryButton>
              {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
            </form>
          </ScryCard>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Star className="h-4 w-4 text-[#16A34A]" />
              <span>Your Watchlists ({lists.length})</span>
            </div>

            {lists.map((w) => (
              <ScryCard key={w.id} hoverable={false} className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-[#F0F2F1] pb-3">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#0D3B22]">{w.name}</h3>
                    <span className="text-[11.5px] text-[#64786C]">
                      {w.items?.length ?? 0} tracked assets
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteList(w.id)}
                    aria-label="Delete watchlist"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#7B8F83] hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  {(w.items || []).map((item) => {
                    const live = livePrices[item.itemId];
                    const pct = live?.price_change_percentage_24h ?? null;
                    const pos = pct !== null && pct >= 0;
                    return (
                      <div
                        key={item.itemId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#F8F9F8] px-3.5 py-2.5"
                      >
                        <Link
                          href={`/markets/${item.itemId}`}
                          className="flex items-center gap-2.5 hover:text-[#16A34A]"
                        >
                          <AssetAvatar
                            src={live?.image}
                            id={item.itemId}
                            symbol={live?.symbol || item.itemId}
                            name={live?.name || item.itemId}
                            size={30}
                          />
                          <div>
                            <div className="text-[13.5px] font-semibold text-[#0D3B22]">
                              {live?.name || item.itemId}
                            </div>
                            <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
                              {live?.symbol || item.itemId}
                            </div>
                          </div>
                        </Link>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="tabular-nums text-[14px] font-semibold text-[#0D3B22]">
                              {live ? formatUsd(live.current_price) : 'Loading...'}
                            </div>
                            {pct !== null && (
                              <span
                                className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                                  pos ? 'text-[#15803D]' : 'text-[#B63B37]'
                                }`}
                              >
                                {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                                {formatPct(pct)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRemoveItem(w, item.itemId)}
                            aria-label={`Remove ${item.itemId}`}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#7B8F83] hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add another asset to this watchlist */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#F0F2F1] pt-3">
                  <select
                    value={addChoiceByList[w.id] || 'bitcoin'}
                    onChange={(e) =>
                      setAddChoiceByList((prev) => ({ ...prev, [w.id]: e.target.value }))
                    }
                    className="flex-1 rounded-[10px] border border-[#E6EAE7] bg-white px-3 py-2 text-[12.5px]"
                  >
                    {ASSET_CHOICES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                  <ScryButton
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => void handleAddItem(w)}
                    className="!min-h-[36px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Asset</span>
                  </ScryButton>
                </div>
              </ScryCard>
            ))}

            {lists.length === 0 && (
              <ScryCard hoverable={false}>
                <p className="text-[13.5px] text-[#556B5E]">
                  No watchlists saved yet. Create your first watchlist on the left to track live CoinGecko prices.
                </p>
              </ScryCard>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
