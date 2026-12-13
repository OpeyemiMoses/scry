'use client';

import Link from 'next/link';
import { ScryLogo } from '@scry/ui';
import { CoinGeckoAttribution } from './CoinGeckoAttribution';
import { useScryTheme } from './providers/ThemeProvider';

const FOOTER_COLUMNS = [
  {
    title: 'Explore',
    links: [
      { label: 'Discover', href: '/discover' },
      { label: 'Live Markets', href: '/markets' },
      { label: 'Research Dossiers', href: '/dossiers' },
      { label: 'Public Forecasts', href: '/forecasts' },
      { label: 'Rankings', href: '/rankings' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'How to Use', href: '/guide' },
      { label: 'Analyst Council', href: '/analysts' },
      { label: 'Researchers', href: '/researchers' },
      { label: 'About Scry', href: '/about' },
    ],
  },
  {
    title: 'Trust & Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Use', href: '/terms' },
      { label: 'Disclaimers', href: '/disclaimers' },
    ],
  },
];

/**
 * Clean pure-white editorial Scry footer (landing page only) with official CoinGecko
 * logo attribution, left-to-right hover underline links, dedicated Help & Legal links,
 * and a giant low-opacity half-cropped "scry" wordmark rising from the bottom edge.
 */
export function SiteFooter() {
  const { isDark } = useScryTheme();
  return (
    <footer className="relative overflow-hidden border-t border-[#ECEFEF] bg-white text-[#122119]">
      <div className="scry-container pb-10 pt-16 sm:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_1.4fr] lg:items-start">
          {/* Brand Column */}
          <div className="space-y-5">
            <Link href="/" className="inline-flex items-center">
              <ScryLogo variant="lockup" theme={isDark ? 'dark' : 'light'} height={32} />
            </Link>
            <p className="max-w-[34ch] text-[14.5px] leading-[1.7] text-[#556B5E]">
              See beyond the signal. Independent market research backed by live evidence and verifiable outcomes.
            </p>
            <div className="pt-1">
              <CoinGeckoAttribution variant={isDark ? 'dark' : 'light'} showGeckoTerminal />
            </div>
          </div>

          {/* Clean 3-Column Links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="space-y-4">
                <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#0D3B22]">
                  {col.title}
                </div>
                <ul className="space-y-3">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="scry-underline-draw inline-block text-[14px] text-[#556B5E] transition-colors hover:text-[#0D3B22]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Calm Bottom Line */}
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0F2F1] pt-7 text-[12.5px] text-[#6B7F73]">
          <div>Scry. Verifiable Market Intelligence.</div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/docs" className="scry-underline-draw hover:text-[#0D3B22]">
              Docs
            </Link>
            <Link href="/guide" className="scry-underline-draw hover:text-[#0D3B22]">
              How to Use
            </Link>
            <Link href="/privacy" className="scry-underline-draw hover:text-[#0D3B22]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="scry-underline-draw hover:text-[#0D3B22]">
              Terms of Use
            </Link>
            <Link href="/disclaimers" className="scry-underline-draw hover:text-[#0D3B22]">
              Disclaimers
            </Link>
          </div>
        </div>
      </div>

      {/* Giant Low-Opacity Half-Cropped "scry" Wordmark at Bottom Edge (Only Top Half Visible) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden px-4 pt-2"
      >
        <div className="mx-auto max-w-[1180px] opacity-[0.07]">
          <svg
            viewBox="4 16 126 19"
            className="block w-full h-auto"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMin meet"
          >
            <defs>
              <mask id="scry-footer-slice-giant">
                <rect x="0" y="0" width="144" height="64" fill="white" />
                <polygon points="0,48 128,12 129,15.6 1,51.6" fill="black" />
              </mask>
              <clipPath id="scry-footer-r-giant">
                <polygon points="78,6 104,6 104,22 78,29" />
              </clipPath>
            </defs>
            <g
              mask="url(#scry-footer-slice-giant)"
              fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
              fontWeight="700"
              fontSize="54"
              letterSpacing="-2.2"
            >
              <text x="6" y="49" fill={isDark ? '#FFFFFF' : '#0D3B22'}>
                scry
              </text>
            </g>
            <g
              clipPath="url(#scry-footer-r-giant)"
              fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
              fontWeight="700"
              fontSize="54"
              letterSpacing="-2.2"
            >
              <text x="6" y="49" fill={isDark ? '#4CD63C' : '#16A34A'}>
                scry
              </text>
            </g>
          </svg>
        </div>
      </div>
    </footer>
  );
}
