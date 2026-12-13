'use client';

import { use, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Target } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface ForecastDetail {
  id: string;
  subject: string;
  forecastType: string;
  confidence: number;
  status: string;
  resolutionAt: string;
  startingReferenceValue?: number | null;
  targetCondition?: Record<string, unknown>;
  outcome?: {
    resultCategory: string;
    explanation: string;
    resolvedAt: string;
    brierScore?: number | null;
  } | null;
}

export default function ForecastDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, openAuthModal } = useScryAuth();
  const [forecast, setForecast] = useState<ForecastDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeNotice, setDisputeNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      clientApiFetch<ForecastDetail>(`/api/v1/forecasts/${id}`),
      clientApiFetch<ForecastDetail['outcome']>(`/api/v1/forecasts/${id}/outcome`),
    ]).then(([fRes, oRes]) => {
      if (fRes.ok && fRes.data) {
        setForecast({
          ...fRes.data,
          outcome: oRes.ok ? oRes.data : fRes.data.outcome,
        });
      }
      setLoading(false);
    });
  }, [id]);

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (!disputeReason.trim()) return;
    const res = await clientApiFetch(`/api/v1/forecasts/${id}/disputes`, {
      method: 'POST',
      body: JSON.stringify({ reason: disputeReason.trim() }),
    });
    if (res.ok) {
      setDisputeReason('');
      setDisputeNotice('Dispute logged for transparent review without altering the original forecast.');
    } else {
      setDisputeNotice(res.error?.message || 'Unable to submit dispute.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <StatePanel mascotState="goggles" title="Loading forecast record..." description="Fetching resolution conditions and historical outcome evaluation." />
        ) : !forecast ? (
          <StatePanel
            mascotState="caution"
            title="Forecast not found"
            description="No public forecast exists with this identifier."
            action={<ScryButton href="/forecasts" variant="primary" size="sm"><span>All Forecasts</span></ScryButton>}
          />
        ) : (
          <>
            <ScryCard hoverable={false} className="p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                  <Target className="h-4 w-4" />
                  {forecast.forecastType.replace(/_/g, ' ')}
                </span>
                <span className="rounded-lg bg-[#EAF8EE] px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                  {forecast.status}
                </span>
              </div>
              <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                {forecast.subject}
              </h1>

              <div className="mt-6 grid grid-cols-1 gap-3 rounded-[16px] bg-[#F5F9F5] p-4 sm:grid-cols-3">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Stated Confidence</div>
                  <div className="mt-1 tabular-nums text-[20px] font-semibold text-[#15803D]">
                    {Math.round(forecast.confidence * 100)}%
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolution Date</div>
                  <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[13px] text-[#0D3B22]">
                    <Clock className="h-4 w-4 text-[#D9A85B]" />
                    {new Date(forecast.resolutionAt).toUTCString().slice(0, 22)}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Outcome</div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-semibold capitalize text-[#0D3B22]">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    {forecast.outcome?.resultCategory || 'Pending resolution'}
                  </div>
                </div>
              </div>

              {forecast.outcome?.explanation && (
                <div className="mt-5 rounded-[14px] border border-[#C6E8CF] bg-[#F2FBF4] p-4 text-[13.5px] text-[#0D3B22]">
                  <strong>Evaluation Result: </strong>
                  {forecast.outcome.explanation}
                </div>
              )}
            </ScryCard>

            <ScryCard hoverable={false}>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A6712]">
                <AlertTriangle className="h-4 w-4" />
                <span>Challenge Evidence or Outcome Calculation</span>
              </div>
              <form onSubmit={handleDispute} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Describe the data anomaly, timestamp issue, or evaluator dispute..."
                  className="flex-1 rounded-[14px] border border-[#D6E4DA] bg-[#F5F9F5] px-4 py-2.5 text-[13.5px]"
                />
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                  <span>Open Dispute</span>
                </ScryButton>
              </form>
              {disputeNotice && <p className="mt-3 text-[12.5px] text-[#15803D]">{disputeNotice}</p>}
            </ScryCard>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
