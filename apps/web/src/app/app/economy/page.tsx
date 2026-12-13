'use client';

import { useEffect, useState } from 'react';
import { Coins, Plus } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface Bounty {
  id: string;
  title: string;
  description: string;
  rewardAmount: string;
  rewardAsset: string;
  status: string;
}

export default function AppEconomyPage() {
  const { user, openAuthModal } = useScryAuth();
  const [bounties, setBounties] = useState<Bounty[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rewardAmount, setRewardAmount] = useState('0.25');
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    clientApiFetch<Bounty[]>('/api/v1/economy/bounties').then((res) => {
      if (res.ok && Array.isArray(res.data)) setBounties(res.data);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateBounty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const res = await clientApiFetch('/api/v1/economy/bounties', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim() || 'Solana DEX Pool Liquidity Audit',
        description: description.trim() || 'Deliver an evidence-backed liquidity and holder concentration dossier.',
        deliverables: ['Published Scry dossier', 'CoinGecko + GeckoTerminal evidence snapshot'],
        acceptanceCriteria: 'Verified Solana Devnet commitment with complete invalidation rules.',
        rewardAmount,
        rewardAsset: 'SOL',
        deadlineAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    });
    if (res.ok) {
      setTitle('');
      setDescription('');
      setNotice('Research bounty created on Solana Devnet.');
      load();
    } else {
      setNotice(res.error?.message || 'Unable to create bounty.');
    }
  };

  return (
    <AppShell
      title="Research Economy & Bounties"
      subtitle="Fund independent research bounties and subscriptions on Solana without ever biasing calibration rankings."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Post Research Bounty</h2>
          <form onSubmit={handleCreateBounty} className="mt-4 space-y-3.5">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bounty title (e.g. JUP Tokenomics & Liquidity Audit)" className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]" />
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe deliverables and objective acceptance criteria (never pay for a directional verdict)..." className="w-full rounded-[12px] border border-[#D6E4DA] bg-[#F5F9F5] p-3 text-[13px]" />
            <input type="text" value={rewardAmount} onChange={(e) => setRewardAmount(e.target.value)} placeholder="Reward in SOL (Devnet)" className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 font-mono text-[13px]" />
            <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
              <Plus className="h-4 w-4" />
              <span>Create Bounty</span>
            </ScryButton>
            {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
          </form>
        </ScryCard>

        <ScryCard hoverable={false}>
          <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
            <Coins className="h-4 w-4 text-[#16A34A]" />
            <span>Open Research Bounties ({bounties.length})</span>
          </div>
          <div className="mt-4 space-y-3">
            {bounties.map((b) => (
              <div key={b.id} className="rounded-[14px] border border-[#E4EFE7] bg-[#F8FCF9] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[14.5px] text-[#0D3B22]">{b.title}</span>
                  <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D]">
                    {b.rewardAmount} {b.rewardAsset}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-[#526A5D]">{b.description}</p>
              </div>
            ))}
            {bounties.length === 0 && <p className="text-[13px] text-[#5A7063]">No open bounties posted yet.</p>}
          </div>
        </ScryCard>
      </div>
    </AppShell>
  );
}
