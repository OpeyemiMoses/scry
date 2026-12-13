'use client';

import { use, useEffect, useState } from 'react';
import { AlertTriangle, Bookmark, CheckCircle2, Clock, ExternalLink, Target } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { StatePanel } from '@/components/app/StatePanel';
import { DiscussionThread, type ThreadComment } from '@/components/DiscussionThread';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { SkeletonCard } from '@/components/ScrySkeleton';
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

interface ForecastDispute {
  id: string;
  reasonCategory: string;
  reason: string;
  status: string;
  openedAt: string;
  challengerName?: string;
  challengerHandle?: string | null;
  explorerTxUrl?: string | null;
}

export default function ForecastDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, openAuthModal } = useScryAuth();
  const [forecast, setForecast] = useState<ForecastDetail | null>(null);
  const [comments, setComments] = useState<ThreadComment[]>([]);
  const [disputes, setDisputes] = useState<ForecastDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [disputeCategory, setDisputeCategory] = useState('evaluation_methodology');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeNotice, setDisputeNotice] = useState<string | null>(null);
  const [bookmarked, setBookmarked] = useState(false);

  const loadAll = async () => {
    const [fRes, oRes, cRes, dRes] = await Promise.all([
      clientApiFetch<ForecastDetail>(`/api/v1/forecasts/${id}`),
      clientApiFetch<ForecastDetail['outcome']>(`/api/v1/forecasts/${id}/outcome`),
      clientApiFetch<ThreadComment[]>(`/api/v1/forecasts/${id}/comments`),
      clientApiFetch<ForecastDispute[]>(`/api/v1/forecasts/${id}/disputes`),
    ]);
    if (fRes.ok && fRes.data) {
      setForecast({
        ...fRes.data,
        outcome: oRes.ok ? oRes.data : fRes.data.outcome,
      });
    }
    if (cRes.ok && Array.isArray(cRes.data)) setComments(cRes.data);
    if (dRes.ok && Array.isArray(dRes.data)) setDisputes(dRes.data);
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, [id]);

  const handleToggleBookmark = async () => {
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (bookmarked) {
      const res = await clientApiFetch(`/api/v1/bookmarks/${id}`, { method: 'DELETE' });
      if (res.ok) setBookmarked(false);
    } else {
      const res = await clientApiFetch('/api/v1/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'forecast', targetId: id }),
      });
      if (res.ok) setBookmarked(true);
    }
  };

  const handleDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (disputeReason.trim().length < 15) {
      setDisputeNotice('Please provide at least 15 characters describing the dispute reason.');
      return;
    }
    const res = await clientApiFetch(`/api/v1/forecasts/${id}/disputes`, {
      method: 'POST',
      body: JSON.stringify({
        reasonCategory: disputeCategory,
        reason: disputeReason.trim(),
      }),
    });
    if (res.ok) {
      setDisputeReason('');
      setDisputeNotice('Dispute logged for transparent review without altering the original forecast.');
      await loadAll();
    } else {
      setDisputeNotice(res.error?.message || 'Unable to submit dispute.');
    }
  };

  const handleSubmitComment = async (body: string, parentCommentId?: string | null): Promise<boolean> => {
    const res = await clientApiFetch(`/api/v1/forecasts/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        body,
        parentCommentId: parentCommentId || undefined,
      }),
    });
    if (res.ok) {
      await loadAll();
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav />
      <main className="scry-container py-10 space-y-6">
        {loading ? (
          <SkeletonCard lines={4} />
        ) : !forecast ? (
          <StatePanel
            mascotState="caution"
            title="Forecast not found"
            description="No public forecast exists with this identifier."
            action={
              <ScryButton href="/forecasts" variant="primary" size="sm">
                <span>All Forecasts</span>
              </ScryButton>
            }
          />
        ) : (
          <>
            <ScryCard hoverable={false} className="p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                  <Target className="h-4 w-4" />
                  {forecast.forecastType.replace(/_/g, ' ')}
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleToggleBookmark()}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      bookmarked
                        ? 'border-[#16A34A] bg-[#EAF8EE] text-[#15803D]'
                        : 'border-[#E6EAE7] bg-white text-[#4A6355] hover:border-[#16A34A]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{bookmarked ? 'Saved' : 'Bookmark'}</span>
                  </button>
                  <span className="rounded-lg bg-[#EAF8EE] px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
                    {forecast.status}
                  </span>
                </div>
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

            {/* Forecast Discussion & Nested Replies */}
            <DiscussionThread
              title="Forecast Discussion"
              placeholder="Share your view, counter-thesis, or evidence on this forecast..."
              comments={comments}
              onSubmitComment={handleSubmitComment}
            />

            {/* Formal Evidence / Outcome Dispute Panel */}
            <ScryCard hoverable={false}>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9A6712]">
                <AlertTriangle className="h-4 w-4" />
                <span>Challenge Evidence or Outcome Calculation ({disputes.length})</span>
              </div>
              <form onSubmit={handleDispute} className="mt-4 flex flex-col gap-3 sm:flex-row">
                <select
                  value={disputeCategory}
                  onChange={(e) => setDisputeCategory(e.target.value)}
                  className="rounded-[14px] border border-[#D6E4DA] bg-white px-3 py-2.5 text-[13px]"
                >
                  <option value="evaluation_methodology">Evaluation Methodology</option>
                  <option value="outcome_calculation">Outcome Calculation</option>
                  <option value="evidence_validity">Evidence Validity</option>
                  <option value="source_timestamp">Source Timestamp</option>
                  <option value="data_availability">Data Availability</option>
                </select>
                <input
                  type="text"
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Describe the data anomaly, timestamp issue, or evaluator dispute (min 15 chars)..."
                  className="flex-1 rounded-[14px] border border-[#D6E4DA] bg-[#F5F9F5] px-4 py-2.5 text-[13.5px]"
                />
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                  <span>Open Dispute</span>
                </ScryButton>
              </form>
              {disputeNotice && <p className="mt-3 text-[12.5px] text-[#15803D]">{disputeNotice}</p>}

              {disputes.length > 0 && (
                <div className="mt-5 space-y-2.5">
                  {disputes.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-[14px] border border-[#E7D4AF] bg-[#FDF6E7]/65 p-3.5 text-[13px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#6B4B14]">
                            {d.challengerName || 'Researcher'}
                          </span>
                          {d.challengerHandle && (
                            <span className="font-mono text-[#9A6712]">@{d.challengerHandle}</span>
                          )}
                          <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#9A6712]">
                            {d.reasonCategory.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <span className="font-mono text-[10.5px] uppercase text-[#9A6712]">
                          {d.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[#5E4212]">{d.reason}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#9A6712]">
                        <span>Opened {new Date(d.openedAt).toLocaleString()}</span>
                        {d.explorerTxUrl && (
                          <a
                            href={d.explorerTxUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold hover:underline"
                          >
                            <span>Solana Record</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScryCard>
          </>
        )}
      </main>
    </div>
  );
}
