'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Target } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';

interface ForecastRow {
  id: string;
  subject: string;
  forecastType: string;
  confidence: number;
  status: string;
  resolutionAt: string;
  evaluatorVersion?: string;
}

export default function PublicForecastsPage() {
  const [forecasts, setForecasts] = useState<ForecastRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<ForecastRow[]>('/api/v1/forecasts?limit=50').then((res) => {
      if (res.ok && Array.isArray(res.data)) setForecasts(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Forecast Accountability</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Public Forecasts &amp; Outcomes
            </h1>
            <p className="mt-2 text-[15px] text-[#526A5D]">
              Every forecast locks its asset, target rule, confidence score, and versioned CoinGecko evaluator before resolution.
            </p>
          </div>
          <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
            <span>Publish New Forecast</span>
          </ScryButton>
        </div>

        {loading ? (
          <StatePanel mascotState="walk" title="Loading public forecasts..." description="Fetching active and resolved market forecasts." />
        ) : forecasts.length === 0 ? (
          <StatePanel
            mascotState="idle"
            title="No public forecasts yet"
            description="Create a directional, relative, liquidity, or volatility inquiry to publish an auditable forecast."
            action={
              <ScryButton href="/app/research/new" variant="primary" size="sm">
                <span>Create Forecast</span>
              </ScryButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {forecasts.map((f) => (
              <ScryCard key={f.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase text-[#15803D]">
                      <Target className="h-3.5 w-3.5" />
                      {f.forecastType.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                      {f.status}
                    </span>
                  </div>
                  <Link
                    href={`/forecasts/${f.id}`}
                    className="mt-2.5 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {f.subject}
                  </Link>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#EDF4EF] pt-3.5 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#5A7063]">
                    <Clock className="h-3.5 w-3.5 text-[#D9A85B]" />
                    Resolves {new Date(f.resolutionAt).toLocaleDateString()} · {Math.round(f.confidence * 100)}% conf.
                  </span>
                  <ScryButton href={`/forecasts/${f.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                    <span>Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>
              </ScryCard>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
