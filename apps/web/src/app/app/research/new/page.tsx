'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Check, FlaskConical, Globe, Lock, Plus, Users, Wallet, X } from 'lucide-react';
import { ScryMascot } from '@scry/ui';
import { AppShell } from '@/components/app/AppShell';
import { AssetAvatar } from '@/components/AssetAvatar';
import { AssetSearchPicker, type SelectedAsset } from '@/components/AssetSearchPicker';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

const CATEGORIES = [
  { id: 'directional_price', label: 'Directional Price Forecast' },
  { id: 'relative_performance', label: 'Relative Asset Performance' },
  { id: 'liquidity', label: 'DEX Liquidity Assessment' },
  { id: 'volatility', label: 'Volatility Forecast' },
  { id: 'risk_assessment', label: 'Protocol & Token Risk' },
  { id: 'fundamental_thesis', label: 'Fundamental Thesis' },
  { id: 'market_event', label: 'Market Event Forecast' },
  { id: 'research_only', label: 'Research-Only Dossier' },
];

const DEPTHS = [
  { id: 'quick', label: 'Quick', desc: 'Fast 2-analyst snapshot check' },
  { id: 'standard', label: 'Standard', desc: 'Balanced 3-analyst blind council' },
  { id: 'deep', label: 'Deep', desc: 'Full specialist council + skeptic stress test' },
  { id: 'comparative', label: 'Comparative', desc: 'Relative multi-asset evaluation' },
];

const PRESET_ASSETS = [
  { id: 'solana', symbol: 'SOL', name: 'Solana', network: 'solana' },
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', network: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', network: 'ethereum' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP', name: 'Jupiter', network: 'solana' },
  { id: 'raydium', symbol: 'RAY', name: 'Raydium', network: 'solana' },
  { id: 'bonk', symbol: 'BONK', name: 'Bonk', network: 'solana' },
];

function NewResearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, openAuthModal } = useScryAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || 'directional_price');
  const initialAssetId = params.get('asset') || 'solana';
  const presetMatch = PRESET_ASSETS.find((a) => a.id === initialAssetId);
  const [selectedAsset, setSelectedAsset] = useState<SelectedAsset>(
    presetMatch || {
      id: initialAssetId,
      symbol: (params.get('symbol') || initialAssetId).toUpperCase(),
      name:
        params.get('name') ||
        initialAssetId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      network: 'solana',
    }
  );
  const [horizonDays, setHorizonDays] = useState(7);
  const [depth, setDepth] = useState('standard');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [userContext, setUserContext] = useState('');
  const [invalidation, setInvalidation] = useState('');

  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [selectedAnalystIds, setSelectedAnalystIds] = useState<string[]>([]);
  const [councilTab, setCouncilTab] = useState<'scry' | 'public' | 'private'>('scry');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preselectAnalystId = params.get('analyst');

  useEffect(() => {
    clientApiFetch<LiveAnalyst[]>('/api/v1/analysts?includeMine=true').then((res) => {
      if (res.ok && Array.isArray(res.data)) {
        const list = res.data;
        setAnalysts(list);
        const scryDefaults = list.filter((a) => a.isSystemDefault !== false);
        setSelectedAnalystIds((prev) => {
          const base =
            prev.length > 0
              ? prev
              : (scryDefaults.length > 0 ? scryDefaults : list).slice(0, 3).map((a) => a.id);
          if (
            preselectAnalystId &&
            list.some((a) => a.id === preselectAnalystId) &&
            !base.includes(preselectAnalystId)
          ) {
            return [...base, preselectAnalystId];
          }
          return base;
        });
      }
    });
  }, [user?.id, preselectAnalystId]);

  const scryAnalysts = analysts.filter((a) => a.isSystemDefault !== false);
  const publicCommunityAnalysts = analysts.filter(
    (a) => a.isSystemDefault === false && a.isPublic !== false
  );
  const myPrivateAnalysts = analysts.filter(
    (a) => a.isSystemDefault === false && a.isPublic === false && user && a.ownerUserId === user.id
  );
  const activeTabAnalysts =
    councilTab === 'scry'
      ? scryAnalysts
      : councilTab === 'public'
        ? publicCommunityAnalysts
        : myPrivateAnalysts;
  const selectedAnalystObjects = analysts.filter((a) => selectedAnalystIds.includes(a.id));
  const selectedScryCount = scryAnalysts.filter((a) => selectedAnalystIds.includes(a.id)).length;
  const selectedPublicCount = publicCommunityAnalysts.filter((a) => selectedAnalystIds.includes(a.id)).length;
  const selectedPrivateCount = myPrivateAnalysts.filter((a) => selectedAnalystIds.includes(a.id)).length;

  const toggleAnalyst = (id: string) => {
    setSelectedAnalystIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleLaunchRun = async () => {
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const assetObj = {
        id: selectedAsset.id,
        symbol: selectedAsset.symbol.toUpperCase(),
        name: selectedAsset.name,
        network: selectedAsset.network || 'solana',
      };
      const finalQuestion =
        question.trim() ||
        `What is the 7-day market structure and directional outlook for ${assetObj.name} (${assetObj.symbol}) based on current CoinGecko evidence?`;
      const finalTitle =
        title.trim() || `${assetObj.name} (${assetObj.symbol}) ${category.replace(/_/g, ' ')}`;

      const decisionTypeMap: Record<string, string> = {
        directional_price: 'directional_price',
        relative_performance: 'relative_performance',
        liquidity: 'liquidity',
        volatility: 'volatility',
        risk_assessment: 'risk_assessment',
        fundamental_thesis: 'fundamental_thesis',
        market_event: 'market_event',
        research_only: 'research_only',
      };
      const categoryMap: Record<string, string> = {
        directional_price: 'directional_price',
        relative_performance: 'relative_performance',
        liquidity: 'liquidity',
        volatility: 'volatility',
        risk_assessment: 'risk_assessment',
        fundamental_thesis: 'long_term_thesis',
        market_event: 'market_event',
        research_only: 'general_research',
      };

      const inqRes = await clientApiFetch<{ id: string }>('/api/v1/research/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          title: finalTitle,
          question: finalQuestion,
          category: categoryMap[category] || 'general_research',
          decisionType: decisionTypeMap[category] || 'research_only',
          primaryAsset: {
            coingeckoId: assetObj.id,
            symbol: assetObj.symbol,
            name: assetObj.name,
            network: assetObj.network,
          },
          network: assetObj.network,
          horizonHours: Math.max(1, Number(horizonDays) || 7) * 24,
          horizonLabel: `${Math.max(1, Number(horizonDays) || 7)}d`,
          depth,
          visibility,
          evaluationMethod: category,
          analystIds: selectedAnalystIds.length > 0 ? selectedAnalystIds : undefined,
          invalidationConditions: invalidation.trim() ? [invalidation.trim()] : [],
          userContext: userContext.trim() || undefined,
        }),
      });

      if (!inqRes.ok || !inqRes.data?.id) {
        setError(inqRes.error?.message || 'Failed to create inquiry.');
        return;
      }

      const runRes = await clientApiFetch<{ id?: string; runId?: string }>(
        `/api/v1/research/inquiries/${inqRes.data.id}/run`,
        {
          method: 'POST',
          body: JSON.stringify({
            analystIds: selectedAnalystIds.length > 0 ? selectedAnalystIds : undefined,
          }),
        }
      );

      const resolvedRunId = runRes.data?.runId || runRes.data?.id;
      if (!runRes.ok || !resolvedRunId) {
        setError(runRes.error?.message || 'Failed to start Analyst Council execution.');
        return;
      }

      router.push(`/app/research/${resolvedRunId}?inquiry=${inqRes.data.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="New Research Inquiry"
      subtitle="Step 1 Ask, Step 2 Define scope & horizon, Step 3 Configure independent Analyst Council."
    >
      {/* Step Progress Header */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { num: 1, label: '1. Ask Question' },
          { num: 2, label: '2. Define Scope' },
          { num: 3, label: '3. Configure Council' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as 1 | 2 | 3)}
            className={`rounded-[16px] border px-4 py-3 text-left transition-colors ${
              step === s.num
                ? 'border-[#16A34A] bg-[#EAF8EE] text-[#0D3B22]'
                : 'border-[#D6E4DA] bg-white text-[#5A7063] hover:border-[#9ED4AE]'
            }`}
          >
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em]">
              {s.label}
            </div>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-[16px] border border-[#EBC5C3] bg-[#FDEEEE] px-4 py-3 text-[13px] text-[#B63B37]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <ScryCard hoverable={false} className="space-y-5">
          {step === 1 && (
            <>
              <div>
                <h2 className="text-[19px] font-semibold text-[#0D3B22]">
                  Step 1: Frame your research question
                </h2>
                <p className="mt-1 text-[13.5px] text-[#5A7063]">
                  Be explicit about the thesis, asset, or risk you want independent analysts to evaluate.
                </p>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[#0D3B22]">Inquiry Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Solana 7-Day Directional & Liquidity Structure Review"
                  className="w-full rounded-[14px] border border-[#D6E4DA] bg-white px-4 py-3 text-[14px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[#0D3B22]">Primary Research Question</span>
                <textarea
                  rows={4}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Based on current CoinGecko spot momentum, 24h trading volume, and Solana DEX pool depth, is SOL likely to strengthen over the next 7 days?"
                  className="w-full rounded-[14px] border border-[#D6E4DA] bg-[#F5F9F5] p-4 text-[14px] text-[#16281E] focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[#0D3B22]">
                  Optional Context or Invalidation Condition
                </span>
                <input
                  type="text"
                  value={invalidation}
                  onChange={(e) => setInvalidation(e.target.value)}
                  placeholder="Thesis invalidated if 24h DEX volume drops below $1B or major validator outage occurs"
                  className="w-full rounded-[14px] border border-[#D6E4DA] bg-white px-4 py-2.5 text-[13.5px] text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                />
              </label>

              <div className="flex justify-end pt-2">
                <ScryButton variant="primary" size="sm" onClick={() => setStep(2)}>
                  <span>Continue to Scope</span>
                  <ArrowRight className="h-4 w-4" />
                </ScryButton>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <h2 className="text-[19px] font-semibold text-[#0D3B22]">
                  Step 2: Define asset, decision type, and horizon
                </h2>
                <p className="mt-1 text-[13.5px] text-[#5A7063]">
                  Scry binds your chosen decision schema to a versioned CoinGecko evaluation module.
                </p>
              </div>

              <div className="space-y-2.5">
                <span className="block text-[12.5px] font-semibold text-[#0D3B22]">
                  Primary Asset (Search any of CoinGecko&apos;s 15,000+ tokens)
                </span>
                <AssetSearchPicker value={selectedAsset} onChange={setSelectedAsset} />
                <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3">
                  {PRESET_ASSETS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAsset(a)}
                      className={`flex cursor-pointer items-center justify-between rounded-[14px] border px-3.5 py-2.5 text-left transition-all ${
                        selectedAsset.id === a.id
                          ? 'border-[#16A34A] bg-[#EAF8EE] text-[#0D3B22]'
                          : 'border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <AssetAvatar id={a.id} symbol={a.symbol} name={a.name} size={22} />
                        <span className="font-semibold text-[13px]">{a.name}</span>
                      </span>
                      <span className="font-mono text-[10.5px] font-semibold text-[#15803D]">{a.symbol}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-[12.5px] font-semibold text-[#0D3B22]">Research Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#16281E]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[12.5px] font-semibold text-[#0D3B22]">Time Horizon (Days)</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={horizonDays}
                    onChange={(e) => setHorizonDays(Number(e.target.value) || 7)}
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 font-mono text-[13.5px] text-[#16281E]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <span className="text-[12.5px] font-semibold text-[#0D3B22]">Research Depth</span>
                <div className="grid grid-cols-2 gap-2.5">
                  {DEPTHS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDepth(d.id)}
                      className={`rounded-[14px] border p-3 text-left transition-colors ${
                        depth === d.id
                          ? 'border-[#16A34A] bg-[#EAF8EE]'
                          : 'border-[#D6E4DA] bg-white hover:border-[#9ED4AE]'
                      }`}
                    >
                      <div className="text-[13px] font-semibold text-[#0D3B22]">{d.label}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#5A7063]">{d.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <ScryButton variant="secondary" size="sm" onClick={() => setStep(1)}>
                  <span>Back</span>
                </ScryButton>
                <ScryButton variant="primary" size="sm" onClick={() => setStep(3)}>
                  <span>Configure Council</span>
                  <ArrowRight className="h-4 w-4" />
                </ScryButton>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <h2 className="text-[19px] font-semibold text-[#0D3B22]">
                  Step 3: Select Independent Analyst Council
                </h2>
                <p className="mt-1 text-[13.5px] text-[#5A7063]">
                  Pick built-in Scry specialists and add any community-published Public Analysts to run together on the same CoinGecko snapshot.
                </p>
              </div>

              {/* Combined Selected Council Strip */}
              {selectedAnalystObjects.length > 0 && (
                <div className="rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#556B5E]">
                    <span className="font-semibold text-[#0D3B22]">
                      Selected Council ({selectedAnalystObjects.length})
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {selectedScryCount} Scry
                      {selectedPublicCount > 0 ? ` · ${selectedPublicCount} Public` : ''}
                      {selectedPrivateCount > 0 ? ` · ${selectedPrivateCount} Private` : ''}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {selectedAnalystObjects.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7D3] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#0D3B22]"
                      >
                        <span>{a.displayName}</span>
                        {a.isSystemDefault === false && (
                          <span className="rounded-full bg-[#EAF8EE] px-1.5 py-0.2 text-[10px] font-semibold text-[#15803D]">
                            {a.isPublic === false ? 'Private' : 'Public'}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleAnalyst(a.id)}
                          aria-label={`Remove ${a.displayName}`}
                          className="cursor-pointer text-[#64786C] hover:text-[#B63B37]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Analyst Source Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#EDF4EF] pb-3">
                <button
                  type="button"
                  onClick={() => setCouncilTab('scry')}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                    councilTab === 'scry'
                      ? 'bg-[#0D3B22] text-white'
                      : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Scry Analysts</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums ${
                      councilTab === 'scry'
                        ? 'bg-white/15 text-white'
                        : 'bg-[#F2F4F3] text-[#556B5E]'
                    }`}
                  >
                    {selectedScryCount}/{scryAnalysts.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCouncilTab('public')}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                    councilTab === 'public'
                      ? 'bg-[#0D3B22] text-white'
                      : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Public Analysts</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums ${
                      councilTab === 'public'
                        ? 'bg-white/15 text-white'
                        : selectedPublicCount > 0
                          ? 'bg-[#EAF8EE] text-[#15803D]'
                          : 'bg-[#F2F4F3] text-[#556B5E]'
                    }`}
                  >
                    {selectedPublicCount > 0
                      ? `${selectedPublicCount} added`
                      : publicCommunityAnalysts.length}
                  </span>
                </button>

                {myPrivateAnalysts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCouncilTab('private')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                      councilTab === 'private'
                        ? 'bg-[#0D3B22] text-white'
                        : 'border border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#B9DFC4]'
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>My Private</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums ${
                        councilTab === 'private'
                          ? 'bg-white/15 text-white'
                          : 'bg-[#F2F4F3] text-[#556B5E]'
                      }`}
                    >
                      {selectedPrivateCount > 0
                        ? `${selectedPrivateCount} added`
                        : myPrivateAnalysts.length}
                    </span>
                  </button>
                )}
              </div>

              {activeTabAnalysts.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeTabAnalysts.map((a) => {
                    const selected = selectedAnalystIds.includes(a.id);
                    const usedBy = a.usageUserCount ?? 0;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAnalyst(a.id)}
                        className={`flex cursor-pointer items-start justify-between gap-2 rounded-[14px] border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-[#16A34A] bg-[#EAF8EE]'
                            : 'border-[#D6E4DA] bg-white hover:border-[#9ED4AE]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#0D3B22]">
                            {a.displayName}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] uppercase text-[#5A7063]">
                            {a.role.replace(/_/g, ' ')}
                          </div>
                          {councilTab === 'public' && (
                            <div className="mt-1.5 space-y-0.5">
                              {a.description && (
                                <p className="line-clamp-2 text-[11.5px] leading-snug text-[#556B5E]">
                                  {a.description}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[#64786C]">
                                {a.creatorProfile && (
                                  <span>by {a.creatorProfile.displayName}</span>
                                )}
                                <span>·</span>
                                <span className="font-mono tabular-nums">
                                  {usedBy} {usedBy === 1 ? 'person' : 'people'} used
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            selected
                              ? 'border-[#16A34A] bg-[#16A34A] text-white'
                              : 'border-[#C9DBCE] bg-white text-[#556B5E]'
                          }`}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-[16px] border border-dashed border-[#D6E4DA] bg-[#FAFAFA] p-6 text-center">
                  <div className="text-[14px] font-semibold text-[#0D3B22]">
                    No public community analysts published yet
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#556B5E]">
                    Be the first to publish a public AI analyst so anyone on Scry can add it alongside Scry specialists.
                  </p>
                  <div className="mt-3">
                    <Link
                      href="/app/analysts"
                      className="scry-underline-draw inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#15803D]"
                    >
                      <span>Create &amp; Publish an Analyst</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`rounded-[14px] border p-3.5 text-left ${
                    visibility === 'public'
                      ? 'border-[#16A34A] bg-[#EAF8EE]'
                      : 'border-[#D6E4DA] bg-white'
                  }`}
                >
                  <div className="text-[13px] font-semibold text-[#0D3B22]">Public Dossier</div>
                  <div className="mt-0.5 text-[11.5px] text-[#556B5E]">
                    Eligible for public verification and track-record scoring.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`rounded-[14px] border p-3.5 text-left ${
                    visibility === 'private'
                      ? 'border-[#16A34A] bg-[#EAF8EE]'
                      : 'border-[#D6E4DA] bg-white'
                  }`}
                >
                  <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0D3B22]">
                    <Lock className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>Private Workspace</span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#5A7063]">
                    Kept strictly offchain and private to your account or org.
                  </div>
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Additional Notes (Optional)</span>
                <input
                  type="text"
                  value={userContext}
                  onChange={(e) => setUserContext(e.target.value)}
                  placeholder="Optional macro notes or specific DEX pool to inspect"
                  className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13px]"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <ScryButton variant="secondary" size="sm" onClick={() => setStep(2)}>
                  <span>Back</span>
                </ScryButton>
                <ScryButton
                  variant="primary"
                  onClick={() => void handleLaunchRun()}
                  className="rounded-[16px]"
                >
                  {user ? <FlaskConical className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
                  <span>
                    {submitting
                      ? 'Launching Live Council...'
                      : user
                        ? 'Run Independent Council'
                        : 'Sign In to Launch Council'}
                  </span>
                </ScryButton>
              </div>
            </>
          )}
        </ScryCard>

        {/* Right Live Summary Sidebar */}
        <ScryCard hoverable={false} className="flex flex-col justify-between bg-[#FAFAFA]">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ScryMascot state="goggles" goggles size={78} showGroundTrack={false} />
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
                  Research Blueprint
                </div>
                <div className="text-[16px] font-semibold text-[#0D3B22]">
                  Live Market + Specialist Council
                </div>
              </div>
            </div>

            <dl className="space-y-2.5 border-t border-[#DFECE2] pt-4 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#5A7063]">Asset</dt>
                <dd className="font-mono font-semibold uppercase text-[#0D3B22]">{selectedAsset.name} ({selectedAsset.symbol})</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5A7063]">Category</dt>
                <dd className="font-medium capitalize text-[#0D3B22]">{category.replace(/_/g, ' ')}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5A7063]">Horizon</dt>
                <dd className="font-mono text-[#0D3B22]">{horizonDays} days</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5A7063]">Selected Specialists</dt>
                <dd className="inline-flex items-center gap-1 font-mono font-semibold text-[#15803D]">
                  <Users className="h-3.5 w-3.5" />
                  <span>{selectedAnalystIds.length}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5A7063]">Visibility</dt>
                <dd className="capitalize text-[#0D3B22]">{visibility}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 rounded-[14px] border border-[#E6EAE7] bg-white p-3.5 text-[12px] leading-relaxed text-[#556B5E]">
            Your live market evidence snapshot is preserved before any specialist begins analysis so every conclusion remains auditable.
          </div>
        </ScryCard>
      </div>
    </AppShell>
  );
}

export default function NewResearchPage() {
  return (
    <Suspense fallback={null}>
      <NewResearchInner />
    </Suspense>
  );
}
