'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  ShieldCheck,
  Star,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { ScryMascot } from '@scry/ui';
import { AppShell } from '@/components/app/AppShell';
import { MarketChart } from '@/components/app/MarketChart';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import {
  formatPct,
  formatUsd,
  shortHash,
  SOLANA_NETWORK,
  SOLANA_PROGRAM_ID,
  type LiveAnalyst,
  type LiveDossierSummary,
  type LiveMarketAsset,
} from '@/lib/api';

interface LiveForecastItem {
  id: string;
  subject: string;
  forecastType: string;
  horizonDays?: number | null;
  resolutionAt: string;
  status: string;
  confidence: number;
  targetCondition?: Record<string, unknown>;
}

interface GlobalMarketData {
  data?: {
    total_market_cap?: { usd?: number };
    total_volume?: { usd?: number };
    market_cap_percentage?: { btc?: number; eth?: number; sol?: number };
    market_cap_change_percentage_24h_usd?: number;
    active_cryptocurrencies?: number;
  };
}

interface WatchlistItem {
  id: string;
  name: string;
  items?: Array<{ itemType: string; itemId: string }>;
}

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

interface ReputationData {
  credibilityScore?: number;
  resolvedCount?: number;
  unresolvedCount?: number;
  brierScore?: number | null;
  calibrationError?: number | null;
  directionalAccuracy?: number | null;
}

export function DashboardClient() {
  const router = useRouter();
  const { user, walletAddress, openAuthModal } = useScryAuth();

  const [markets, setMarkets] = useState<LiveMarketAsset[]>([]);
  const [globalData, setGlobalData] = useState<GlobalMarketData['data'] | null>(null);
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [forecasts, setForecasts] = useState<LiveForecastItem[]>([]);
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [watchlists, setWatchlists] = useState<WatchlistItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reputation, setReputation] = useState<ReputationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChartAsset, setSelectedChartAsset] = useState<{ id: string; name: string }>({
    id: 'solana',
    name: 'Solana',
  });

  // Quick Inquiry launcher state
  const [quickQuestion, setQuickQuestion] = useState('');
  const [quickAsset, setQuickAsset] = useState('solana');
  const [quickCategory, setQuickCategory] = useState('directional_price');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      const [mRes, gRes, dRes, fRes, aRes] = await Promise.all([
        clientApiFetch<LiveMarketAsset[]>(
          '/api/v1/markets/assets?ids=solana,bitcoin,ethereum,jupiter-exchange-solana&per_page=4'
        ),
        clientApiFetch<GlobalMarketData>('/api/v1/markets/global'),
        clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=6'),
        clientApiFetch<LiveForecastItem[]>('/api/v1/forecasts?limit=6'),
        clientApiFetch<LiveAnalyst[]>('/api/v1/analysts'),
      ]);

      if (!active) return;
      if (mRes.ok && Array.isArray(mRes.data)) setMarkets(mRes.data);
      if (gRes.ok && gRes.data?.data) setGlobalData(gRes.data.data);
      if (dRes.ok && Array.isArray(dRes.data)) setDossiers(dRes.data);
      if (fRes.ok && Array.isArray(fRes.data)) setForecasts(fRes.data);
      if (aRes.ok && Array.isArray(aRes.data)) setAnalysts(aRes.data);

      if (user?.id) {
        const [wRes, nRes, rRes] = await Promise.all([
          clientApiFetch<WatchlistItem[]>('/api/v1/watchlists'),
          clientApiFetch<NotificationItem[]>('/api/v1/notifications'),
          clientApiFetch<ReputationData>(`/api/v1/reputation/${user.id}`),
        ]);
        if (!active) return;
        if (wRes.ok && Array.isArray(wRes.data)) setWatchlists(wRes.data);
        if (nRes.ok && Array.isArray(nRes.data)) setNotifications(nRes.data);
        if (rRes.ok && rRes.data) setReputation(rRes.data);
      }

      setLoading(false);
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleQuickInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickQuestion.trim()) params.set('q', quickQuestion.trim());
    params.set('asset', quickAsset);
    params.set('category', quickCategory);
    router.push(`/app/research/new?${params.toString()}`);
  };

  const researcherName =
    user?.profile?.displayName ||
    user?.displayName ||
    (walletAddress ? `Researcher ${shortHash(walletAddress, 4, 4)}` : 'Research Command Center');

  const globalCap = globalData?.total_market_cap?.usd ?? null;
  const globalVol = globalData?.total_volume?.usd ?? null;
  const globalDelta = globalData?.market_cap_change_percentage_24h_usd ?? null;
  const btcDom = globalData?.market_cap_percentage?.btc ?? null;

  return (
    <AppShell>
      {/* ============================================================
          WELCOME COMMAND BANNER (Matches Landing Soft Mint Canvas)
      ============================================================ */}
      <section className="relative overflow-hidden rounded-[24px] border border-[#D6E4DA] bg-gradient-to-br from-[#EFF8F0] via-[#F7FCF8] to-white p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#C7F2CE]/55 blur-xl"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-[640px] space-y-2.5">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#15803D]">
              <span className="h-2 w-2 rounded-full bg-[#4CD63C]" />
              <span>Live Research Command Center · Solana {SOLANA_NETWORK}</span>
            </div>
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#0D3B22] sm:text-[32px]">
              Welcome back, {researcherName}
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#4A6456]">
              Inspect live CoinGecko evidence, launch an independent Analyst Council run, publish immutable dossiers, and track calibrated forecast outcomes.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[15px] px-5">
                <FlaskConical className="h-4 w-4" />
                <span>Start Research Inquiry</span>
              </ScryButton>
              {/* Strictly NO background and NO stroke on secondary button */}
              <ScryButton
                href="/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308"
                variant="secondary"
                size="sm"
              >
                <span>Verify Onchain Dossier</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </ScryButton>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start lg:self-center">
            <ScryMascot
              state={loading ? 'walk' : 'wink'}
              goggles
              showGroundTrack={false}
              size={118}
              label="Scry dashboard companion"
            />
            {!user && (
              <div className="max-w-[210px] rounded-[16px] border border-[#D6E4DA] bg-white p-3.5 text-[12px]">
                <div className="font-semibold text-[#0D3B22]">Connect Wallet or Sign In</div>
                <p className="mt-1 text-[#5A7063]">
                  Authenticate to publish dossiers and sign Solana Devnet commitments.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal('wallet')}
                  className="mt-2.5 inline-flex items-center gap-1.5 font-semibold text-[#16A34A] hover:text-[#0D3B22]"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>Connect now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          LIVE COINGECKO GLOBAL & ASSET OVERVIEW STRIP
      ============================================================ */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#0D3B22]">
              Live Market Overview
            </h2>
            {globalCap && (
              <span className="font-mono text-[11px] text-[#5A7063]">
                Global Cap {formatUsd(globalCap)}
                {globalDelta !== null ? ` (${formatPct(globalDelta)})` : ''} · 24h Vol {formatUsd(globalVol)}
                {btcDom !== null ? ` · BTC ${btcDom.toFixed(1)}%` : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <CoinGeckoAttribution />
            <ScryButton href="/markets" variant="secondary" size="sm" className="!min-h-0 !px-0">
              <span>All Markets</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </ScryButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {markets.length > 0 ? (
            markets.map((asset) => {
              const pct = asset.price_change_percentage_24h;
              const positive = pct !== null && pct >= 0;
              const selected = selectedChartAsset.id === asset.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedChartAsset({ id: asset.id, name: asset.name })}
                  className={`rounded-[20px] border bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                    selected
                      ? 'border-[#16A34A] shadow-[0_14px_34px_rgba(22,163,74,0.10)]'
                      : 'border-[#D6E4DA] hover:border-[#9ED4AE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D3B22] font-mono text-[11px] font-bold uppercase text-[#69E64C]">
                        {asset.symbol.slice(0, 4)}
                      </span>
                      <div>
                        <div className="text-[14px] font-semibold text-[#0D3B22]">{asset.name}</div>
                        <div className="font-mono text-[10px] uppercase text-[#5A7063]">
                          Rank #{asset.market_cap_rank ?? 'N/A'}
                        </div>
                      </div>
                    </div>
                    {pct !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                          positive
                            ? 'bg-[#EAF8EE] text-[#15803D]'
                            : 'bg-[#FDEEEE] text-[#B63B37]'
                        }`}
                      >
                        {positive ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        {formatPct(pct)}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <strong className="tabular-nums text-[22px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                      {formatUsd(asset.current_price)}
                    </strong>
                    <span className="font-mono text-[11px] text-[#5A7063]">
                      Vol {formatUsd(asset.total_volume)}
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="col-span-full">
              <StatePanel
                compact
                mascotState={loading ? 'walk' : 'caution'}
                title={loading ? 'Loading live CoinGecko markets...' : 'Market feed temporarily unavailable'}
                description={
                  loading
                    ? 'Fetching real spot prices, market caps, and 24h volumes from CoinGecko Analyst API.'
                    : 'Ensure the local Scry API is reachable on port 4000.'
                }
              />
            </div>
          )}
        </div>
      </section>

      {/* ============================================================
          QUICK INQUIRY LAUNCHER + LIVE INTERACTIVE ASSET CHART
      ============================================================ */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Quick Inquiry Creator Card */}
        <ScryCard hoverable={false} className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="scry-eyebrow text-[#15803D]">Quick Inquiry</span>
              <span className="font-mono text-[10px] text-[#5A7063]">
                Blind Council + Solana Commitment
              </span>
            </div>
            <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
              Ask the Analyst Council
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[#5A7063]">
              Frame a structured research question. Scry snapshots live CoinGecko evidence before running independent specialist analysts.
            </p>

            <form onSubmit={handleQuickInquiry} className="mt-5 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-[12px] font-semibold text-[#0D3B22]">Research Question</span>
                <textarea
                  rows={3}
                  value={quickQuestion}
                  onChange={(e) => setQuickQuestion(e.target.value)}
                  placeholder="Will SOL outperform ETH over the next 7 days given Solana DEX volume and liquidity depth?"
                  className="w-full rounded-[14px] border border-[#D6E4DA] bg-[#F5F9F5] p-3.5 text-[13.5px] text-[#16281E] placeholder:text-[#7B9285] focus:border-[#16A34A] focus:bg-white focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#0D3B22]">Primary Asset</span>
                  <select
                    value={quickAsset}
                    onChange={(e) => setQuickAsset(e.target.value)}
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-2.5 text-[13px] font-medium text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                  >
                    <option value="solana">Solana (SOL)</option>
                    <option value="bitcoin">Bitcoin (BTC)</option>
                    <option value="ethereum">Ethereum (ETH)</option>
                    <option value="jupiter-exchange-solana">Jupiter (JUP)</option>
                    <option value="bonk">Bonk (BONK)</option>
                    <option value="raydium">Raydium (RAY)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#0D3B22]">Decision Type</span>
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                    className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-2.5 text-[13px] font-medium text-[#16281E] focus:border-[#16A34A] focus:outline-none"
                  >
                    <option value="directional_price">Directional Price Forecast</option>
                    <option value="relative_performance">Relative Performance</option>
                    <option value="liquidity">DEX Liquidity Assessment</option>
                    <option value="volatility">Volatility Forecast</option>
                    <option value="risk_assessment">Protocol Risk Assessment</option>
                    <option value="research_only">Deep Research Thesis</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px] px-5">
                  <FlaskConical className="h-4 w-4" />
                  <span>Configure Council</span>
                </ScryButton>
                <ScryButton href={`/markets/${quickAsset}`} variant="secondary" size="sm" className="!px-0">
                  <span>Inspect {quickAsset.toUpperCase()} first</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>
            </form>
          </div>
        </ScryCard>

        {/* Interactive Historical CoinGecko Chart */}
        <MarketChart
          assetId={selectedChartAsset.id}
          assetName={selectedChartAsset.name}
          initialDays="7"
        />
      </section>

      {/* ============================================================
          MAIN 2-COLUMN COMMAND GRID (Dossiers & Forecasts | Performance, Watchlists & Council)
      ============================================================ */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        {/* LEFT COLUMN: Recent Dossiers + Forecasts Approaching Resolution */}
        <div className="space-y-6">
          {/* Active & Recent Dossiers */}
          <ScryCard hoverable={false}>
            <div className="flex items-center justify-between gap-3 border-b border-[#E8F0EA] pb-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                  Recent Published Dossiers
                </h2>
              </div>
              <ScryButton href="/dossiers" variant="secondary" size="sm" className="!min-h-0 !px-0">
                <span>View library</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>

            {dossiers.length > 0 ? (
              <div className="mt-4 divide-y divide-[#EDF4EF]">
                {dossiers.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#0D3B22] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#69E64C]">
                          {d.assets?.[0]?.symbol || 'MULTI'}
                        </span>
                        <span className="rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold capitalize text-[#15803D]">
                          {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                        </span>
                        <span className="font-mono text-[10px] uppercase text-[#5A7063]">
                          {d.publicationState}
                        </span>
                      </div>
                      <Link
                        href={`/dossiers/${d.id}`}
                        className="block truncate text-[15px] font-semibold text-[#0D3B22] transition-colors hover:text-[#16A34A]"
                      >
                        {d.title}
                      </Link>
                      <p className="line-clamp-1 text-[12.5px] text-[#5A7063]">
                        {d.executiveSummary}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <Link
                        href={`/verify/${d.id}`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Verify</span>
                      </Link>
                      <ScryButton href={`/dossiers/${d.id}`} variant="soft" size="sm" className="!min-h-[34px] !px-3.5">
                        <span>Open</span>
                      </ScryButton>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <StatePanel
                  compact
                  mascotState="idle"
                  title="No public dossiers yet"
                  description="Run your first Analyst Council inquiry to generate an evidence-backed dossier and commit it on Solana Devnet."
                  action={
                    <ScryButton href="/app/research/new" variant="primary" size="sm">
                      <span>Create First Dossier</span>
                    </ScryButton>
                  }
                />
              </div>
            )}
          </ScryCard>

          {/* Forecasts Approaching Resolution */}
          <ScryCard hoverable={false}>
            <div className="flex items-center justify-between gap-3 border-b border-[#E8F0EA] pb-4">
              <div className="flex items-center gap-2.5">
                <Target className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                  Forecasts & Resolution Queue
                </h2>
              </div>
              <ScryButton href="/forecasts" variant="secondary" size="sm" className="!min-h-0 !px-0">
                <span>All forecasts</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>

            {forecasts.length > 0 ? (
              <div className="mt-4 space-y-3">
                {forecasts.map((f) => (
                  <Link
                    key={f.id}
                    href={`/forecasts/${f.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E4EFE7] bg-[#F8FCF9] p-4 transition-colors hover:border-[#9ED4AE] hover:bg-white"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#15803D]">
                          {f.forecastType.replace(/_/g, ' ')}
                        </span>
                        <span className="font-mono text-[10px] text-[#5A7063]">
                          Conf. {Math.round(f.confidence * 100)}%
                        </span>
                      </div>
                      <div className="text-[14px] font-semibold text-[#0D3B22]">{f.subject}</div>
                    </div>
                    <div className="flex items-center gap-3 text-right">
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#5A7063]">
                        <Clock className="h-3.5 w-3.5 text-[#D9A85B]" />
                        <span>{new Date(f.resolutionAt).toLocaleDateString()}</span>
                      </div>
                      <span className="rounded-lg bg-[#EAF8EE] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                        {f.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-[16px] bg-[#F5F9F5] p-5 text-center text-[13px] text-[#5A7063]">
                No open forecasts in queue yet. Attach measurable evaluation criteria to any new inquiry to track calibrated outcomes.
              </div>
            )}
          </ScryCard>
        </div>

        {/* RIGHT COLUMN: Personal Performance, Watchlists/Alerts, Council & Chain Status */}
        <div className="space-y-6">
          {/* Personal Performance & Calibration */}
          <ScryCard hoverable={false}>
            <div className="flex items-center justify-between gap-2 border-b border-[#E8F0EA] pb-3.5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                  Personal Calibration
                </h2>
              </div>
              <ScryButton href="/app/reputation" variant="secondary" size="sm" className="!min-h-0 !px-0">
                <span>Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>

            {user ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[14px] bg-[#F5F9F5] p-3.5">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
                  <div className="mt-1 tabular-nums text-[20px] font-semibold text-[#0D3B22]">
                    {reputation?.brierScore != null ? reputation.brierScore.toFixed(3) : 'N/A'}
                  </div>
                </div>
                <div className="rounded-[14px] bg-[#F5F9F5] p-3.5">
                  <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolved</div>
                  <div className="mt-1 tabular-nums text-[20px] font-semibold text-[#15803D]">
                    {reputation?.resolvedCount ?? 0}
                  </div>
                </div>
                <div className="col-span-2 rounded-[14px] border border-[#E4EFE7] p-3 text-[12px] text-[#5A7063]">
                  Unresolved forecasts: <strong className="text-[#0D3B22]">{reputation?.unresolvedCount ?? 0}</strong>. Performance updates automatically upon CoinGecko historical resolution.
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-[13px] text-[#5A7063]">
                <p>
                  Sign in or connect your Solana Devnet wallet to build an independently measured Brier calibration record.
                </p>
                <ScryButton
                  variant="soft"
                  size="sm"
                  onClick={() => openAuthModal('wallet')}
                  className="w-full"
                >
                  <Wallet className="h-4 w-4" />
                  <span>Connect Wallet to Track Record</span>
                </ScryButton>
              </div>
            )}
          </ScryCard>

          {/* Watchlists & Alerts */}
          <ScryCard hoverable={false}>
            <div className="flex items-center justify-between gap-2 border-b border-[#E8F0EA] pb-3.5">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                  Watchlists & Alerts
                </h2>
              </div>
              <ScryButton href="/app/watchlists" variant="secondary" size="sm" className="!min-h-0 !px-0">
                <span>Manage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>

            <div className="mt-4 space-y-2.5">
              {watchlists.length > 0 ? (
                watchlists.slice(0, 3).map((w) => (
                  <Link
                    key={w.id}
                    href="/app/watchlists"
                    className="flex items-center justify-between rounded-[14px] bg-[#F5F9F5] px-3.5 py-2.5 text-[13px] hover:bg-[#EAF8EE]"
                  >
                    <span className="font-semibold text-[#0D3B22]">{w.name}</span>
                    <span className="font-mono text-[11px] text-[#5A7063]">
                      {w.items?.length ?? 0} tracked
                    </span>
                  </Link>
                ))
              ) : (
                <div className="rounded-[14px] bg-[#F5F9F5] p-3.5 text-[12.5px] text-[#5A7063]">
                  Track CoinGecko assets, researchers, and price/liquidity triggers in your watchlists.
                </div>
              )}

              {notifications.length > 0 && (
                <div className="space-y-2 border-t border-[#E8F0EA] pt-3">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#5A7063]">
                    <Bell className="h-3 w-3 text-[#16A34A]" />
                    <span>Recent Alerts</span>
                  </div>
                  {notifications.slice(0, 2).map((n) => (
                    <div key={n.id} className="rounded-[12px] border border-[#E6EFE9] p-2.5 text-[12px]">
                      <div className="font-semibold text-[#0D3B22]">{n.title}</div>
                      <div className="mt-0.5 text-[#5A7063]">{n.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ScryCard>

          {/* Specialist Analyst Council Roster */}
          <ScryCard hoverable={false}>
            <div className="flex items-center justify-between gap-2 border-b border-[#E8F0EA] pb-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                  Analyst Council ({analysts.length || 12})
                </h2>
              </div>
              <ScryButton href="/app/council" variant="secondary" size="sm" className="!min-h-0 !px-0">
                <span>Council</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </ScryButton>
            </div>

            <div className="mt-3.5 space-y-2">
              {analysts.slice(0, 5).map((a) => (
                <Link
                  key={a.id}
                  href={`/analysts/${a.id}`}
                  className="flex items-center justify-between rounded-[12px] px-2.5 py-2 text-[13px] transition-colors hover:bg-[#F5F9F5]"
                >
                  <span className="truncate font-medium text-[#0D3B22]">{a.displayName}</span>
                  <span className="shrink-0 font-mono text-[10px] uppercase text-[#15803D]">
                    {a.kind}
                  </span>
                </Link>
              ))}
            </div>
          </ScryCard>

          {/* Live Solana Devnet Program Card */}
          <div className="rounded-[20px] bg-[#0D3B22] p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#69E64C]">
                <Activity className="h-3.5 w-3.5" />
                <span>Solana Commitment Layer</span>
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#4CD63C]" />
            </div>
            <div className="mt-2.5 font-mono text-[12px] text-[#D8F2E0]">
              Program: {shortHash(SOLANA_PROGRAM_ID, 8, 8)}
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#A8CCB5]">
              14 Anchor instructions live on Devnet for dossiers, forecasts, evidence roots, outcomes, bounties, and disputes.
            </p>
            <div className="mt-4">
              <a
                href={`https://explorer.solana.com/address/${SOLANA_PROGRAM_ID}?cluster=${SOLANA_NETWORK}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#69E64C] hover:text-white"
              >
                <span>Inspect on Solana Explorer</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
