'use client';

import { useEffect, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface Watchlist {
  id: string;
  name: string;
  items?: Array<{ itemType: string; itemId: string }>;
}

export default function AppWatchlistsPage() {
  const { user, openAuthModal } = useScryAuth();
  const [lists, setLists] = useState<Watchlist[]>([]);
  const [name, setName] = useState('');
  const [assetId, setAssetId] = useState('solana');
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    if (!user) return;
    clientApiFetch<Watchlist[]>('/api/v1/watchlists').then((res) => {
      if (res.ok && Array.isArray(res.data)) setLists(res.data);
    });
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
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
      setNotice('Watchlist created.');
      load();
    } else {
      setNotice(res.error?.message || 'Unable to create watchlist.');
    }
  };

  return (
    <AppShell
      title="Watchlists"
      subtitle="Follow assets, researchers, AI analysts, and active forecasts in one view."
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to manage watchlists"
          description="Connect your Solana wallet or researcher account to save custom asset and researcher watchlists."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect Account</span></ScryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <ScryCard hoverable={false}>
            <h2 className="text-[17px] font-semibold text-[#0D3B22]">New Watchlist</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Solana DeFi & LSTs"
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
              <select value={assetId} onChange={(e) => setAssetId(e.target.value)} className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]">
                <option value="solana">Solana (SOL)</option>
                <option value="bitcoin">Bitcoin (BTC)</option>
                <option value="ethereum">Ethereum (ETH)</option>
                <option value="jupiter-exchange-solana">Jupiter (JUP)</option>
              </select>
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <Plus className="h-4 w-4" />
                <span>Create Watchlist</span>
              </ScryButton>
              {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
            </form>
          </ScryCard>

          <ScryCard hoverable={false}>
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Star className="h-4 w-4 text-[#16A34A]" />
              <span>Your Watchlists ({lists.length})</span>
            </div>
            <div className="mt-4 space-y-2.5">
              {lists.map((w) => (
                <div key={w.id} className="flex items-center justify-between rounded-[14px] bg-[#F5F9F5] p-4">
                  <span className="font-semibold text-[#0D3B22]">{w.name}</span>
                  <span className="font-mono text-[11px] text-[#5A7063]">{w.items?.length ?? 0} items</span>
                </div>
              ))}
              {lists.length === 0 && (
                <p className="text-[13px] text-[#5A7063]">No watchlists saved yet.</p>
              )}
            </div>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
