'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { ScryButton } from './ScryButton';
import { NavScrollFadeController } from './MotionPrimitives';
import { ThemeToggleButton, useScryTheme } from './providers/ThemeProvider';

export interface SiteNavProps {
  landingAnchors?: boolean;
}

const LANDING_SECTION_LINKS = [
  { label: 'How it works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'Forecasts', href: '#forecasting', id: 'forecasting' },
  { label: 'Council', href: '#council', id: 'council' },
  { label: 'Markets', href: '#live-markets', id: 'live-markets' },
  { label: 'Verification', href: '#verification', id: 'verification' },
];

const STANDARD_LINKS = [
  { label: 'Markets', href: '/markets' },
  { label: 'Dossiers', href: '/dossiers' },
  { label: 'Forecasts', href: '/forecasts' },
  { label: 'Analysts', href: '/analysts' },
  { label: 'Rankings', href: '/rankings' },
];

export function SiteNav({ landingAnchors = false }: SiteNavProps) {
  const { isDark } = useScryTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overDarkBand, setOverDarkBand] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    let rafId = 0;

    const handleScrollCheck = () => {
      const darkBands = document.querySelectorAll<HTMLElement>('[data-band-theme="dark"]');
      let isDark = false;
      darkBands.forEach((band) => {
        const rect = band.getBoundingClientRect();
        if (rect.top <= 42 && rect.bottom >= 42) {
          isDark = true;
        }
      });
      setOverDarkBand(isDark);

      if (landingAnchors) {
        let current: string | null = null;
        for (const item of LANDING_SECTION_LINKS) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160 && rect.bottom >= 140) {
            current = item.id;
            break;
          }
        }
        setActiveSection(current);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(handleScrollCheck);
    };

    handleScrollCheck();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [landingAnchors]);

  const useDarkTone = overDarkBand || isDark;
  const linkColor = useDarkTone
    ? 'text-white/95 hover:text-[#69E64C]'
    : 'text-[#182B20] hover:text-[#16A34A]';

  return (
    <>
      <NavScrollFadeController topZero={64} fadeEnd={118} />
      <header className="fixed inset-x-0 top-0 z-50 bg-transparent transition-colors duration-300">
        <div className="scry-container flex h-[82px] items-center justify-between gap-6">
          <Link href="/" className="inline-flex items-center focus-visible:outline-none">
            <ScryLogo
              variant="lockup"
              theme={useDarkTone ? 'dark' : 'light'}
              height={32}
            />
          </Link>

          {/* Center Nav Links: Direct Section Scroll on Landing, Route Links Elsewhere */}
          <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
            {landingAnchors
              ? LANDING_SECTION_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    data-active={activeSection === item.id ? 'true' : 'false'}
                    className={`scry-underline-draw py-1 text-[14px] font-medium transition-colors duration-200 ${linkColor}`}
                  >
                    {item.label}
                  </a>
                ))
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

          {/* Right Action (includes Dark Mode toggle on public top nav) */}
          <div className="hidden items-center gap-4 md:flex">
            <Link
              href="/discover"
              className={`scry-underline-draw py-1 text-[13.5px] font-semibold transition-colors ${linkColor}`}
            >
              Discover
            </Link>
            <ThemeToggleButton overDark={overDarkBand} />
            <ScryButton
              href="/app"
              variant={overDarkBand ? 'primary-inverted' : 'primary'}
              size="sm"
              className="rounded-[14px] px-5"
            >
              Open App
            </ScryButton>
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <ThemeToggleButton overDark={overDarkBand} />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                useDarkTone ? 'text-white' : 'text-[#0D3B22]'
              }`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="mx-4 mt-1 rounded-[22px] border border-[#E6EAE7] bg-white p-5 shadow-[0_24px_60px_rgba(13,59,34,0.14)] md:hidden">
            <div className="flex flex-col gap-3">
              {landingAnchors
                ? LANDING_SECTION_LINKS.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="py-1.5 text-[15px] font-medium text-[#0D3B22]"
                    >
                      {item.label}
                    </a>
                  ))
                : STANDARD_LINKS.map((item) => (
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
      {!landingAnchors && <div className="h-[82px]" aria-hidden="true" />}
    </>
  );
}
