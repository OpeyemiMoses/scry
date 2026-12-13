'use client';

import { useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

export default function AppAnalystsPage() {
  const { user, openAuthModal } = useScryAuth();
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('technical_analyst');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState(
    'Analyze the provided CoinGecko snapshot strictly from observed facts and identify clear invalidation conditions.'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!user) {
      setAnalysts([]);
      return;
    }
    clientApiFetch<LiveAnalyst[]>('/api/v1/analysts?mine=true').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAnalysts(res.data);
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
    setSaving(true);
    setNotice(null);
    const cleanSlugBase = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'analyst';
    const slug = `${cleanSlugBase.slice(0, 48)}-${Date.now().toString().slice(-4)}`;
    const descText =
      description.trim().length >= 10
        ? description.trim()
        : `Independent ${role.replace(/_/g, ' ')} evaluating preserved CoinGecko evidence snapshots.`;
    const res = await clientApiFetch('/api/v1/analysts', {
      method: 'POST',
      body: JSON.stringify({
        name: displayName.trim(),
        slug,
        kind: 'ai',
        role,
        description: descText,
        specializations: [role],
        systemPrompt,
        modelId: 'openai/gpt-oss-120b',
        provider: 'groq',
        isPublic: true,
      }),
    });
    if (res.ok) {
      setDisplayName('');
      setDescription('');
      setNotice('AI analyst registered with versioned prompt and added to the council directory.');
      load();
    } else {
      setNotice(res.error?.message || 'Unable to register analyst.');
    }
    setSaving(false);
  };

  return (
    <AppShell
      title="Personal AI Analysts"
      subtitle="Register custom AI specialists with versioned prompts, model adapters, and explicit data permissions."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Register New AI Analyst</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Analyst Name</span>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Solana DEX Depth Auditor"
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Specialization Role</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]"
              >
                <option value="technical_analyst">Technical Analyst</option>
                <option value="liquidity_analyst">Liquidity Analyst</option>
                <option value="risk_analyst">Risk Analyst</option>
                <option value="onchain_activity_analyst">Onchain Activity Analyst</option>
                <option value="independent_skeptic">Independent Skeptic</option>
                <option value="defi_protocol_analyst">DeFi Protocol Analyst</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Monitors GeckoTerminal reserve ratios and holder concentration"
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Research Instructions (v1 Prompt)</span>
              <textarea
                rows={3}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-[#F5F9F5] p-3 text-[13px]"
              />
            </label>
            <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Registering...' : 'Register AI Analyst'}</span>
            </ScryButton>
            {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
          </form>
        </ScryCard>

        <ScryCard hoverable={false}>
          <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
            <Users className="h-4 w-4 text-[#16A34A]" />
            <span>Your Registered Analysts ({analysts.length})</span>
          </div>
          {analysts.length > 0 ? (
            <div className="mt-4 divide-y divide-[#EDF4EF]">
              {analysts.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-[14px] font-semibold text-[#0D3B22]">{a.displayName}</div>
                    <div className="font-mono text-[10.5px] uppercase text-[#5A7063]">
                      {a.role.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                    {a.kind}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#556B5E]">
              You have not registered any custom AI analysts yet. Use the form on the left to register your own specialist analyst. Public council specialists remain available under Analyst Council.
            </p>
          )}
        </ScryCard>
      </div>
    </AppShell>
  );
}
