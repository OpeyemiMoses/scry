'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, Globe, Lock, Plus, Users } from 'lucide-react';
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
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [systemPrompt, setSystemPrompt] = useState(
    'Analyze the provided CoinGecko snapshot strictly from observed facts and identify clear invalidation conditions.'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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
    const isPublic = visibility === 'public';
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
        isPublic,
      }),
    });
    if (res.ok) {
      setDisplayName('');
      setDescription('');
      setNotice(
        isPublic
          ? 'Your AI analyst is now published publicly. Other researchers can add it from the Public Analysts tab and you can track its usage here.'
          : 'Your private AI analyst has been saved. Only you can view and include it in your research inquiries.'
      );
      load();
    } else {
      setNotice(res.error?.message || 'Unable to create analyst.');
    }
    setSaving(false);
  };

  const handleToggleVisibility = async (analyst: LiveAnalyst) => {
    const nextPublic = !(analyst.isPublic ?? true);
    setTogglingId(analyst.id);
    try {
      const res = await clientApiFetch(`/api/v1/analysts/${analyst.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      if (res.ok) {
        setAnalysts((prev) =>
          prev.map((a) => (a.id === analyst.id ? { ...a, isPublic: nextPublic } : a))
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <AppShell
      title="My Analysts"
      subtitle="Create custom AI specialists for private research or publish them publicly so other Scry users can include them in their councils."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Create Custom AI Analyst</h2>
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
                <option value="fundamental_analyst">Fundamental Analyst</option>
                <option value="token_economics_analyst">Token Economics Analyst</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Short Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Monitors pool reserve depth and top holder concentration"
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Research Instructions</span>
              <textarea
                rows={3}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="w-full rounded-[12px] border border-[#D6E4DA] bg-[#F5F9F5] p-3 text-[13px]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-[#0D3B22]">Visibility</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`cursor-pointer rounded-[12px] border p-3 text-left transition-colors ${
                    visibility === 'public'
                      ? 'border-[#16A34A] bg-[#EAF8EE]'
                      : 'border-[#D6E4DA] bg-white hover:border-[#9ED4AE]'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D3B22]">
                    <Globe className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>Public</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#556B5E]">
                    Available in Public Analysts so anyone can add it and you can track how many people use it.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`cursor-pointer rounded-[12px] border p-3 text-left transition-colors ${
                    visibility === 'private'
                      ? 'border-[#16A34A] bg-[#EAF8EE]'
                      : 'border-[#D6E4DA] bg-white hover:border-[#9ED4AE]'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D3B22]">
                    <Lock className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>Private</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#556B5E]">
                    Visible only to your account for your own private research councils.
                  </p>
                </button>
              </div>
            </div>

            <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
              <Plus className="h-4 w-4" />
              <span>
                {saving
                  ? 'Saving...'
                  : visibility === 'public'
                    ? 'Publish Public Analyst'
                    : 'Save Private Analyst'}
              </span>
            </ScryButton>
            {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
          </form>
        </ScryCard>

        <ScryCard hoverable={false}>
          <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
            <Users className="h-4 w-4 text-[#16A34A]" />
            <span>Your Analysts ({analysts.length})</span>
          </div>
          {analysts.length > 0 ? (
            <div className="mt-4 divide-y divide-[#EDF4EF]">
              {analysts.map((a) => {
                const isPublic = a.isPublic !== false;
                const usedBy = a.usageUserCount ?? 0;
                const runs = a.usageRunCount ?? 0;
                const followers = a.followerCount ?? 0;
                return (
                  <div key={a.id} className="space-y-2.5 py-4 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/analysts/${a.id}`}
                            className="text-[14.5px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                          >
                            {a.displayName}
                          </Link>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                              isPublic
                                ? 'bg-[#EAF8EE] text-[#15803D]'
                                : 'bg-[#F2F4F3] text-[#556B5E]'
                            }`}
                          >
                            {isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            <span>{isPublic ? 'Public' : 'Private'}</span>
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[10.5px] uppercase text-[#5A7063]">
                          {a.role.replace(/_/g, ' ')}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={togglingId === a.id}
                        onClick={() => void handleToggleVisibility(a)}
                        className="cursor-pointer rounded-[10px] border border-[#DCE5DF] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#3C5647] transition-colors hover:border-[#16A34A] hover:text-[#0D3B22] disabled:opacity-50"
                      >
                        {togglingId === a.id
                          ? 'Updating...'
                          : isPublic
                            ? 'Make Private'
                            : 'Publish Publicly'}
                      </button>
                    </div>

                    {isPublic ? (
                      <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-[#F8F9F8] px-3 py-2.5">
                        <div>
                          <div className="text-[10.5px] text-[#64786C]">People Used</div>
                          <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[13px] font-semibold tabular-nums text-[#0D3B22]">
                            <Users className="h-3.5 w-3.5 text-[#16A34A]" />
                            <span>{usedBy}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-[#64786C]">Research Runs</div>
                          <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[13px] font-semibold tabular-nums text-[#0D3B22]">
                            <Activity className="h-3.5 w-3.5 text-[#16A34A]" />
                            <span>{runs}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-[#64786C]">Followers</div>
                          <div className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-[#0D3B22]">
                            {followers}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-[12px] bg-[#F8F9F8] px-3 py-2 text-[11.5px] text-[#64786C]">
                        <span>Private to your workspace ({runs} personal {runs === 1 ? 'run' : 'runs'})</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-0.5 text-[12px]">
                      <Link
                        href={`/app/research/new?analyst=${a.id}`}
                        className="scry-underline-draw inline-flex items-center gap-1 font-semibold text-[#15803D] hover:text-[#0D3B22]"
                      >
                        <span>Use in Research</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/analysts/${a.id}`}
                        className="text-[12px] font-medium text-[#556B5E] hover:text-[#0D3B22]"
                      >
                        View profile
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-[13.5px] leading-relaxed text-[#556B5E]">
              You have not created any custom AI analysts yet. Create one privately for your own research or publish it publicly so other Scry researchers can add it to their councils.
            </p>
          )}
        </ScryCard>
      </div>
    </AppShell>
  );
}
