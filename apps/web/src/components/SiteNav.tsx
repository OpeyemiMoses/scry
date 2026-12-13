'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { ScryButton } from './ScryButton';
import { AssetAvatar } from './AssetAvatar';
import { CoinGeckoAttribution } from './CoinGeckoAttribution';
import {
  formatPct,
  formatUsd,
  type LiveAnalyst,
  type LiveDossierSummary,
  type LiveMarketAsset,
} from '@/lib/api';

type QuickPanelKey = 'markets' | 'dossiers' | 'council' | 'verify' | null;

export interface SiteNavProps {
  quickViewMode?: boolean;
  markets?: LiveMarketAsset[];
  dossiers?: LiveDossierSummary[];
  analysts?: LiveAnalyst[];
}

const STANDARD_LINKS = [
  { label: 'Markets', href: '/markets' },
  { label: 'Dossiers', href: '/dossiers' },
  { label: 'Forecasts', href: '/forecasts' },
  { label: 'Analysts', href: '/analysts' },
  { label: 'Rankings', href: '/rankings' },
];

const QUICK_TABS: Array<{ key: Exclude<QuickPanelKey, null>; label: string }> = [
  { key: 'markets', label: 'Markets' },
  { key: 'dossiers', label: 'Dossiers' },
  { key: 'council', label: 'Council' },
  { key: 'verify', label: 'Verification' },
];

export function SiteNav({
  quickViewMode = false,
  markets = [],
  dossiers = [],
  analysts = [],
}: SiteNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<QuickPanelKey>(null);
  const [overDarkBand, setOverDarkBand] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // Detect whether the sticky transparent navbar is currently over a dark emerald/forest band
  useEffect(() => {
    let rafId = 0;
    const detectBand = () => {
      const darkBands = document.querySelectorAll<HTMLElement>('[data-band-theme="dark"]');
      let isDark = false;
      darkBands.forEach((band) => {
        const rect = band.getBoundingClientRect();
        if (rect.top <= 42 && rect.bottom >= 42) {
          isDark = true;
        }
      });
      setOverDarkBand(isDark);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(detectBand);
    };

    detectBand();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Close quick-view popover on outside click or Escape
  useEffect(() => {
    if (!activePanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePanel(null);
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [activePanel]);

  const linkColor = overDarkBand
    ? 'text-white/95 hover:text-white'
    : 'text-[#182B20] hover:text-[#16A34A]';

  return (
    <>
      <header
        ref={navRef}
        className="fixed inset-x-0 top-0 z-50 bg-transparent transition-colors duration-300"
      >
        <div className="scry-container flex h-[82px] items-center justify-between gap-6">
          <Link href="/" className="inline-flex items-center focus-visible:outline-none">
            <ScryLogo
              variant="lockup"
              theme={overDarkBand ? 'dark' : 'light'}
              height={32}
            />
          </Link>

          {/* Center Nav Buttons: Quick Views on Landing, Clean Links on Inner Pages */}
          <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
            {quickViewMode
              ? QUICK_TABS.map((tab) => {
                  const isActive = activePanel === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      data-active={isActive ? 'true' : 'false'}
                      onClick={() =>
                        setActivePanel((cur) => (cur === tab.key ? null : tab.key))
                      }
                      className={`scry-underline-draw cursor-pointer bg-transparent border-0 py-1 text-[14px] font-medium transition-colors duration-200 ${linkColor}`}
                    >
                      {tab.label}
                    </button>
                  );
                })
              : STANDARD_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`scry-underline-draw py-1 text-[14px] font-medium transition-colors duration-200 ${linkColor}`}
                  >
                    {item.label}
                  </Link>
                ))}
          </nav>

          {/* Right Action */}
          <div className="hidden items-center gap-5 md:flex">
            {quickViewMode ? (
              <a
                href="#how-it-works"
                className={`scry-underline-draw py-1 text-[13.5px] font-semibold transition-colors ${linkColor}`}
              >
                How it works
              </a>
            ) : (
              <Link
                href="/discover"
                className={`scry-underline-draw py-1 text-[13.5px] font-semibold transition-colors ${linkColor}`}
              >
                Discover
              </Link>
            )}
            <ScryButton
              href="/app"
              variant={overDarkBand ? 'primary-inverted' : 'primary'}
              size="sm"
              className="rounded-[14px] px-5"
            >
              Open App
            </ScryButton>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors md:hidden ${
              overDarkBand ? 'text-white' : 'text-[#0D3B22]'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Floating Quick-View Preview Popover (Landing Navbar) */}
        {quickViewMode && activePanel && (
          <div className="scry-container hidden md:block">
            <div className="mx-auto max-w-[780px] rounded-[24px] border border-[#E3E8E5] bg-white/95 p-6 shadow-[0_28px_72px_rgba(13,59,34,0.14)] backdrop-blur-xl transition-all duration-300">
              {activePanel === 'markets' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="scry-eyebrow text-[#15803D]">Quick View</span>
                      <h3 className="mt-0.5 text-[16px] font-semibold text-[#0D3B22]">
                        Live Tracked Markets
                      </h3>
                    </div>
                    <CoinGeckoAttribution />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {markets.slice(0, 4).map((asset) => {
                      const pct = asset.price_change_percentage_24h;
                      const pos = pct !== null && pct >= 0;
                      return (
                        <Link
                          key={asset.id}
                          href={`/markets/${asset.id}`}
                          onClick={() => setActivePanel(null)}
                          className="flex items-center justify-between rounded-[16px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5 transition-all hover:border-[#B9DFC4] hover:bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <AssetAvatar
                              src={asset.image}
                              id={asset.id}
                              symbol={asset.symbol}
                              name={asset.name}
                              size={34}
                            />
                            <div>
                              <div className="text-[13.5px] font-semibold text-[#0D3B22]">
                                {asset.name}
                              </div>
                              <div className="font-mono text-[10.5px] uppercase text-[#5A7063]">
                                {asset.symbol}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="tabular-nums text-[14px] font-semibold text-[#0D3B22]">
                              {formatUsd(asset.current_price)}
                            </div>
                            {pct !== null && (
                              <div
                                className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold ${
                                  pos ? 'text-[#15803D]' : 'text-[#B63B37]'
                                }`}
                              >
                                {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                                {formatPct(pct)}
                              </div>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0F2F1] pt-3">
                    <a
                      href="#live-markets"
                      onClick={() => setActivePanel(null)}
                      className="scry-underline-draw text-[13px] font-semibold text-[#0D3B22]"
                    >
                      Jump to market spotlight
                    </a>
                    <ScryButton href="/markets" variant="secondary" size="sm" onClick={() => setActivePanel(null)}>
                      <span>View all markets</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </div>
              )}

              {activePanel === 'dossiers' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="scry-eyebrow text-[#15803D]">Quick View</span>
                      <h3 className="mt-0.5 text-[16px] font-semibold text-[#0D3B22]">
                        Recent Published Research
                      </h3>
                    </div>
                    <a
                      href="#forecasting"
                      onClick={() => setActivePanel(null)}
                      className="scry-underline-draw text-[12.5px] font-semibold text-[#16A34A]"
                    >
                      Jump to section
                    </a>
                  </div>
                  <div className="space-y-2.5">
                    {dossiers.slice(0, 3).map((d) => (
                      <Link
                        key={d.id}
                        href={`/dossiers/${d.id}`}
                        onClick={() => setActivePanel(null)}
                        className="flex items-center justify-between gap-4 rounded-[16px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5 transition-all hover:border-[#B9DFC4] hover:bg-white"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <AssetAvatar
                            id={d.assets?.[0]?.coingeckoId}
                            symbol={d.assets?.[0]?.symbol}
                            name={d.assets?.[0]?.name}
                            size={32}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[14px] font-semibold text-[#0D3B22]">
                              {d.title}
                            </div>
                            <div className="text-[12px] capitalize text-[#5A7063]">
                              {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}% confidence
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#16A34A]" />
                      </Link>
                    ))}
                  </div>
                  <div className="flex justify-end border-t border-[#F0F2F1] pt-3">
                    <ScryButton href="/dossiers" variant="secondary" size="sm" onClick={() => setActivePanel(null)}>
                      <span>Open full library</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </div>
              )}

              {activePanel === 'council' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="scry-eyebrow text-[#15803D]">Quick View</span>
                      <h3 className="mt-0.5 text-[16px] font-semibold text-[#0D3B22]">
                        Independent Specialist Council
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#5A7063]">
                      <Users className="h-3.5 w-3.5 text-[#16A34A]" />
                      {analysts.length || 12} active roles
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {analysts.slice(0, 6).map((a) => (
                      <Link
                        key={a.id}
                        href={`/analysts/${a.id}`}
                        onClick={() => setActivePanel(null)}
                        className="rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3 transition-all hover:border-[#B9DFC4] hover:bg-white"
                      >
                        <div className="truncate text-[13px] font-semibold text-[#0D3B22]">
                          {a.displayName}
                        </div>
                        <div className="mt-0.5 text-[11px] capitalize text-[#5A7063]">
                          {a.role.replace(/_/g, ' ')}
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0F2F1] pt-3">
                    <a
                      href="#council"
                      onClick={() => setActivePanel(null)}
                      className="scry-underline-draw text-[13px] font-semibold text-[#0D3B22]"
                    >
                      Jump to council overview
                    </a>
                    <ScryButton href="/analysts" variant="secondary" size="sm" onClick={() => setActivePanel(null)}>
                      <span>Browse all analysts</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </div>
              )}

              {activePanel === 'verify' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF8EE] text-[#16A34A]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[16px] font-semibold text-[#0D3B22]">
                        Independent Record Verification
                      </h3>
                      <p className="text-[12.5px] text-[#5A7063]">
                        Confirm when a decision was published, inspect original market evidence, and check its public record.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {[
                      'Tamper-proof market evidence',
                      'Preserved specialist debates',
                      'Public timestamped record',
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 rounded-[14px] bg-[#FAFAFA] px-3.5 py-3 text-[12.5px] font-medium text-[#0D3B22]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F0F2F1] pt-3">
                    <a
                      href="#verification"
                      onClick={() => setActivePanel(null)}
                      className="scry-underline-draw text-[13px] font-semibold text-[#0D3B22]"
                    >
                      Jump to verification layer
                    </a>
                    <ScryButton
                      href="/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308"
                      variant="secondary"
                      size="sm"
                      onClick={() => setActivePanel(null)}
                    >
                      <span>Inspect verified example</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ScryButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="mx-4 mt-1 rounded-[22px] border border-[#E6EAE7] bg-white p-5 shadow-[0_24px_60px_rgba(13,59,34,0.14)] md:hidden">
            <div className="flex flex-col gap-3">
              {STANDARD_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-[15px] font-medium text-[#0D3B22]"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 border-t border-[#F0F2F1] pt-4">
                <ScryButton href="/app" variant="primary" size="sm" className="w-full rounded-[14px]">
                  Open App
                </ScryButton>
              </div>
            </div>
          </div>
        )}
      </header>
      {/* Spacer so non-hero pages never collide with fixed transparent navbar */}
      {!quickViewMode && <div className="h-[82px]" aria-hidden="true" />}
    </>
  );
}
