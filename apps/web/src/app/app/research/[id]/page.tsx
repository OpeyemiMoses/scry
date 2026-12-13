'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { ScryMascot } from '@scry/ui';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch, CLIENT_API_BASE } from '@/lib/client-api';
import { shortHash, SOLANA_NETWORK } from '@/lib/api';

interface RunEvent {
  id?: string;
  eventType: string;
  message: string;
  createdAt?: string;
}

interface AnalystSubmission {
  id: string;
  role: string;
  conclusion: string;
  confidence: number;
  supportingArguments?: string[];
  contradictingArguments?: string[];
  risks?: string[];
  missingInformation?: string[];
}

interface JudgeVerdict {
  id: string;
  verdict: string;
  confidence: number;
  confidenceExplanation: string;
  strongestOpposingArgument: string;
  judgeExplanation: string;
  primaryRisks?: string[];
  invalidationConditions?: string[];
}

interface RunDetail {
  id: string;
  status: string;
  dossierId?: string | null;
  errorMessage?: string | null;
}

export default function ResearchExecutionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    user,
    signAndSendSerializedTx,
    walletAddress,
    solBalance,
    hasEnoughGas,
    refreshSolBalance,
    requestDevnetGas,
    openAuthModal,
  } = useScryAuth();
  const [fundingGas, setFundingGas] = useState(false);
  const [gasNotice, setGasNotice] = useState<string | null>(null);

  const [run, setRun] = useState<RunDetail & { inquiry?: { title?: string; question?: string } | null } | null>(null);
  const [events, setEvents] = useState<RunEvent[]>([]);
  const [submissions, setSubmissions] = useState<AnalystSubmission[]>([]);
  const [verdict, setVerdict] = useState<JudgeVerdict | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    txSignature?: string;
    explorerUrl?: string;
    dossierId?: string;
  } | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Independent Human Analyst contribution state
  const [humanConclusion, setHumanConclusion] = useState('');
  const [humanVerdict, setHumanVerdict] = useState('bullish');
  const [humanConfidence, setHumanConfidence] = useState('0.68');
  const [humanSupport, setHumanSupport] = useState('');
  const [humanCounter, setHumanCounter] = useState('');
  const [humanInvalidation, setHumanInvalidation] = useState('');
  const [submittingHuman, setSubmittingHuman] = useState(false);
  const [humanNotice, setHumanNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let finished = false;

    async function fetchRunState() {
      const [runRes, eventsRes, subRes, verdictRes] = await Promise.all([
        clientApiFetch<RunDetail>(`/api/v1/research/runs/${id}`),
        clientApiFetch<RunEvent[]>(`/api/v1/research/runs/${id}/events`),
        clientApiFetch<AnalystSubmission[]>(`/api/v1/research/runs/${id}/analysts`),
        clientApiFetch<JudgeVerdict>(`/api/v1/research/runs/${id}/verdict`),
      ]);
      if (!active) return;
      if (runRes.ok && runRes.data) {
        setRun(runRes.data);
        if (runRes.data.status === 'completed' || runRes.data.status === 'failed') {
          finished = true;
        }
      }
      if (eventsRes.ok && Array.isArray(eventsRes.data)) {
        setEvents(eventsRes.data);
      }
      if (subRes.ok && Array.isArray(subRes.data)) setSubmissions(subRes.data);
      if (verdictRes.ok && verdictRes.data) setVerdict(verdictRes.data);
    }

    void fetchRunState();

    // Live SSE stream from /api/v1/research/runs/:id/events
    const es = new EventSource(`${CLIENT_API_BASE}/api/v1/research/runs/${id}/events`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as RunEvent;
        setEvents((prev) => {
          if (parsed.id && prev.some((p) => p.id === parsed.id)) return prev;
          return [...prev, parsed];
        });
        if (
          parsed.eventType === 'dossier_prepared' ||
          parsed.eventType === 'run_completed' ||
          parsed.eventType === 'verdict_produced' ||
          parsed.eventType === 'stage_completed'
        ) {
          void fetchRunState();
        }
      } catch {
        // Ignore keepalive comment
      }
    };

    const interval = setInterval(() => {
      if (finished) {
        clearInterval(interval);
        es.close();
        return;
      }
      void fetchRunState();
    }, 3000);

    return () => {
      active = false;
      es.close();
      clearInterval(interval);
    };
  }, [id]);

  const handleGetDevnetGas = async () => {
    setFundingGas(true);
    setGasNotice(null);
    setPublishError(null);
    try {
      const res = await requestDevnetGas();
      if (res.ok) {
        setGasNotice(res.message);
      } else {
        setPublishError(res.message);
      }
    } finally {
      setFundingGas(false);
    }
  };

  const handlePublishDossier = async () => {
    if (!run?.dossierId || publishing) return;
    setPublishError(null);
    setGasNotice(null);

    if (!user) {
      openAuthModal('wallet');
      return;
    }

    const activeWallet = walletAddress || user.wallets?.[0]?.address;
    if (!activeWallet) {
      setPublishError('No Solana wallet is linked to your account yet. Please sign in with Privy first.');
      return;
    }

    const latestBalance = await refreshSolBalance();
    if (latestBalance !== null && latestBalance < 0.005) {
      setPublishError(
        `Not enough SOL for gas fees. Your wallet has ${latestBalance.toFixed(4)} SOL (at least 0.005 SOL is needed to sign and store this proof on Solana ${SOLANA_NETWORK}).`
      );
      return;
    }

    setPublishing(true);
    try {
      const prep = await clientApiFetch<{ serializedBase64?: string }>(
        `/api/v1/dossiers/${run.dossierId}/publish`,
        {
          method: 'POST',
          body: JSON.stringify({
            mode: 'prepare_wallet_tx',
            walletAddress: activeWallet,
            makePublic: true,
          }),
        }
      );

      if (!prep.ok || !prep.data?.serializedBase64) {
        setPublishError(prep.error?.message || 'Unable to prepare Solana verification transaction.');
        return;
      }

      const sig = await signAndSendSerializedTx(prep.data.serializedBase64);

      const confirm = await clientApiFetch<{ explorerTxUrl?: string }>(
        `/api/v1/dossiers/${run.dossierId}/publish`,
        {
          method: 'POST',
          body: JSON.stringify({
            mode: 'confirm_wallet_tx',
            walletAddress: activeWallet,
            txSignature: sig,
          }),
        }
      );

      if (confirm.ok) {
        setPublishResult({
          txSignature: sig,
          explorerUrl:
            confirm.data?.explorerTxUrl ||
            `https://explorer.solana.com/tx/${sig}?cluster=${SOLANA_NETWORK}`,
          dossierId: run.dossierId,
        });
      } else {
        setPublishError(
          confirm.error?.message ||
            'Transaction signed on Solana, waiting for confirmation. Open the verification page to inspect.'
        );
      }
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'Wallet transaction signature was declined.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleHumanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    if (humanConclusion.trim().length < 10) {
      setHumanNotice('Please write at least 10 characters for your independent conclusion.');
      return;
    }
    setSubmittingHuman(true);
    setHumanNotice(null);
    try {
      const res = await clientApiFetch(`/api/v1/research/runs/${id}/human-submission`, {
        method: 'POST',
        body: JSON.stringify({
          conclusion: humanConclusion.trim(),
          recommendedVerdict: humanVerdict,
          confidence: Math.min(0.99, Math.max(0.01, Number(humanConfidence) || 0.65)),
          supportingArguments: [
            humanSupport.trim() || 'Independent human assessment grounded in current market structure and liquidity data.',
          ],
          contradictingArguments: humanCounter.trim() ? [humanCounter.trim()] : [],
          claims: [
            {
              claimType: 'hypothesis',
              statement: humanConclusion.trim(),
              evidenceIds: [],
            },
          ],
          invalidationConditions: [
            humanInvalidation.trim() || 'Material reversal in observed CoinGecko price or volume trend.',
          ],
        }),
      });
      if (res.ok) {
        setHumanConclusion('');
        setHumanSupport('');
        setHumanCounter('');
        setHumanInvalidation('');
        setHumanNotice('Your independent human analyst submission has been recorded with timestamp and authorship.');
        const subRes = await clientApiFetch<AnalystSubmission[]>(`/api/v1/research/runs/${id}/analysts`);
        if (subRes.ok && Array.isArray(subRes.data)) setSubmissions(subRes.data);
      } else {
        setHumanNotice(res.error?.message || 'Unable to record human analyst submission.');
      }
    } finally {
      setSubmittingHuman(false);
    }
  };

  const isRunning = !run || run.status === 'queued' || run.status === 'pending' || run.status === 'running';

  return (
    <AppShell
      title="Research Progress & Review"
      subtitle="Live independent Analyst Council review and verification"
      action={
        run?.dossierId && (
          <ScryButton href={`/dossiers/${run.dossierId}`} variant="secondary" size="sm">
            <span>Open Full Dossier</span>
            <ArrowRight className="h-4 w-4" />
          </ScryButton>
        )
      }
    >
      {/* Live Execution Status Banner */}
      <ScryCard hoverable={false} className="bg-white">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <ScryMascot
              state={
                run?.status === 'failed'
                  ? 'caution'
                  : publishResult
                    ? 'excited'
                    : isRunning
                      ? 'thinking'
                      : 'verified'
              }
              goggles
              size={104}
              showGroundTrack={false}
            />
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.11em] text-[#15803D]">
                Status: {run?.status || 'initializing'}
              </div>
              <h2 className="mt-1 text-[20px] font-semibold text-[#0D3B22]">
                {isRunning
                  ? 'Analyst Council examining live CoinGecko evidence...'
                  : run?.status === 'failed'
                    ? 'Research run encountered an error'
                    : 'Dossier synthesized and ready for Solana commitment'}
              </h2>
              {run?.errorMessage && (
                <p className="mt-1 text-[13px] text-[#B63B37]">{run.errorMessage}</p>
              )}
            </div>
          </div>

          {run?.dossierId && !publishResult && (
            <div className="flex flex-wrap items-center gap-3">
              {!walletAddress && (
                <ScryButton variant="secondary" size="sm" onClick={() => openAuthModal('wallet')}>
                  <span>Connect Wallet</span>
                </ScryButton>
              )}
              <ScryButton
                variant="primary"
                size="sm"
                onClick={() => void handlePublishDossier()}
                className="rounded-[14px]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{publishing ? 'Publishing Record...' : 'Publish & Verify Record'}</span>
              </ScryButton>
            </div>
          )}
        </div>

        {/* Low Gas Warning Banner before signing */}
        {run?.dossierId && !publishResult && walletAddress && !hasEnoughGas && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#EED39C] bg-[#FDF6E7] p-4">
            <div className="flex items-start gap-2.5 text-[13px] text-[#6B4B14]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B87D14]" />
              <div>
                <div className="font-semibold text-[#573B0D]">
                  Insufficient SOL for network fees ({solBalance !== null ? `${solBalance.toFixed(4)} SOL` : '0.0000 SOL'})
                </div>
                <p className="mt-0.5 text-[12.5px]">
                  You need at least 0.005 SOL in your wallet to sign and anchor this record on Solana ({SOLANA_NETWORK}).
                </p>
              </div>
            </div>
            {SOLANA_NETWORK === 'devnet' && (
              <ScryButton
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void handleGetDevnetGas()}
                className="rounded-[12px]"
              >
                <Coins className="h-4 w-4" />
                <span>{fundingGas ? 'Adding Devnet SOL...' : 'Get Free Devnet SOL'}</span>
              </ScryButton>
            )}
          </div>
        )}

        {gasNotice && (
          <div className="mt-4 rounded-[14px] border border-[#B9DFC4] bg-[#EAF8EE] px-4 py-2.5 text-[12.5px] text-[#15803D]">
            {gasNotice}
          </div>
        )}

        {publishError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#EBC5C3] bg-[#FDEEEE] px-4 py-3 text-[12.5px] text-[#B63B37]">
            <span>{publishError}</span>
            {SOLANA_NETWORK === 'devnet' && publishError.toLowerCase().includes('sol') && (
              <button
                type="button"
                disabled={fundingGas}
                onClick={() => void handleGetDevnetGas()}
                className="cursor-pointer rounded-lg bg-[#0D3B22] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#16A34A] disabled:opacity-60"
              >
                {fundingGas ? 'Funding...' : 'Get Free Devnet SOL'}
              </button>
            )}
          </div>
        )}

        {publishResult && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#BBE5C6] bg-[#EAF8EE] p-4">
            <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0D3B22]">
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
              <span>
                Committed on Solana {SOLANA_NETWORK}
                {publishResult.txSignature ? ` (${shortHash(publishResult.txSignature, 8, 8)})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-4">
              {publishResult.explorerUrl && (
                <a
                  href={publishResult.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                >
                  <span>Solana Explorer</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {publishResult.dossierId && (
                <Link
                  href={`/verify/${publishResult.dossierId}`}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                >
                  <span>Open Verification Page</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </ScryCard>

      {/* Judge Verdict Card */}
      {verdict && (
        <ScryCard hoverable={false} className="border-[#9ED4AE]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EFE9] pb-4">
            <div>
              <span className="scry-eyebrow text-[#15803D]">Decision Engine Verdict</span>
              <h3 className="mt-1 text-[22px] font-semibold capitalize text-[#0D3B22]">
                {verdict.verdict.replace(/_/g, ' ')}
              </h3>
            </div>
            <div className="rounded-[14px] bg-[#0D3B22] px-4 py-2 text-right text-white">
              <div className="font-mono text-[10px] uppercase text-[#9EC4AE]">Confidence</div>
              <div className="tabular-nums text-[20px] font-semibold text-[#69E64C]">
                {Math.round(verdict.confidence * 100)}%
              </div>
            </div>
          </div>

          <p className="mt-4 text-[14.5px] leading-relaxed text-[#2C4638]">
            {verdict.judgeExplanation}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[16px] bg-[#FDF6E7] p-4">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9A6712]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Strongest Opposing Argument</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#5E4212]">
                {verdict.strongestOpposingArgument}
              </p>
            </div>

            <div className="rounded-[16px] bg-[#F5F9F5] p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
                Confidence Explanation
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#4A6456]">
                {verdict.confidenceExplanation}
              </p>
            </div>
          </div>
        </ScryCard>
      )}

      {/* Live Progress Timeline + Independent Specialist Submissions */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <ScryCard hoverable={false} className="lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-semibold text-[#0D3B22]">Live Research Timeline</h3>
            {run?.status === 'completed' && (
              <span className="rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                Completed
              </span>
            )}
          </div>
          <ol className="mt-4 space-y-3.5">
            {events.length > 0 ? (
              events.map((ev, idx) => (
                <li key={ev.id || idx} className="flex items-start gap-3 text-[13px]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <div className="min-w-0">
                    <div className="font-mono text-[10.5px] font-semibold uppercase text-[#15803D]">
                      {(ev.eventType || 'update').replace(/_/g, ' ')}
                    </div>
                    <div className="mt-0.5 leading-relaxed text-[#4A6456]">{ev.message}</div>
                  </div>
                </li>
              ))
            ) : run?.status === 'completed' ? (
              <li className="flex items-center gap-2 text-[13px] text-[#15803D]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>Research run completed and dossier synthesized.</span>
              </li>
            ) : (
              <li className="flex items-center gap-2 text-[13px] text-[#5A7063]">
                <Clock className="h-4 w-4 text-[#16A34A]" />
                <span>Listening for live research progress updates...</span>
              </li>
            )}
          </ol>
        </ScryCard>

        <div className="space-y-4">
          <h3 className="text-[16px] font-semibold text-[#0D3B22]">
            Independent Specialist Submissions ({submissions.length})
          </h3>
          {submissions.map((sub) => (
            <ScryCard key={sub.id} hoverable={false}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.09em] text-[#0D3B22]">
                  {sub.role.replace(/_/g, ' ')}
                </span>
                <span className="rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D]">
                  {Math.round(sub.confidence * 100)}% confidence
                </span>
              </div>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#2C4638]">{sub.conclusion}</p>
              {sub.contradictingArguments && sub.contradictingArguments.length > 0 && (
                <div className="mt-3 rounded-[12px] bg-[#F5F9F5] p-3 text-[12px] text-[#5A7063]">
                  <strong className="text-[#0D3B22]">Counterargument: </strong>
                  {sub.contradictingArguments[0]}
                </div>
              )}
            </ScryCard>
          ))}

          {/* Human Analyst Council Contribution Form */}
          <ScryCard hoverable={false}>
            <div className="text-[16px] font-semibold text-[#0D3B22]">
              Contribute Independent Human Analysis
            </div>
            <p className="mt-1 text-[13px] text-[#556B5E]">
              Any researcher on Scry can submit an independent assessment to this council run with preserved authorship and timestamp.
            </p>
            <form onSubmit={handleHumanSubmit} className="mt-4 space-y-3">
              <textarea
                rows={3}
                required
                value={humanConclusion}
                onChange={(e) => setHumanConclusion(e.target.value)}
                placeholder="State your independent conclusion based on observed market evidence..."
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-[#F8F9F8] p-3 text-[13.5px] text-[#122119] focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={humanVerdict}
                  onChange={(e) => setHumanVerdict(e.target.value)}
                  className="rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 text-[13px]"
                >
                  <option value="bullish">Bullish</option>
                  <option value="bearish">Bearish</option>
                  <option value="neutral">Neutral</option>
                  <option value="high_risk">High Risk</option>
                  <option value="low_risk">Low Risk</option>
                  <option value="outperform">Outperform</option>
                  <option value="underperform">Underperform</option>
                  <option value="insufficient_evidence">Insufficient Evidence</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="0.99"
                  value={humanConfidence}
                  onChange={(e) => setHumanConfidence(e.target.value)}
                  placeholder="Confidence (0.01 to 0.99)"
                  className="rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 font-mono text-[13px]"
                />
              </div>
              <input
                type="text"
                value={humanSupport}
                onChange={(e) => setHumanSupport(e.target.value)}
                placeholder="Primary supporting argument..."
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13px]"
              />
              <input
                type="text"
                value={humanCounter}
                onChange={(e) => setHumanCounter(e.target.value)}
                placeholder="Strongest counterargument or risk (optional)..."
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13px]"
              />
              <input
                type="text"
                value={humanInvalidation}
                onChange={(e) => setHumanInvalidation(e.target.value)}
                placeholder="What would invalidate your view? (optional)"
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13px]"
              />
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <span>{submittingHuman ? 'Submitting...' : 'Submit Human Assessment'}</span>
              </ScryButton>
              {humanNotice && <p className="text-[12.5px] text-[#15803D]">{humanNotice}</p>}
            </form>
          </ScryCard>
        </div>
      </div>
    </AppShell>
  );
}
