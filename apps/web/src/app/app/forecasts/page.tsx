'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, Target } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { AssetSearchPicker, type SelectedAsset } from '@/components/AssetSearchPicker';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface ForecastItem {
  id: string;
  subject: string;
  forecastType: string;
  confidence: number;
  status: string;
  resolutionAt: string;
}

export default function AppForecastsPage() {
  const { user, openAuthModal } = useScryAuth();
  const [forecasts, setForecasts] = useState<ForecastItem[]>([]);
  const [subject, setSubject] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<SelectedAsset>({
    id: 'solana',
    symbol: 'SOL',
    name: 'Solana',
    network: 'solana',
  });
  const [targetPrice, setTargetPrice] = useState('200');
  const [confidence, setConfidence] = useState('0.68');
  const [horizonDays, setHorizonDays] = useState('7');
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    clientApiFetch<ForecastItem[]>('/api/v1/forecasts?limit=40').then((res) => {
      if (res.ok && Array.isArray(res.data)) setForecasts(res.data);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    setNotice(null);
    const meta = {
      symbol: selectedAsset.symbol.toUpperCase(),
      name: selectedAsset.name,
      network: selectedAsset.network || 'solana',
    };
    const days = Math.max(1, Number(horizonDays) || 7);
    const horizonSeconds = days * 24 * 60 * 60;
    const resolutionAt = new Date(Date.now() + horizonSeconds * 1000).toISOString();
    const prob = Math.min(0.99, Math.max(0.01, Number(confidence) || 0.65));
    const targetNum = Number(targetPrice) || 200;

    const res = await clientApiFetch('/api/v1/forecasts', {
      method: 'POST',
      body: JSON.stringify({
        subject:
          subject.trim() ||
          `Will ${meta.name} (${meta.symbol}) trade above $${targetNum} within ${days} days?`,
        asset: {
          coingeckoId: selectedAsset.id,
          symbol: meta.symbol,
          name: meta.name,
          network: meta.network,
        },
        forecastType: 'absolute_price',
        decisionType: 'directional_price',
        targetValue: targetNum,
        direction: 'above',
        horizonSeconds,
        resolutionAt,
        probability: prob,
        confidence: prob,
        successCriteria: { operator: 'gte', thresholdUsd: targetNum, source: 'coingecko' },
        failureCriteria: { operator: 'lt', thresholdUsd: targetNum, source: 'coingecko' },
        evaluationMethodology: `Resolve against CoinGecko USD spot price for ${meta.name} (${selectedAsset.id}) at resolution timestamp.`,
      }),
    });

    if (res.ok) {
      setSubject('');
      setNotice('Forecast created with explicit CoinGecko evaluation rules.');
      load();
    } else {
      setNotice(res.error?.message || 'Unable to create forecast.');
    }
  };

  return (
    <AppShell
      title="Forecast Management"
      subtitle="Publish measurable forecasts on any CoinGecko asset with locked evaluation criteria."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <ScryCard hoverable={false} className="self-start">
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Create Structured Forecast</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold text-[#0D3B22]">Forecast Question</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Will SOL trade above $200 within 7 days?"
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="block text-[12px] font-semibold text-[#0D3B22]">
                  Asset (All CoinGecko Tokens)
                </span>
                <AssetSearchPicker value={selectedAsset} onChange={setSelectedAsset} />
              </div>
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Target USD</span>
                <input
                  type="number"
                  step="any"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 font-mono text-[13px]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Confidence (0.01 to 0.99)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="0.99"
                  value={confidence}
                  onChange={(e) => setConfidence(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 font-mono text-[13px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Horizon (Days)</span>
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={horizonDays}
                  onChange={(e) => setHorizonDays(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 font-mono text-[13px]"
                />
              </label>
            </div>
            <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
              <Plus className="h-4 w-4" />
              <span>Create Forecast</span>
            </ScryButton>
            {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
          </form>
        </ScryCard>

        <ScryCard hoverable={false}>
          <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
            <Target className="h-4 w-4 text-[#16A34A]" />
            <span>Active &amp; Resolved Forecasts ({forecasts.length})</span>
          </div>
          <div className="mt-4 space-y-2.5">
            {forecasts.map((f) => (
              <Link
                key={f.id}
                href={`/forecasts/${f.id}`}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5 hover:border-[#B9DFC4] hover:bg-white"
              >
                <div>
                  <div className="text-[14px] font-semibold text-[#0D3B22]">{f.subject}</div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-[#64786C]">
                    {Math.round(f.confidence * 100)}% conf. · {f.status}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#16A34A]" />
              </Link>
            ))}
            {forecasts.length === 0 && (
              <p className="text-[13px] text-[#556B5E]">
                No forecasts published yet. Create your first structured forecast on the left.
              </p>
            )}
          </div>
        </ScryCard>
      </div>
    </AppShell>
  );
}
