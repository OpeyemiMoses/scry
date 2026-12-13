'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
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
import { SkeletonDashboard } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { RiseInText, WriteInText } from '@/components/MotionPrimitives';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import {
  formatPct,
  formatUsd,
  shortHash,
  type LiveAnalyst,
  type LiveDossierSummary,
  type LiveMarketAsset,
} from '@/lib/api';

interface LiveForecastItem {
  id: string;
  subject: string;
  forecastType: string;
  resolutionAt: string;
  status: string;
  confidence: number;
}

interface GlobalMarketData {
  data?: {
    total_market_cap?: { usd?: number };
    total_volume?: { usd?: number };
    market_cap_percentage?: { btc?: number };
    market_cap_change_percentage_24h_usd?: number;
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
}

interface ReputationData {
  credibilityScore?: number;
  resolvedCount?: number;
  unresolvedCount?: number;
  brierScore?: number | null;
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
    (walletAddress ? `Researcher ${shortHash(walletAddress, 4, 4)}` : 'Research Workspace');

  const globalCap = globalData?.total_market_cap?.usd ?? null;
  const globalVol = globalData?.total_volume?.usd ?? null;
  const globalDelta = globalData?.market_cap_change_percentage_24h_usd ?? null;
  const btcDom = globalData?.market_cap_percentage?.btc ?? null;

  return (
    <AppShell loadingSidebar={loading}>
      {loading ? (
        <SkeletonDashboard />
      ) : (
        <>
          {/* Pure-White Welcome Command Banner with Soft Blended Corner Glow */}
          <section className="relative overflow-hidden rounded-[24px] border border-[#E6EAE7] bg-white p-6 sm:p-7 shadow-[0_14px_38px_rgba(13,59,34,0.04)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-[#4CD63C]/12 blur-2xl"
            />

            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-[640px] space-y-2.5">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#15803D]">
                  <span className="h-2 w-2 rounded-full bg-[#4CD63C]" />
                  <WriteInText text="Live Market Intelligence" immediate speedMs={24} />
                </div>
                <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#0D3B22] sm:text-[32px]">
                  <RiseInText immediate baseDelay={60} lines={[`Welcome back, ${researcherName}`]} />
                </h1>
                <p className="text-[14.5px] leading-relaxed text-[#556B5E]">
                  Inspect live market evidence, launch an independent Analyst Council review, publish verified dossiers, and track forecast outcomes.
                </p>
                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[15px] px-5">
                    <FlaskConical className="h-4 w-4" />
                    <span>Start Research Inquiry</span>
                  </ScryButton>
                  <ScryButton
                    href="/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308"
                    variant="secondary"
                    size="sm"
                  >
                    <span>Verify a Record</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </ScryButton>
                </div>
              </div>

              <div className="flex items-center gap-4 self-start lg:self-center">
                <ScryMascot
                  state="wink"
                  goggles
                  showGroundTrack={false}
                  size={114}
                  label="Scry dashboard companion"
                />
                {!user && (
                  <div className="max-w-[215px] rounded-[16px] border border-[#E6EAE7] bg-[#FAFAFA] p-3.5 text-[12px]">
                    <div className="font-semibold text-[#0D3B22]">Connect Wallet or Sign In</div>
                    <p className="mt-1 text-[#556B5E]">
                      Sign in to publish dossiers and seal public verification records.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAuthModal('wallet')}
                      className="scry-underline-draw mt-2.5 inline-flex items-center gap-1.5 font-semibold text-[#16A34A] hover:text-[#0D3B22]"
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

          {/* Live Market Overview Strip with Real Official Asset Images */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#0D3B22]">
                  Live Market Overview
                </h2>
                {globalCap && (
                  <span className="font-mono text-[11.5px] text-[#64786C]">
                    Global Cap {formatUsd(globalCap)}
                    {globalDelta !== null ? ` (${formatPct(globalDelta)})` : ''} · 24h Vol {formatUsd(globalVol)}
                    {btcDom !== null ? ` · BTC ${btcDom.toFixed(1)}%` : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-5">
                <CoinGeckoAttribution />
                <ScryButton href="/markets" variant="secondary" size="sm">
                  <span>All Markets</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {markets.map((asset) => {
                const pct = asset.price_change_percentage_24h;
                const positive = pct !== null && pct >= 0;
                const selected = selectedChartAsset.id === asset.id;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedChartAsset({ id: asset.id, name: asset.name })}
                    className={`rounded-[20px] border bg-white p-5 text-left transition-all duration-300 ease-out hover:-translate-y-1 ${
                      selected
                        ? 'border-[#16A34A] shadow-[0_16px_36px_rgba(22,163,74,0.10)]'
                        : 'border-[#E6EAE7] hover:border-[#B9DFC4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <AssetAvatar
                          src={asset.image}
                          id={asset.id}
                          symbol={asset.symbol}
                          name={asset.name}
                          size={38}
                        />
                        <div>
                          <div className="text-[14px] font-semibold text-[#0D3B22]">{asset.name}</div>
                          <div className="font-mono text-[10.5px] uppercase text-[#64786C]">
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
                          {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          {formatPct(pct)}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-2">
                      <strong className="tabular-nums text-[22px] font-semibold tracking-[-0.025em] text-[#0D3B22]">
                        {formatUsd(asset.current_price)}
                      </strong>
                      <span className="font-mono text-[11px] text-[#64786C]">
                        Vol {formatUsd(asset.total_volume)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Quick Inquiry Launcher + Live Interactive Historical Chart */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
            <ScryCard hoverable={false} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="scry-eyebrow text-[#15803D]">Quick Inquiry</span>
                  <span className="text-[11px] font-medium text-[#64786C]">
                    Independent Council Review
                  </span>
                </div>
                <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                  Ask the Analyst Council
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#556B5E]">
                  Frame a clear market question. Scry preserves live evidence before running independent specialist analysts.
                </p>

                <form onSubmit={handleQuickInquiry} className="mt-5 space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-[12px] font-semibold text-[#0D3B22]">Research Question</span>
                    <textarea
                      rows={3}
                      value={quickQuestion}
                      onChange={(e) => setQuickQuestion(e.target.value)}
                      placeholder="Will SOL outperform ETH over the next 7 days given current volume and liquidity depth?"
                      className="w-full rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] p-3.5 text-[13.5px] text-[#122119] placeholder:text-[#7B8F83] transition-colors focus:border-[#16A34A] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-[12px] font-semibold text-[#0D3B22]">Primary Asset</span>
                      <select
                        value={quickAsset}
                        onChange={(e) => setQuickAsset(e.target.value)}
                        className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 text-[13px] font-medium text-[#122119] focus:border-[#16A34A] focus:outline-none"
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
                        className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 text-[13px] font-medium text-[#122119] focus:border-[#16A34A] focus:outline-none"
                      >
                        <option value="directional_price">Directional Price Forecast</option>
                        <option value="relative_performance">Relative Performance</option>
                        <option value="liquidity">Liquidity Assessment</option>
                        <option value="volatility">Volatility Forecast</option>
                        <option value="risk_assessment">Risk Assessment</option>
                        <option value="research_only">Deep Research Thesis</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px] px-5">
                      <FlaskConical className="h-4 w-4" />
                      <span>Configure Council</span>
                    </ScryButton>
                    <ScryButton href={`/markets/${quickAsset}`} variant="secondary" size="sm">
                      <span>Inspect {quickAsset.toUpperCase()} first</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </form>
              </div>
            </ScryCard>

            <MarketChart
              assetId={selectedChartAsset.id}
              assetName={selectedChartAsset.name}
              initialDays="7"
            />
          </section>

          {/* Main 2-Column Command Grid */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-6">
              {/* Recent Dossiers */}
              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-3 border-b border-[#F0F2F1] pb-4">
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                      Recent Published Dossiers
                    </h2>
                  </div>
                  <ScryButton href="/dossiers" variant="secondary" size="sm">
                    <span>View library</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>

                {dossiers.length > 0 ? (
                  <div className="mt-4 divide-y divide-[#F0F2F1]">
                    {dossiers.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-col justify-between gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <AssetAvatar
                            id={d.assets?.[0]?.coingeckoId}
                            symbol={d.assets?.[0]?.symbol}
                            name={d.assets?.[0]?.name}
                            size={36}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#15803D]">
                                {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                              </span>
                              <span className="text-[11px] capitalize text-[#64786C]">
                                {d.publicationState}
                              </span>
                            </div>
                            <Link
                              href={`/dossiers/${d.id}`}
                              className="block truncate text-[15px] font-semibold text-[#0D3B22] transition-colors hover:text-[#16A34A]"
                            >
                              {d.title}
                            </Link>
                            <p className="line-clamp-1 text-[12.5px] text-[#556B5E]">
                              {d.executiveSummary}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4">
                          <Link
                            href={`/verify/${d.id}`}
                            className="scry-underline-draw inline-flex items-center gap-1 text-[12px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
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
                      description="Run your first Analyst Council inquiry to create an evidence-backed dossier."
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
                <div className="flex items-center justify-between gap-3 border-b border-[#F0F2F1] pb-4">
                  <div className="flex items-center gap-2.5">
                    <Target className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                      Forecasts Approaching Resolution
                    </h2>
                  </div>
                  <ScryButton href="/forecasts" variant="secondary" size="sm">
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
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#ECEFEF] bg-[#FAFAFA] p-4 transition-all hover:border-[#B9DFC4] hover:bg-white"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-semibold capitalize text-[#15803D]">
                              {f.forecastType.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[#64786C]">
                              Confidence {Math.round(f.confidence * 100)}%
                            </span>
                          </div>
                          <div className="text-[14px] font-semibold text-[#0D3B22]">{f.subject}</div>
                        </div>
                        <div className="flex items-center gap-3 text-right">
                          <div className="inline-flex items-center gap-1.5 text-[11.5px] text-[#64786C]">
                            <Clock className="h-3.5 w-3.5 text-[#D9A85B]" />
                            <span>{new Date(f.resolutionAt).toLocaleDateString()}</span>
                          </div>
                          <span className="rounded-full bg-[#EAF8EE] px-2.5 py-1 text-[10.5px] font-semibold capitalize text-[#15803D]">
                            {f.status}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 rounded-[16px] bg-[#FAFAFA] p-5 text-center text-[13px] text-[#556B5E]">
                    No open forecasts yet. Attach a measurable target to any new inquiry to track real outcomes.
                  </div>
                )}
              </ScryCard>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Personal Calibration */}
              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-2 border-b border-[#F0F2F1] pb-3.5">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                      Track Record
                    </h2>
                  </div>
                  <ScryButton href="/app/reputation" variant="secondary" size="sm">
                    <span>Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>

                {user ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-[14px] bg-[#F8F9F8] p-3.5">
                      <div className="text-[11px] text-[#64786C]">Calibration Score</div>
                      <div className="mt-1 tabular-nums text-[20px] font-semibold text-[#0D3B22]">
                        {reputation?.brierScore != null ? reputation.brierScore.toFixed(3) : 'N/A'}
                      </div>
                    </div>
                    <div className="rounded-[14px] bg-[#F8F9F8] p-3.5">
                      <div className="text-[11px] text-[#64786C]">Resolved</div>
                      <div className="mt-1 tabular-nums text-[20px] font-semibold text-[#15803D]">
                        {reputation?.resolvedCount ?? 0}
                      </div>
                    </div>
                    <div className="col-span-2 rounded-[14px] border border-[#ECEFEF] p-3 text-[12px] text-[#556B5E]">
                      Active forecasts: <strong className="text-[#0D3B22]">{reputation?.unresolvedCount ?? 0}</strong>. Accuracy updates automatically upon market resolution.
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3 text-[13px] text-[#556B5E]">
                    <p>
                      Sign in or connect your wallet to build an independently measured track record.
                    </p>
                    <ScryButton
                      variant="soft"
                      size="sm"
                      onClick={() => openAuthModal('wallet')}
                      className="w-full"
                    >
                      <Wallet className="h-4 w-4" />
                      <span>Connect to Track Record</span>
                    </ScryButton>
                  </div>
                )}
              </ScryCard>

              {/* Watchlists & Alerts */}
              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-2 border-b border-[#F0F2F1] pb-3.5">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                      Watchlists &amp; Alerts
                    </h2>
                  </div>
                  <ScryButton href="/app/watchlists" variant="secondary" size="sm">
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
                        className="flex items-center justify-between rounded-[14px] bg-[#F8F9F8] px-3.5 py-2.5 text-[13px] hover:bg-[#EAF8EE]"
                      >
                        <span className="font-semibold text-[#0D3B22]">{w.name}</span>
                        <span className="text-[11.5px] text-[#64786C]">
                          {w.items?.length ?? 0} tracked
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="rounded-[14px] bg-[#F8F9F8] p-3.5 text-[12.5px] text-[#556B5E]">
                      Follow assets, researchers, and price or liquidity alerts in your watchlists.
                    </div>
                  )}

                  {notifications.length > 0 && (
                    <div className="space-y-2 border-t border-[#F0F2F1] pt-3">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64786C]">
                        <Bell className="h-3 w-3 text-[#16A34A]" />
                        <span>Recent Alerts</span>
                      </div>
                      {notifications.slice(0, 2).map((n) => (
                        <div key={n.id} className="rounded-[12px] border border-[#ECEFEF] p-2.5 text-[12px]">
                          <div className="font-semibold text-[#0D3B22]">{n.title}</div>
                          <div className="mt-0.5 text-[#556B5E]">{n.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </ScryCard>

              {/* Analyst Council */}
              <ScryCard hoverable={false}>
                <div className="flex items-center justify-between gap-2 border-b border-[#F0F2F1] pb-3.5">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="text-[16px] font-semibold text-[#0D3B22]">
                      Analyst Council ({analysts.length || 12})
                    </h2>
                  </div>
                  <ScryButton href="/app/council" variant="secondary" size="sm">
                    <span>Council</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>

                <div className="mt-3.5 space-y-1.5">
                  {analysts.slice(0, 5).map((a) => (
                    <Link
                      key={a.id}
                      href={`/analysts/${a.id}`}
                      className="flex items-center justify-between rounded-[12px] px-2.5 py-2 text-[13px] transition-colors hover:bg-[#F8F9F8]"
                    >
                      <span className="truncate font-medium text-[#0D3B22]">{a.displayName}</span>
                      <span className="shrink-0 text-[11px] font-semibold uppercase text-[#15803D]">
                        {a.kind}
                      </span>
                    </Link>
                  ))}
                </div>
              </ScryCard>

              {/* Clean Verification Status Card (Zero developer jargon) */}
              <div className="rounded-[20px] bg-gradient-to-br from-[#0D3B22] to-[#0A2D1A] p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#69E64C]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Public Verification</span>
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-[#4CD63C]" />
                </div>
                <div className="mt-2.5 text-[14.5px] font-semibold text-white">
                  Solana Verification Active
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#B6D7C2]">
                  Published dossiers, forecasts, and outcomes receive permanent public timestamps that anyone can independently check.
                </p>
                <div className="mt-4">
                  <Link
                    href="/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308"
                    className="scry-underline-draw inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#69E64C] hover:text-white"
                  >
                    <span>Inspect a verified record</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
