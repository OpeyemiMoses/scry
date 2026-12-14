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
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import {
  RevealOnScroll,
  RiseInText,
  WriteInText,
} from '@/components/MotionPrimitives';
import { HeroSignalVisual } from '@/components/landing/HeroSignalVisual';
import { InteractiveProvenanceDemo } from '@/components/landing/InteractiveProvenanceDemo';
import { VerificationOrbit } from '@/components/landing/VerificationOrbit';
import { MascotLineup } from '@/components/landing/MascotLineup';
import { formatPct, formatUsd, loadLandingData } from '@/lib/api';

export const dynamic = 'force-dynamic';

const PROVENANCE_STEPS = [
  {
    num: '01',
    title: 'Capture live market evidence',
    body: 'Preserve real prices, trading history, and onchain liquidity snapshots at the exact moment research begins.',
  },
  {
    num: '02',
    title: 'Run independent specialists',
    body: 'Analysts examine the same snapshot without seeing each other first so opposing views stay intact.',
  },
  {
    num: '03',
    title: 'Synthesize and surface friction',
    body: 'The decision review weighs evidence freshness, missing data, and the strongest counterarguments.',
  },
  {
    num: '04',
    title: 'Seal the public record',
    body: 'Lock a permanent public timestamp on Solana so published research can never be quietly rewritten.',
  },
];

const COUNCIL_ROWS = [
  {
    title: 'Market Structure & Liquidity',
    body: 'Audits trading depth, liquidity health, and token holder distribution before forming a view.',
    tag: 'Specialist Role',
    href: '/analysts',
  },
  {
    title: 'Independent Skeptic',
    body: 'Explicitly searches for invalidation conditions, missing evidence, and downside risks.',
    tag: 'Adversarial Role',
    href: '/analysts',
  },
  {
    title: 'Human & AI Analysts',
    body: 'Contribute independent market research and build a calibrated public track record over time.',
    tag: 'Open Network',
    href: '/researchers',
  },
];

const STORY_PILLARS = [
  {
    tag: '01 / EVIDENCE',
    title: 'The evidence stays with the verdict.',
    body: 'Open any published dossier, inspect the exact market snapshot preserved at publication time, and verify nothing changed.',
    cta: 'Explore dossiers',
    href: '/dossiers',
    metric: 'Preserved Market Snapshots',
  },
  {
    tag: '02 / DEBATE',
    title: 'Disagreements stay visible.',
    body: 'Read every independent specialist submission alongside the strongest opposing view and clear invalidation conditions.',
    cta: 'See the council',
    href: '/analysts',
    metric: '12 Blind Specialist Roles',
  },
  {
    tag: '03 / REPUTATION',
    title: 'Outcomes build credibility.',
    body: 'Calibration accuracy, probability scoring, and visible sample sizes measure performance instead of follower count.',
    cta: 'View rankings',
    href: '/rankings',
    metric: 'Calibrated Track Records',
  },
];

export default async function HomePage() {
  const data = await loadLandingData();
  const featured = data.featuredDossier;
  const spotlightAssets = data.markets.slice(0, 3);
  const analystCount = data.analysts.length > 0 ? String(data.analysts.length) : '12';
  const primaryAssetId = featured?.assets?.[0]?.coingeckoId || 'solana';
  const primaryAssetSymbol = featured?.assets?.[0]?.symbol?.toUpperCase() || 'SOL';
  const primaryAssetName = featured?.assets?.[0]?.name || 'Solana';

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <SiteNav landingAnchors />

      {/* ============================================================
          SECTION 1: HERO (Pure White Canvas with Gentle Blended Bottom Glow)
      ============================================================ */}
      <section className="relative overflow-hidden bg-white pt-[110px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#16A34A]/[0.07] via-[#4CD63C]/[0.03] to-transparent"
        />

        <div data-nav-fade className="scry-container relative z-10 pb-14 pt-10 text-center sm:pt-14 lg:pt-16">
          <div className="mx-auto max-w-[820px]">
            <span className="scry-eyebrow text-[#15803D]">
              <WriteInText text="Verifiable Market Intelligence" immediate speedMs={24} />
            </span>

            <h1 className="mt-5 text-[clamp(44px,5.8vw,76px)] font-semibold leading-[1.06] tracking-[-0.034em] text-[#0D3B22]">
              <RiseInText
                immediate
                baseDelay={80}
                stagger={130}
                lines={['See beyond.', 'Verify the signal.']}
                lineClassNames={['text-[#0D3B22]', 'text-[#16A34A]']}
              />
            </h1>

            <p className="mx-auto mt-5 max-w-[540px] text-[16px] leading-[1.7] text-[#52685B] sm:text-[17.5px]">
              Independent analysts, live market evidence, and permanent public verification records working together as one inspectable research network.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
              <ScryButton href="/discover" variant="primary">
                <span>Explore Research</span>
              </ScryButton>
              {/* Secondary button: strictly ZERO background, ZERO stroke, left-to-right hover underline */}
              <ScryButton href="/app/research/new" variant="secondary">
                <span>Start an Inquiry</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ScryButton>
            </div>

            <p className="mt-5 text-[12px] text-[#6B7F73]">
              Inspect public dossiers without a wallet. Every published record requires explicit approval.
            </p>
          </div>

          <HeroSignalVisual markets={data.markets} featured={featured} />
        </div>
      </section>

      {/* ============================================================
          SECTION 2: 4-COLUMN PROOF BAND (Smooth Blended Emerald-Forest Band)
      ============================================================ */}
      <section
        data-band-theme="dark"
        className="bg-gradient-to-r from-[#0E6D33] via-[#127E3C] to-[#0D622E] text-white"
      >
        <div data-nav-fade className="scry-container py-11 sm:py-13">
          <RevealOnScroll>
            <div className="grid grid-cols-2 gap-y-8 lg:grid-cols-4 lg:gap-y-0">
              <div className="flex flex-col gap-2 pr-4 lg:pr-7">
                <strong className="tabular-nums text-[clamp(28px,3.2vw,40px)] font-semibold leading-none tracking-[-0.035em]">
                  {analystCount}
                </strong>
                <span className="max-w-[18ch] text-[13px] leading-snug text-[#D4F5DC]">
                  Independent specialist analyst perspectives
                </span>
              </div>

              <div className="flex flex-col gap-2 border-l border-white/20 pl-5 pr-4 lg:px-7">
                <strong className="text-[clamp(26px,3vw,38px)] font-semibold leading-none tracking-[-0.03em]">
                  100%
                </strong>
                <span className="max-w-[18ch] text-[13px] leading-snug text-[#D4F5DC]">
                  Tamper-proof preserved market snapshots
                </span>
              </div>

              <div className="flex flex-col gap-2 pr-4 lg:border-l lg:border-white/20 lg:px-7">
                <strong className="tabular-nums text-[clamp(28px,3.2vw,40px)] font-semibold leading-none tracking-[-0.035em]">
                  8
                </strong>
                <span className="max-w-[18ch] text-[13px] leading-snug text-[#D4F5DC]">
                  Structured research and outcome methods
                </span>
              </div>

              <div className="flex flex-col gap-2 border-l border-white/20 pl-5 lg:pl-7">
                <strong className="text-[clamp(26px,3vw,38px)] font-semibold leading-none tracking-[-0.03em]">
                  Solana
                </strong>
                <span className="max-w-[19ch] text-[13px] leading-snug text-[#D4F5DC]">
                  Permanent public timestamps and verification
                </span>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 3: ASYMMETRIC 2-COLUMN PROVENANCE SHOWCASE (Pure White)
      ============================================================ */}
      <section id="how-it-works" className="scry-section scroll-mt-[84px] border-b border-[#ECEFEF] bg-white">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.76fr_1.24fr] lg:gap-16">
              <div className="max-w-[440px]">
                <span className="scry-eyebrow text-[#15803D]">
                  <WriteInText text="One Inquiry · Full Transparency" speedMs={22} />
                </span>
                <h2 className="mt-4 text-[clamp(34px,4.4vw,56px)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#0D3B22]">
                  <RiseInText lines={['Know what backs', 'every verdict.']} />
                </h2>
                <p className="mt-5 text-[16px] leading-[1.72] text-[#556B5E]">
                  Market opinions are easy to edit after prices move. Scry preserves live evidence, specialist arguments, and the final verdict before publication.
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
                        <p className="mt-0.5 text-[13.5px] leading-[1.6] text-[#64786C]">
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
                        : '/dossiers'
                    }
                    variant="primary"
                  >
                    <span>Inspect Live Dossier</span>
                  </ScryButton>
                </div>
              </div>

              <InteractiveProvenanceDemo
                markets={data.markets}
                featuredDossier={featured}
                fetchedAt={data.marketsFetchedAt}
              />
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 4: 3-COLUMN EVIDENCE-TO-VERDICT CARDS (Pure White)
      ============================================================ */}
      <section className="scry-section bg-white">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="max-w-[560px]">
              <h2 className="text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.032em] text-[#0D3B22]">
                <RiseInText lines={['Start with the evidence.', 'Inspect the verdict.']} />
              </h2>
              <p className="mt-5 text-[16px] leading-[1.7] text-[#556B5E]">
                Scry keeps raw market observations cleanly separated from analyst reasoning so you can audit every fact before trusting a conclusion.
              </p>
              <div className="mt-6">
                <ScryButton href="/markets" variant="secondary">
                  <span>Explore market intelligence</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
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
                  Live market snapshots
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[#556B5E]">
                  Preserve spot prices, trading history, onchain pool depth, and token metrics at the exact moment a dossier is created.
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
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[#556B5E]">
                  Technical, Liquidity, Fundamental, Onchain, and Independent Skeptic analysts submit blind views so groupthink never hides risk.
                </p>
              </ScryCard>

              <ScryCard>
                <ScryCardArt>
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#16A34A] shadow-[0_6px_18px_rgba(13,59,34,0.08)]">
                    <GitCompare className="h-7 w-7" />
                  </div>
                </ScryCardArt>
                <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                  Full decision reconstruction
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[#556B5E]">
                  Re-examine original evidence snapshots, inspect every revision openly, and verify that published history stays intact.
                </p>
              </ScryCard>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 5: NEUTRAL ALABASTER 2-COLUMN SPLIT - FORECASTING
      ============================================================ */}
      <section id="forecasting" className="scry-section scroll-mt-[84px] border-y border-[#ECEFEF] bg-[#F8F9F8]">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
              <div className="max-w-[460px]">
                <span className="scry-eyebrow text-[#15803D]">
                  <WriteInText text="Accountable Forecasting" speedMs={24} />
                </span>
                <h2 className="mt-4 text-[clamp(32px,4.2vw,50px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                  <RiseInText lines={['Pair a verdict.', 'With a measurable outcome.']} />
                </h2>
                <p className="mt-5 text-[16px] leading-[1.7] text-[#556B5E]">
                  Publish a clear thesis, lock its exact time horizon and success criteria before resolution, and let real market data measure the outcome automatically.
                </p>
                <div className="mt-7">
                  <ScryButton href="/forecasts" variant="primary">
                    <span>Explore Forecasts</span>
                  </ScryButton>
                </div>
                <p className="mt-4 text-[12px] leading-relaxed text-[#64786C]">
                  Every forecast tracks stated confidence against actual market resolution for transparent calibration.
                </p>
              </div>

              <ScryCard hoverable={false} className="rounded-[24px] p-6 sm:p-7 shadow-[0_22px_56px_rgba(13,59,34,0.06)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F2F1] pb-4">
                  <div className="flex items-center gap-2.5">
                    <AssetAvatar
                      id={primaryAssetId}
                      symbol={primaryAssetSymbol}
                      name={primaryAssetName}
                      size={30}
                    />
                    <span className="text-[12px] font-semibold capitalize text-[#556B5E]">
                      {primaryAssetName} · {featured?.category?.replace(/_/g, ' ') || 'Directional Forecast'}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF8EE] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#15803D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{featured?.publicationState || 'Published'}</span>
                  </span>
                </div>

                <div className="mt-5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64786C]">
                    Live Published Research Record
                  </div>
                  <h3 className="mt-2 text-[20px] font-semibold leading-[1.3] tracking-[-0.02em] text-[#0D3B22]">
                    {featured?.title ||
                      'Solana 7-Day Directional Structure & Liquidity Assessment'}
                  </h3>
                  <p className="mt-2.5 line-clamp-3 text-[14px] leading-[1.68] text-[#556B5E]">
                    {featured?.executiveSummary ||
                      'Inspect the preserved market snapshot, specialist analyst arguments, invalidation criteria, and public Solana verification record.'}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 rounded-[16px] bg-[#F8F9F8] p-4">
                  <div>
                    <div className="text-[11px] text-[#64786C]">Verdict</div>
                    <div className="mt-1 text-[14px] font-semibold capitalize text-[#0D3B22]">
                      {(featured?.verdict || 'bullish').replace(/_/g, ' ')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64786C]">Confidence</div>
                    <div className="mt-1 tabular-nums text-[14px] font-semibold text-[#15803D]">
                      {featured ? `${Math.round(featured.confidence * 100)}%` : '68%'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64786C]">Status</div>
                    <div className="mt-1 text-[14px] font-semibold text-[#0D3B22]">
                      Verified
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <CoinGeckoAttribution />
                    {featured && (
                      <DossierEngagementStats
                        reactionCount={featured.reactionCount}
                        bookmarkCount={featured.bookmarkCount}
                      />
                    )}
                  </div>
                  <ScryButton
                    href={featured ? `/dossiers/${featured.id}` : '/dossiers'}
                    variant="secondary"
                    size="sm"
                  >
                    <span>Read full dossier</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </ScryButton>
                </div>
              </ScryCard>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 6: BLENDED EMERALD BAND - INDEPENDENT COUNCIL
      ============================================================ */}
      <section
        id="council"
        data-band-theme="dark"
        className="scry-section scroll-mt-[84px] bg-gradient-to-br from-[#0F7B39] via-[#138A41] to-[#0D6730] text-white"
      >
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
              <div>
                <h2 className="text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.08] tracking-[-0.032em] text-white">
                  <RiseInText lines={['One question.', 'One independent Council.']} />
                </h2>
                <p className="mt-5 max-w-[44ch] text-[16px] leading-[1.7] text-[#DCF7E3]">
                  Human researchers and specialized AI analysts examine the exact same market snapshot, preserve disagreements transparently, and build verified accuracy records.
                </p>
                <div className="mt-8">
                  <ScryButton href="/analysts" variant="primary-inverted">
                    <span>Meet the Analysts</span>
                  </ScryButton>
                </div>
                <p className="mt-4 text-[12px] text-[#C8F2D1]">
                  Every analyst contribution retains its original reasoning and publication timestamp.
                </p>
              </div>

              <div className="space-y-4">
                {COUNCIL_ROWS.map((row) => (
                  <Link
                    key={row.title}
                    href={row.href}
                    className="group flex items-center justify-between gap-5 rounded-[20px] border border-white/15 bg-white p-5 text-[#122119] transition-all duration-300 ease-out hover:translate-x-2 hover:shadow-[0_20px_44px_rgba(9,36,22,0.22)] sm:p-6"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-[16.5px] font-semibold tracking-[-0.015em] text-[#0D3B22]">
                          {row.title}
                        </h3>
                        <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                          {row.tag}
                        </span>
                      </div>
                      <p className="text-[13.5px] leading-[1.6] text-[#556B5E]">
                        {row.body}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#16A34A] transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 7: ASYMMETRIC 3-COLUMN LIVE MARKET SPOTLIGHT (Pure White)
      ============================================================ */}
      <section id="live-markets" className="scry-section scroll-mt-[84px] bg-white">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-[580px]">
                <span className="scry-eyebrow text-[#15803D]">
                  <WriteInText text="Live Market Intelligence" speedMs={24} />
                </span>
                <h2 className="mt-3 text-[clamp(30px,3.8vw,46px)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0D3B22]">
                  <RiseInText lines={['Real assets. Real market depth.']} />
                </h2>
                <p className="mt-3.5 text-[15.5px] leading-[1.68] text-[#556B5E]">
                  Live spot pricing, 24h momentum, market capitalization, and onchain pool liquidity refreshed continuously.
                </p>
              </div>
              <ScryButton href="/markets" variant="secondary">
                <span>Browse all markets</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ScryButton>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[1.12fr_0.94fr_0.94fr]">
              {(spotlightAssets.length > 0
                ? spotlightAssets
                : [
                    { id: 'solana', symbol: 'sol', name: 'Solana', current_price: null, market_cap: null, market_cap_rank: null, total_volume: null, price_change_percentage_24h: null },
                    { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', current_price: null, market_cap: null, market_cap_rank: null, total_volume: null, price_change_percentage_24h: null },
                    { id: 'ethereum', symbol: 'eth', name: 'Ethereum', current_price: null, market_cap: null, market_cap_rank: null, total_volume: null, price_change_percentage_24h: null },
                  ]
              ).map((asset) => {
                const pct = asset.price_change_percentage_24h;
                const positive = pct !== null && pct >= 0;
                return (
                  <div
                    key={asset.id}
                    className="flex flex-col overflow-hidden rounded-[22px] border border-[#E6EAE7] bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#B9DFC4] hover:shadow-[0_20px_48px_rgba(13,59,34,0.07)]"
                  >
                    {/* Soft Blended Radial Header with Real Token Logo */}
                    <div
                      className="scry-spotlight-art-surface flex h-[156px] flex-col items-center justify-center gap-3 px-5"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 25%, #FFFFFF 0%, #F7FAF8 64%, #EBF5EE 100%)',
                      }}
                    >
                      <AssetAvatar
                        src={asset.image}
                        id={asset.id}
                        symbol={asset.symbol}
                        name={asset.name}
                        size={56}
                        className="shadow-[0_10px_24px_rgba(13,59,34,0.10)]"
                      />
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[#15803D]">
                        Rank #{asset.market_cap_rank ?? 'N/A'} · Live Quote
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#64786C]">
                        {asset.symbol} / USD
                      </span>
                      <h3 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-[#0D3B22]">
                        {asset.name}
                      </h3>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[#64786C]">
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
                          <span className="text-[11px] text-[#869A8E]">Unavailable</span>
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

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-[74ch] text-[12.5px] leading-relaxed text-[#64786C]">
                Live quotes update directly from verified market feeds. Missing observations are always labeled clearly rather than estimated.
              </p>
              <CoinGeckoAttribution showGeckoTerminal />
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 8: 2-COLUMN PUBLIC VERIFICATION ORBIT (SWAPPED: Orbit Left, Copy Right)
      ============================================================ */}
      <section id="verification" className="scry-section scroll-mt-[84px] overflow-hidden border-y border-[#ECEFEF] bg-[#F8F9F8]">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
              <div className="order-2 lg:order-1">
                <VerificationOrbit />
              </div>

              <div className="order-1 max-w-[460px] lg:order-2 lg:justify-self-end">
                <span className="scry-eyebrow text-[#15803D]">
                  <WriteInText text="Public Verification Layer" speedMs={24} />
                </span>
                <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                  <RiseInText lines={['Your evidence.', 'Verifiable anywhere.']} />
                </h2>
                <p className="mt-5 text-[16px] leading-[1.72] text-[#556B5E]">
                  Full research dossiers and market snapshots remain fast and readable while compact tamper-proof proofs anchor permanently on Solana.
                </p>
                <div className="mt-8">
                  <ScryButton
                    href={
                      featured
                        ? `/verify/${featured.id}`
                        : '/dossiers'
                    }
                    variant="primary"
                  >
                    <span>Verify a Dossier</span>
                  </ScryButton>
                </div>
                <p className="mt-4 text-[12px] text-[#64786C]">
                  Every published dossier can be checked independently by anyone at any time.
                </p>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 9: BLENDED DEEP FOREST STORY BAND
      ============================================================ */}
      <section
        data-band-theme="dark"
        className="scry-section bg-gradient-to-b from-[#0D3B22] to-[#0A2F1B] text-white"
      >
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="max-w-[620px]">
              <span className="scry-eyebrow text-[#69E64C]">
                <WriteInText text="From Inquiry to Track Record" speedMs={24} cursorClassName="bg-[#69E64C]" />
              </span>
              <h2 className="mt-4 text-[clamp(34px,4.4vw,54px)] font-semibold leading-[1.09] tracking-[-0.032em] text-white">
                <RiseInText lines={['Evidence. Debate.', 'And measurable accountability.']} />
              </h2>
              <p className="mt-5 text-[16px] leading-[1.7] text-[#CBE6D4]">
                Market intelligence, independent specialist review, and transparent historical evaluation now move together as one auditable journey.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STORY_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-[22px] border border-white/15 bg-white/[0.05] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#4CD63C]/50 hover:bg-white/[0.08]"
                >
                  <div>
                    <div className="flex h-[116px] flex-col justify-between rounded-[14px] border border-white/10 bg-[#082415] p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#69E64C]">
                          {pillar.tag}
                        </span>
                        {idx === 0 && <ShieldCheck className="h-5 w-5 text-[#4CD63C]" />}
                        {idx === 1 && <Layers className="h-5 w-5 text-[#4CD63C]" />}
                        {idx === 2 && <Scale className="h-5 w-5 text-[#4CD63C]" />}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#D6EFE0]">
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
                    <ScryButton href={pillar.href} variant="secondary-on-dark" size="sm">
                      <span>{pillar.cta}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </ScryButton>
                  </div>
                </div>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 10: 6-ACROSS RIGGED MASCOT STATES SHOWCASE (Pure White)
      ============================================================ */}
      <section className="scry-section bg-white">
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <span className="scry-eyebrow text-[#15803D]">
                  <WriteInText text="Alive Across Every App State" speedMs={24} />
                </span>
                <h2 className="mt-3 text-[clamp(32px,4.2vw,50px)] font-semibold leading-[1.09] tracking-[-0.032em] text-[#0D3B22]">
                  <RiseInText lines={['Built to guide every step.']} />
                </h2>
              </div>
              <ScryButton href="/app" variant="primary">
                <span>Launch Workspace</span>
              </ScryButton>
            </div>

            <MascotLineup />

            <p className="mt-6 text-[12.5px] text-[#64786C]">
              Six expressive companion states responding naturally as you research markets, run councils, and verify records.
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          SECTION 11: BLENDED VIBRANT EMERALD FINAL CONVERSION BAND
      ============================================================ */}
      <section
        data-band-theme="dark"
        className="bg-gradient-to-r from-[#159944] via-[#16A34A] to-[#11813A] py-[clamp(76px,8.5vw,112px)] text-white"
      >
        <div data-nav-fade className="scry-container">
          <RevealOnScroll>
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div className="max-w-[580px]">
                <span className="scry-eyebrow text-[#D8FCE1]">
                  <WriteInText text="Take a Look Around" speedMs={26} cursorClassName="bg-[#D8FCE1]" />
                </span>
                <h2 className="mt-4 text-[clamp(34px,4.5vw,56px)] font-semibold leading-[1.08] tracking-[-0.032em] text-white">
                  <RiseInText lines={['Your next verifiable', 'dossier starts here.']} />
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <ScryButton href="/app" variant="primary-inverted">
                  <span>Open Scry App</span>
                </ScryButton>
                <ScryButton
                  href={
                    featured
                      ? `/verify/${featured.id}`
                      : '/dossiers'
                  }
                  variant="secondary-on-dark"
                >
                  <span>Verify a Record</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </ScryButton>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ============================================================
          CLEAN PURE-WHITE EDITORIAL FOOTER WITH OFFICIAL COINGECKO LOGO
      ============================================================ */}
      <SiteFooter />
    </div>
  );
}
