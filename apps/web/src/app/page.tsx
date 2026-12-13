import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  GitCompare,
  Layers,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard, ScryCardArt } from '@/components/ScryCard';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { HeroMascots } from '@/components/landing/HeroMascots';
import { InteractiveProvenanceDemo } from '@/components/landing/InteractiveProvenanceDemo';
import { VerificationOrbit } from '@/components/landing/VerificationOrbit';
import { MascotLineup } from '@/components/landing/MascotLineup';
import {
  formatPct,
  formatUsd,
  loadLandingData,
  shortHash,
  SOLANA_NETWORK,
  SOLANA_PROGRAM_ID,
} from '@/lib/api';

export const dynamic = 'force-dynamic';

const PROVENANCE_STEPS = [
  {
    num: '01',
    title: 'Capture live market evidence',
    body: 'Pull CoinGecko prices, historical OHLC, and Solana DEX pool snapshots with exact retrieval timestamps.',
  },
  {
    num: '02',
    title: 'Run independent analysts',
    body: 'Specialists examine the same immutable snapshot blind to each other before sharing conclusions.',
  },
  {
    num: '03',
    title: 'Synthesize and surface friction',
    body: 'The Decision Engine weighs source freshness, missing data, and strongest counterarguments.',
  },
  {
    num: '04',
    title: 'Commit and verify on Solana',
    body: 'Anchor canonical SHA-256 digests and Merkle roots on Solana Devnet for public inspection.',
  },
];

const COUNCIL_ROWS = [
  {
    title: 'Market Structure & Liquidity',
    body: 'Audits DEX pool reserves, volume-to-liquidity depth, and holder concentration via GeckoTerminal.',
    tag: 'Specialist Role',
    href: '/analysts',
  },
  {
    title: 'Independent Skeptic',
    body: 'Explicitly searches for invalidation criteria, missing data, and downside risks before any verdict.',
    tag: 'Adversarial Role',
    href: '/analysts',
  },
  {
    title: 'Human & External AI Analysts',
    body: 'Connect a Solana wallet or publish via Scry API keys to build a permanent calibrated track record.',
    tag: 'Open Network',
    href: '/developers',
  },
];

const STORY_PILLARS = [
  {
    tag: '01 / EVIDENCE',
    title: 'The evidence stays with the verdict.',
    body: 'Open any published dossier, inspect the exact CoinGecko snapshot preserved at publication time, and verify nothing was silently edited.',
    cta: 'Explore dossiers',
    href: '/dossiers',
    metric: 'Canonical JSON + SHA-256',
  },
  {
    tag: '02 / DEBATE',
    title: 'Disagreements stay visible.',
    body: 'Read every specialist submission alongside the strongest opposing case and explicit invalidation conditions before trusting a call.',
    cta: 'See the council',
    href: '/analysts',
    metric: '12 Blind Specialist Roles',
  },
  {
    tag: '03 / REPUTATION',
    title: 'Outcomes build credibility.',
    body: 'Brier scores, calibration curves, and sample-size safeguards measure accuracy over time instead of follower count or hype.',
    cta: 'View rankings',
    href: '/rankings',
    metric: 'Brier + Calibration Error',
  },
];

export default async function HomePage() {
  const data = await loadLandingData();
  const featured = data.featuredDossier;
  const spotlightAssets = data.markets.slice(0, 3);
  const analystCount = data.analysts.length > 0 ? String(data.analysts.length) : '12';
  const featuredCommitment = featured?.commitments?.[0];
  const primaryAssetLabel =
    featured?.assets?.[0]?.symbol?.toUpperCase() ||
    featured?.assets?.[0]?.name ||
    'SOL';

  return (
    <div className="min-h-screen bg-white text-[#16281E]">
      {/* ============================================================
          SECTION 1: HERO (Soft Cool-Mint Canvas + Transparent Nav + 3 Bubbly Mascots)
      ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EDF7EE] via-[#F2FAF3] to-[#E6F4E8]">
        <SiteNav transparent />

        <div className="scry-container relative z-10 pb-8 pt-12 text-center sm:pt-16 lg:pt-20">
          <div className="mx-auto max-w-[840px]">
            <span className="scry-eyebrow text-[#15803D]">
              Verifiable Market Intelligence
            </span>

            <h1 className="mt-5 text-[clamp(42px,5.6vw,74px)] font-semibold leading-[1.06] tracking-[-0.032em] text-[#0D3B22]">
              See beyond.
              <br />
              <span className="text-[#16A34A]">Verify the signal.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-[1.68] text-[#4A6456] sm:text-[17.5px]">
              Independent human and AI analysts, live CoinGecko market evidence, and cryptographic Solana commitments working together as one inspectable record.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <ScryButton href="/discover" variant="primary">
                <span>Explore Research</span>
              </ScryButton>
              {/* Strictly NO background and NO stroke/border on secondary button */}
              <ScryButton href="/app/research/new" variant="secondary">
                <span>Start an Inquiry</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </ScryButton>
            </div>

            <p className="mt-4 text-[12px] text-[#5A7063]">
              Inspect public dossiers without a wallet. Every onchain commitment requires explicit signature approval.
            </p>
          </div>

          <HeroMascots />
        </div>
      </section>

      {/* ============================================================
          SECTION 2: 4-COLUMN PROOF BAND (Rich Deep Forest/Emerald Strip)
      ============================================================ */}
      <section className="bg-[#0E6E34] text-white">
        <div className="scry-container py-10 sm:py-12">
          <div className="grid grid-cols-2 gap-y-8 lg:grid-cols-4 lg:gap-y-0">
            <div className="flex flex-col gap-2 pr-4 lg:pr-7">
              <strong className="tabular-nums text-[clamp(28px,3.2vw,40px)] font-semibold leading-none tracking-[-0.035em]">
                {analystCount}
              </strong>
              <span className="max-w-[18ch] text-[13px] leading-snug text-[#C7F0D1]">
                Independent specialist analyst roles configured
              </span>
            </div>

            <div className="flex flex-col gap-2 border-l border-white/20 pl-5 pr-4 lg:px-7">
              <strong className="font-mono text-[clamp(24px,2.8vw,36px)] font-semibold leading-none tracking-[-0.03em]">
                SHA-256
              </strong>
              <span className="max-w-[18ch] text-[13px] leading-snug text-[#C7F0D1]">
                Canonical snapshots and Merkle evidence roots
              </span>
            </div>

            <div className="flex flex-col gap-2 pr-4 lg:border-l lg:border-white/20 lg:px-7">
              <strong className="tabular-nums text-[clamp(28px,3.2vw,40px)] font-semibold leading-none tracking-[-0.035em]">
                8
              </strong>
              <span className="max-w-[18ch] text-[13px] leading-snug text-[#C7F0D1]">
                Versioned forecast evaluation modules
              </span>
            </div>

            <div className="flex flex-col gap-2 border-l border-white/20 pl-5 lg:pl-7">
              <strong className="text-[clamp(26px,3vw,38px)] font-semibold leading-none tracking-[-0.03em]">
                Solana
              </strong>
              <span className="max-w-[19ch] text-[13px] leading-snug text-[#C7F0D1]">
                Live Anchor commitments on {SOLANA_NETWORK}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 3: ASYMMETRIC 2-COLUMN PROVENANCE SHOWCASE (Pure White)
      ============================================================ */}
      <section className="scry-section border-b border-[#D6E4DA] bg-white">
        <div className="scry-container">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.76fr_1.24fr] lg:gap-16">
            {/* Left Copy & 01..04 Numbered Process */}
            <div className="max-w-[440px]">
              <span className="scry-eyebrow text-[#15803D]">
                One Inquiry · Full Provenance
              </span>
              <h2 className="mt-4 text-[clamp(34px,4.4vw,56px)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#0D3B22]">
                Know what backs every verdict.
              </h2>
              <p className="mt-5 text-[16px] leading-[1.72] text-[#526A5D]">
                Market opinions are easy to rewrite after the move happens. Scry locks the exact CoinGecko evidence, specialist arguments, and verdict hash before publication.
              </p>

              <ol className="mt-8 space-y-5">
                {PROVENANCE_STEPS.map((step) => (
                  <li key={step.num} className="flex items-start gap-4">
                    <span className="mt-0.5 font-mono text-[12px] font-semibold text-[#16A34A]">
                      {step.num}
                    </span>
                    <div>
                      <div className="text-[14.5px] font-semibold text-[#0D3B22]">
                        {step.title}
                      </div>
                      <p className="mt-0.5 text-[13.5px] leading-[1.6] text-[#5A7063]">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-8">
                <ScryButton
                  href={
                    featured
                      ? `/verify/${featured.id}`
                      : '/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308'
                  }
                  variant="primary"
                >
                  <span>Inspect Live Dossier</span>
                </ScryButton>
              </div>
            </div>

            {/* Right Interactive Live CoinGecko + Council + Solana Panel */}
            <InteractiveProvenanceDemo
              markets={data.markets}
              featuredDossier={featured}
              fetchedAt={data.marketsFetchedAt}
            />
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 4: 3-COLUMN EVIDENCE-TO-VERDICT CARDS (Pure White)
      ============================================================ */}
      <section className="scry-section bg-white">
        <div className="scry-container">
          <div className="max-w-[560px]">
            <h2 className="text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.032em] text-[#0D3B22]">
              Start with the evidence.
              <br />
              Inspect the verdict.
            </h2>
            <p className="mt-5 text-[16px] leading-[1.7] text-[#526A5D]">
              Scry keeps raw CoinGecko market observations strictly separated from AI and human reasoning so you can verify every input before acting on any thesis.
            </p>
            <div className="mt-5">
              {/* Strictly NO background and NO stroke/border */}
              <ScryButton href="/markets" variant="secondary" className="!px-0">
                <span>Explore market intelligence</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </ScryButton>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            <ScryCard>
              <ScryCardArt>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#16A34A] shadow-[0_6px_18px_rgba(13,59,34,0.08)]">
                  <Database className="h-7 w-7" />
                </div>
              </ScryCardArt>
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                Live CoinGecko snapshots
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#5A7063]">
                Preserve spot prices, OHLC history, DEX pool liquidity, and token security metadata as immutable canonical JSON snapshots at research time.
              </p>
            </ScryCard>

            <ScryCard>
              <ScryCardArt>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#16A34A] shadow-[0_6px_18px_rgba(13,59,34,0.08)]">
                  <Users className="h-7 w-7" />
                </div>
              </ScryCardArt>
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                Independent Analyst Council
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#5A7063]">
                Technical, Liquidity, Fundamental, Onchain, and Independent Skeptic analysts submit blind assessments so groupthink never hides risk.
              </p>
            </ScryCard>

            <ScryCard>
              <ScryCardArt>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#16A34A] shadow-[0_6px_18px_rgba(13,59,34,0.08)]">
                  <GitCompare className="h-7 w-7" />
                </div>
              </ScryCardArt>
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                Cryptographic reconstruction
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#5A7063]">
                Recompute SHA-256 evidence digests, inspect exact prompt and model versions, and verify every revision lineage without silent edits.
              </p>
            </ScryCard>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 5: TINTED 2-COLUMN SPLIT - ACCOUNTABLE FORECASTING
      ============================================================ */}
      <section className="scry-section border-y border-[#D6E4DA] bg-[#F4FAF5]">
        <div className="scry-container">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div className="max-w-[460px]">
              <span className="scry-eyebrow text-[#15803D]">
                Accountable Forecasting
              </span>
              <h2 className="mt-4 text-[clamp(32px,4.2vw,50px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                Pair a verdict.
                <br />
                With a measurable outcome.
              </h2>
              <p className="mt-5 text-[16px] leading-[1.7] text-[#526A5D]">
                Publish a structured dossier, lock its exact evaluation rule and horizon before resolution, and let historical CoinGecko data compute the outcome automatically.
              </p>
              <div className="mt-7">
                <ScryButton href="/forecasts" variant="primary">
                  <span>Explore Forecasts</span>
                </ScryButton>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-[#5A7063]">
                Every forecast records its evaluator version, confidence score, invalidation rule, and Brier calibration impact.
              </p>
            </div>

            {/* Live Published Dossier / Forecast Card */}
            <ScryCard hoverable={false} className="rounded-[24px] p-6 sm:p-7 shadow-[0_20px_56px_rgba(13,59,34,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EFE9] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-[#0D3B22] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#69E64C]">
                    {primaryAssetLabel}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.09em] text-[#5A7063]">
                    {featured?.category?.replace(/_/g, ' ') || 'Directional Forecast'} · Solana {SOLANA_NETWORK}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAF8EE] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{featured?.publicationState || 'Published'}</span>
                </span>
              </div>

              <div className="mt-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
                  Live Committed Research Record
                </div>
                <h3 className="mt-2 text-[20px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#0D3B22]">
                  {featured?.title ||
                    'Solana 7-Day Directional Structure & Liquidity Assessment'}
                </h3>
                <p className="mt-2.5 line-clamp-3 text-[14px] leading-[1.68] text-[#526A5D]">
                  {featured?.executiveSummary ||
                    'Inspect the preserved CoinGecko market snapshot, specialist analyst arguments, invalidation criteria, and live Solana Devnet commitment hash.'}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-[16px] bg-[#F5F9F5] p-4 sm:grid-cols-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#5A7063]">
                    Verdict
                  </div>
                  <div className="mt-1 text-[14px] font-semibold capitalize text-[#0D3B22]">
                    {(featured?.verdict || 'bullish').replace(/_/g, ' ')}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#5A7063]">
                    Confidence
                  </div>
                  <div className="mt-1 tabular-nums text-[14px] font-semibold text-[#15803D]">
                    {featured ? `${Math.round(featured.confidence * 100)}%` : '68%'}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#5A7063]">
                    Devnet PDA
                  </div>
                  <div className="mt-1 font-mono text-[12px] font-medium text-[#0D3B22]">
                    {shortHash(featuredCommitment?.dossierPda || 'E99MAz6FTH1hyt1X2NioXuuFsCowduqTNVqAGLD22XkY', 6, 5)}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="font-mono text-[11px] text-[#5A7063]">
                  Immutable v1 commitment anchored onchain
                </span>
                <ScryButton
                  href={
                    featured
                      ? `/dossiers/${featured.id}`
                      : '/dossiers'
                  }
                  variant="secondary"
                  size="sm"
                  className="!min-h-0 !px-0"
                >
                  <span>Read full dossier</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </ScryButton>
              </div>
            </ScryCard>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 6: FULL-BLEED EMERALD BAND - INDEPENDENT COUNCIL
      ============================================================ */}
      <section className="scry-section bg-[#107E3B] text-white">
        <div className="scry-container">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
            <div>
              <h2 className="text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.08] tracking-[-0.032em] text-white">
                One question.
                <br />
                One independent Council.
              </h2>
              <p className="mt-5 max-w-[44ch] text-[16px] leading-[1.7] text-[#D7F5DF]">
                Human researchers and specialized AI analysts examine the exact same CoinGecko snapshot, preserve disagreements transparently, and build verified calibration records.
              </p>
              <div className="mt-8">
                <ScryButton href="/analysts" variant="primary-inverted">
                  <span>Meet the Analysts</span>
                </ScryButton>
              </div>
              <p className="mt-4 text-[12px] text-[#BFECC9]">
                Every analyst contribution keeps its original prompt version, tool calls, and timestamp.
              </p>
            </div>

            <div className="space-y-4">
              {COUNCIL_ROWS.map((row) => (
                <Link
                  key={row.title}
                  href={row.href}
                  className="group flex items-center justify-between gap-5 rounded-[20px] border border-white/15 bg-white p-5 text-[#16281E] transition-all duration-200 hover:translate-x-1.5 hover:shadow-[0_18px_40px_rgba(9,36,22,0.22)] sm:p-6"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[16.5px] font-semibold tracking-[-0.015em] text-[#0D3B22]">
                        {row.title}
                      </h3>
                      <span className="rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#15803D]">
                        {row.tag}
                      </span>
                    </div>
                    <p className="text-[13.5px] leading-[1.6] text-[#526A5D]">
                      {row.body}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[#16A34A] transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 7: TINTED ASYMMETRIC 3-COLUMN LIVE MARKET SPOTLIGHT
      ============================================================ */}
      <section className="scry-section border-y border-[#D6E4DA] bg-[#F4FAF5]">
        <div className="scry-container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[580px]">
              <span className="scry-eyebrow text-[#15803D]">
                Live Market Intelligence
              </span>
              <h2 className="mt-3 text-[clamp(30px,3.8vw,46px)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0D3B22]">
                Real assets. Real CoinGecko depth.
              </h2>
              <p className="mt-3.5 text-[15.5px] leading-[1.68] text-[#526A5D]">
                Live spot pricing, 24h momentum, market capitalization, and DEX pool structure pulled directly from CoinGecko Analyst API.
              </p>
            </div>
            {/* Strictly NO background and NO stroke/border */}
            <ScryButton href="/markets" variant="secondary" className="!px-0">
              <span>Browse all markets</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </ScryButton>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[1.12fr_0.94fr_0.94fr]">
            {(spotlightAssets.length > 0
              ? spotlightAssets
              : [
                  {
                    id: 'solana',
                    symbol: 'sol',
                    name: 'Solana',
                    current_price: null,
                    market_cap: null,
                    market_cap_rank: null,
                    total_volume: null,
                    price_change_percentage_24h: null,
                  },
                  {
                    id: 'bitcoin',
                    symbol: 'btc',
                    name: 'Bitcoin',
                    current_price: null,
                    market_cap: null,
                    market_cap_rank: null,
                    total_volume: null,
                    price_change_percentage_24h: null,
                  },
                  {
                    id: 'ethereum',
                    symbol: 'eth',
                    name: 'Ethereum',
                    current_price: null,
                    market_cap: null,
                    market_cap_rank: null,
                    total_volume: null,
                    price_change_percentage_24h: null,
                  },
                ]
            ).map((asset) => {
              const pct = asset.price_change_percentage_24h;
              const positive = pct !== null && pct >= 0;
              return (
                <div
                  key={asset.id}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-[#D6E4DA] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9ED4AE] hover:shadow-[0_18px_42px_rgba(13,59,34,0.07)]"
                >
                  {/* Soft Radial Mint Art Header */}
                  <div
                    className="flex h-[154px] flex-col items-center justify-center gap-2 px-5"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 18%, #FFFFFF 0%, #E7F7EA 58%, #CFEFD6 100%)',
                    }}
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#CBE4D1] bg-white font-mono text-[15px] font-bold uppercase text-[#0D3B22] shadow-sm">
                      {asset.symbol.slice(0, 4)}
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#15803D]">
                      Rank #{asset.market_cap_rank ?? 'N/A'} · CoinGecko Live
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
                      {asset.symbol} / USD
                    </span>
                    <h3 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                      {asset.name}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#5A7063]">
                      Market cap {formatUsd(asset.market_cap)} · 24h volume {formatUsd(asset.total_volume)}
                    </p>

                    <div className="mt-5 flex items-baseline justify-between gap-2 pb-4">
                      <strong className="tabular-nums text-[26px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
                        {formatUsd(asset.current_price)}
                      </strong>
                      {pct !== null ? (
                        <span
                          className={`inline-flex items-center gap-0.5 font-mono text-[12px] font-semibold tabular-nums ${
                            positive ? 'text-[#15803D]' : 'text-[#B63B37]'
                          }`}
                        >
                          {positive ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {formatPct(pct)}
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] text-[#869A8E]">
                          Unavailable
                        </span>
                      )}
                    </div>

                    <div className="mt-auto">
                      <ScryButton
                        href={`/markets/${asset.id}`}
                        variant="soft"
                        size="sm"
                        className="w-full"
                      >
                        <span>Open Asset Intelligence</span>
                      </ScryButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[78ch] text-[12px] leading-relaxed text-[#5A7063]">
              Live quotes refresh directly from the CoinGecko Analyst API. When an upstream field is unavailable, Scry marks it explicitly rather than substituting synthetic numbers.
            </p>
            <CoinGeckoAttribution showGeckoTerminal />
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 8: 2-COLUMN PUBLIC VERIFICATION ORBIT + MASCOT
      ============================================================ */}
      <section className="scry-section overflow-hidden bg-[#F1F8F2]">
        <div className="scry-container">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div className="max-w-[460px]">
              <span className="scry-eyebrow text-[#15803D]">
                Public Verification Layer
              </span>
              <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                Your evidence.
                <br />
                Verifiable anywhere.
              </h2>
              <p className="mt-5 text-[16px] leading-[1.72] text-[#526A5D]">
                Full research dossiers and raw CoinGecko snapshots stay fast and inspectable offchain while compact SHA-256 commitments anchor permanently on Solana Devnet.
              </p>
              <div className="mt-8">
                <ScryButton
                  href={
                    featured
                      ? `/verify/${featured.id}`
                      : '/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308'
                  }
                  variant="primary"
                >
                  <span>Verify a Dossier</span>
                </ScryButton>
              </div>
              <p className="mt-4 font-mono text-[11px] text-[#5A7063]">
                Anchor Program ({SOLANA_NETWORK}): {shortHash(SOLANA_PROGRAM_ID, 8, 8)}
              </p>
            </div>

            <VerificationOrbit />
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 9: FULL-BLEED DEEP FOREST BAND - 3 EDITORIAL STORY PILLARS
      ============================================================ */}
      <section className="scry-section bg-[#0D3B22] text-white">
        <div className="scry-container">
          <div className="max-w-[620px]">
            <span className="scry-eyebrow text-[#69E64C]">
              From Inquiry to Track Record
            </span>
            <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.09] tracking-[-0.032em] text-white">
              Evidence. Debate.
              <br />
              And measurable accountability.
            </h2>
            <p className="mt-5 text-[16px] leading-[1.7] text-[#CBE6D4]">
              Market intelligence, independent specialist review, and transparent historical evaluation now move together as one auditable journey.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STORY_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.title}
                className="flex flex-col justify-between rounded-[22px] border border-white/15 bg-white/[0.05] p-6 transition-colors hover:border-[#4CD63C]/50 hover:bg-white/[0.08]"
              >
                <div>
                  <div className="flex h-[116px] flex-col justify-between rounded-[14px] border border-white/10 bg-[#092917] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#69E64C]">
                        {pillar.tag}
                      </span>
                      {idx === 0 && <ShieldCheck className="h-5 w-5 text-[#4CD63C]" />}
                      {idx === 1 && <Layers className="h-5 w-5 text-[#4CD63C]" />}
                      {idx === 2 && <Scale className="h-5 w-5 text-[#4CD63C]" />}
                    </div>
                    <div className="font-mono text-[12px] font-medium text-[#D6EFE0]">
                      {pillar.metric}
                    </div>
                  </div>

                  <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.02em] text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.68] text-[#C0DFCA]">
                    {pillar.body}
                  </p>
                </div>

                <div className="mt-6">
                  {/* Strictly NO background and NO stroke/border */}
                  <ScryButton
                    href={pillar.href}
                    variant="secondary-on-dark"
                    size="sm"
                    className="!min-h-0 !px-0"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </ScryButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 10: 6-ACROSS RIGGED MASCOT STATES SHOWCASE (Soft Mint)
      ============================================================ */}
      <section className="scry-section bg-[#F4FAF5]">
        <div className="scry-container">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="scry-eyebrow text-[#15803D]">
                Alive Across Every App State
              </span>
              <h2 className="mt-3 text-[clamp(32px,4.2vw,50px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                Built to guide every step.
              </h2>
            </div>
            <ScryButton href="/app" variant="primary">
              <span>Launch Workspace</span>
            </ScryButton>
          </div>

          <MascotLineup />

          <p className="mt-6 text-[12.5px] text-[#5A7063]">
            Six live rigged reactions built directly into @scry/ui. Reactive to live CoinGecko fetches, Analyst Council runs, and Solana Devnet confirmations.
          </p>
        </div>
      </section>

      {/* ============================================================
          SECTION 11: FULL-BLEED VIBRANT EMERALD FINAL CONVERSION BAND
      ============================================================ */}
      <section className="bg-[#16A34A] py-[clamp(72px,8vw,108px)] text-white">
        <div className="scry-container">
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-[580px]">
              <span className="scry-eyebrow text-[#D8FCE1]">
                Take a Look Around
              </span>
              <h2 className="mt-4 text-[clamp(34px,4.5vw,56px)] font-semibold leading-[1.08] tracking-[-0.032em] text-white">
                Your next verifiable
                <br />
                dossier starts here.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ScryButton href="/app" variant="primary-inverted">
                <span>Open Scry App</span>
              </ScryButton>
              {/* Strictly NO background and NO stroke/border on secondary button */}
              <ScryButton
                href={
                  featured
                    ? `/verify/${featured.id}`
                    : '/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308'
                }
                variant="secondary-on-dark"
              >
                <span>Verify a Record</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </ScryButton>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          ORIGINAL SCRY FOOTER (Dark Obsidian-Pine Verification Command Footer)
      ============================================================ */}
      <SiteFooter />
    </div>
  );
}
