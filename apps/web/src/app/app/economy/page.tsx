'use client';

import { useEffect, useState } from 'react';
import { Coins, Plus, Send } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface Bounty {
  id: string;
  title: string;
  description: string;
  researchCategory?: string;
  rewardLamports: string;
  rewardCurrency: string;
  status: string;
  deadlineAt?: string;
}

export default function AppEconomyPage() {
  const { user, openAuthModal } = useScryAuth();
  const [bounties, setBounties] = useState<Bounty[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rewardSol, setRewardSol] = useState('0.25');
  const [notice, setNotice] = useState<string | null>(null);
  const [submitSummaryByBounty, setSubmitSummaryByBounty] = useState<Record<string, string>>({});
  const [submitNoticeByBounty, setSubmitNoticeByBounty] = useState<Record<string, string>>({});

  const load = () => {
    clientApiFetch<Bounty[]>('/api/v1/bounties').then((res) => {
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
    setNotice(null);
    const lamports = Math.max(10_000_000, Math.round((Number(rewardSol) || 0.25) * 1_000_000_000));
    const descText =
      description.trim().length >= 20
        ? description.trim()
        : 'Deliver an evidence-backed liquidity, volume, and risk dossier grounded in preserved CoinGecko data.';
    const res = await clientApiFetch('/api/v1/bounties', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim().length >= 5 ? title.trim() : 'Solana DEX Pool Liquidity Audit',
        description: descText,
        researchCategory: 'liquidity',
        deliverables: ['Published Scry dossier', 'CoinGecko + GeckoTerminal evidence snapshot'],
        acceptanceCriteria: 'Verified Solana Devnet commitment with complete invalidation rules.',
        rewardLamports: String(lamports),
        rewardCurrency: 'SOL',
        deadlineAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    });
    if (res.ok) {
      setTitle('');
      setDescription('');
      setNotice('Research bounty created and listed for independent analysts.');
      load();
    } else {
      setNotice(res.error?.message || 'Unable to create bounty.');
    }
  };

  const handleSubmitBounty = async (bountyId: string) => {
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const summary = (submitSummaryByBounty[bountyId] || '').trim();
    if (summary.length < 10) {
      setSubmitNoticeByBounty((p) => ({
        ...p,
        [bountyId]: 'Please enter at least 10 characters summarizing your contribution.',
      }));
      return;
    }
    const res = await clientApiFetch(`/api/v1/bounties/${bountyId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ summary }),
    });
    if (res.ok) {
      setSubmitSummaryByBounty((p) => ({ ...p, [bountyId]: '' }));
      setSubmitNoticeByBounty((p) => ({
        ...p,
        [bountyId]: 'Contribution submitted for review.',
      }));
    } else {
      setSubmitNoticeByBounty((p) => ({
        ...p,
        [bountyId]: res.error?.message || 'Unable to submit contribution.',
      }));
    }
  };

  const formatSol = (lamportsStr: string) => {
    const n = Number(lamportsStr || '0');
    if (Number.isNaN(n)) return '0';
    return (n / 1_000_000_000).toFixed(2);
  };

  return (
    <AppShell
      title="Research Economy & Bounties"
      subtitle="Fund independent research bounties and submit verified dossiers without ever biasing calibration rankings."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <ScryCard hoverable={false} className="self-start">
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Post Research Bounty</h2>
          <form onSubmit={handleCreateBounty} className="mt-4 space-y-3.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Bounty title (e.g. JUP Tokenomics & Liquidity Audit)"
              className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
            />
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe deliverables and objective acceptance criteria (min 20 chars, never pay for a directional verdict)..."
              className="w-full rounded-[12px] border border-[#E6EAE7] bg-[#F8F9F8] p-3 text-[13px]"
            />
            <input
              type="number"
              step="0.05"
              min="0.01"
              value={rewardSol}
              onChange={(e) => setRewardSol(e.target.value)}
              placeholder="Reward in SOL (Devnet)"
              className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 font-mono text-[13px]"
            />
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
          <div className="mt-4 space-y-4">
            {bounties.map((b) => (
              <div key={b.id} className="rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[14.5px] text-[#0D3B22]">{b.title}</span>
                  <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D]">
                    {formatSol(b.rewardLamports)} {b.rewardCurrency || 'SOL'}
                  </span>
                </div>
                <p className="text-[13px] text-[#556B5E]">{b.description}</p>
                <div className="flex flex-col gap-2 border-t border-[#ECEFEF] pt-3 sm:flex-row">
                  <input
                    type="text"
                    value={submitSummaryByBounty[b.id] || ''}
                    onChange={(e) =>
                      setSubmitSummaryByBounty((p) => ({ ...p, [b.id]: e.target.value }))
                    }
                    placeholder="Submit your research findings or dossier reference..."
                    className="flex-1 rounded-[10px] border border-[#E6EAE7] bg-white px-3 py-2 text-[12.5px]"
                  />
                  <ScryButton
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => void handleSubmitBounty(b.id)}
                    className="!min-h-[36px]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Submit</span>
                  </ScryButton>
                </div>
                {submitNoticeByBounty[b.id] && (
                  <p className="text-[12px] text-[#15803D]">{submitNoticeByBounty[b.id]}</p>
                )}
              </div>
            ))}
            {bounties.length === 0 && (
              <p className="text-[13px] text-[#556B5E]">No open bounties posted yet.</p>
            )}
          </div>
        </ScryCard>
      </div>
    </AppShell>
  );
}
