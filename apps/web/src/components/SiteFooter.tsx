import Link from 'next/link';
import { ScryLogo } from '@scry/ui';
import { CoinGeckoAttribution } from './CoinGeckoAttribution';

const FOOTER_COLUMNS = [
  {
    title: 'Research',
    links: [
      { label: 'Discover', href: '/discover' },
      { label: 'Market Intelligence', href: '/markets' },
      { label: 'Research Dossiers', href: '/dossiers' },
      { label: 'Public Forecasts', href: '/forecasts' },
    ],
  },
  {
    title: 'Credibility',
    links: [
      { label: 'Analyst Council', href: '/analysts' },
      { label: 'Researchers', href: '/researchers' },
      { label: 'Rankings', href: '/rankings' },
      { label: 'Methodology', href: '/methodology' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Scry', href: '/about' },
      { label: 'Plans', href: '/pricing' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
];

/**
 * Clean, airy, pure-white editorial Scry footer.
 * Zero developer clutter, official CoinGecko logo attribution,
 * and smooth left-to-right underline hover links.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-[#ECEFEF] bg-white text-[#122119]">
      <div className="scry-container py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_1.4fr] lg:items-start">
          {/* Brand Column */}
          <div className="space-y-5">
            <Link href="/" className="inline-flex items-center">
              <ScryLogo variant="lockup" theme="light" height={32} />
            </Link>
            <p className="max-w-[34ch] text-[14.5px] leading-[1.7] text-[#556B5E]">
              See beyond the signal. Independent market research backed by live evidence and verifiable outcomes.
            </p>
            <div className="pt-1">
              <CoinGeckoAttribution showGeckoTerminal />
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
          <div className="flex items-center gap-6">
            <Link href="/methodology" className="scry-underline-draw hover:text-[#0D3B22]">
              Methodology
            </Link>
            <Link href="/privacy" className="scry-underline-draw hover:text-[#0D3B22]">
              Privacy
            </Link>
            <Link href="/terms" className="scry-underline-draw hover:text-[#0D3B22]">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
