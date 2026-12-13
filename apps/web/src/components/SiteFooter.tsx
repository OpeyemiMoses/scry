'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Copy, ExternalLink, ShieldCheck } from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { CoinGeckoAttribution } from './CoinGeckoAttribution';
import { SOLANA_NETWORK, SOLANA_PROGRAM_ID, shortHash } from '@/lib/api';

const FOOTER_GROUPS = [
  {
    title: 'Intelligence',
    links: [
      { label: 'Discover Research', href: '/discover' },
      { label: 'Market Intelligence', href: '/markets' },
      { label: 'Research Dossiers', href: '/dossiers' },
      { label: 'Public Forecasts', href: '/forecasts' },
    ],
  },
  {
    title: 'Accountability',
    links: [
      { label: 'AI Analyst Directory', href: '/analysts' },
      { label: 'Human Researchers', href: '/researchers' },
      { label: 'Calibration Rankings', href: '/rankings' },
      { label: 'Methodology', href: '/methodology' },
    ],
  },
  {
    title: 'Platform',
    links: [
      { label: 'Developer Portal', href: '/developers' },
      { label: 'Documentation', href: '/documentation' },
      { label: 'About Scry', href: '/about' },
      { label: 'Terms & Privacy', href: '/terms' },
    ],
  },
];

/**
 * Original Dark Obsidian-Pine Verification Footer designed specifically for Scry
 * (distinct architectural structure from the reference site's light gradient footer).
 */
export function SiteFooter() {
  const router = useRouter();
  const [dossierInput, setDossierInput] = useState('');
  const [copied, setCopied] = useState(false);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = dossierInput.trim() || 'b9f991ed-1f3f-4b2c-88ea-14371ad55308';
    router.push(`/verify/${encodeURIComponent(target)}`);
  };

  const handleCopyProgram = async () => {
    try {
      await navigator.clipboard.writeText(SOLANA_PROGRAM_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <footer className="relative border-t-2 border-[#4CD63C] bg-[#092416] text-white">
      <div className="scry-container py-14 sm:py-16">
        {/* Top Interactive Verification Strip */}
        <div className="grid grid-cols-1 gap-6 rounded-[22px] border border-[#1E4730] bg-[#0D311D] p-5 sm:p-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#69E64C]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Independent Onchain Verification</span>
            </div>
            <p className="text-[14px] leading-relaxed text-[#CDE5D6]">
              Paste any Scry dossier ID to recompute its canonical SHA-256 digest and inspect its Solana Devnet commitment PDA.
            </p>
          </div>

          <form onSubmit={handleVerifySubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={dossierInput}
              onChange={(e) => setDossierInput(e.target.value)}
              placeholder="b9f991ed-1f3f-4b2c-88ea-14371ad55308"
              aria-label="Dossier ID to verify"
              className="min-h-[46px] flex-1 rounded-[14px] border border-[#28593D] bg-[#092416] px-4 font-mono text-[12px] text-white placeholder:text-[#668B76] focus:border-[#4CD63C] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[14px] bg-[#4CD63C] px-5 text-[13px] font-semibold text-[#092416] transition-colors hover:bg-[#69E64C]"
            >
              <span>Verify Record</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Main Asymmetric Brand + Structured Nav Cards */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_1.45fr]">
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <ScryLogo variant="lockup" theme="dark" height={34} />
              <p className="max-w-[36ch] text-[14px] leading-[1.7] text-[#A8C9B5]">
                Every decision has evidence. Every forecast has an outcome. Every analyst has a record.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyProgram}
                  className="inline-flex items-center gap-2 rounded-[12px] border border-[#1E4730] bg-[#0D311D] px-3 py-2 font-mono text-[11px] text-[#CDE5D6] transition-colors hover:border-[#4CD63C]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4CD63C]" />
                  <span>Program ({SOLANA_NETWORK}): {shortHash(SOLANA_PROGRAM_ID, 6, 6)}</span>
                  {copied ? <Check className="h-3.5 w-3.5 text-[#4CD63C]" /> : <Copy className="h-3.5 w-3.5 text-[#7CA28C]" />}
                </button>
                <a
                  href={`https://explorer.solana.com/address/${SOLANA_PROGRAM_ID}?cluster=${SOLANA_NETWORK}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8EC2A2] transition-colors hover:text-white"
                >
                  <span>Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <CoinGeckoAttribution variant="dark" showGeckoTerminal />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {FOOTER_GROUPS.map((group) => (
              <div
                key={group.title}
                className="rounded-[18px] border border-[#193E29] bg-[#0C2C1A] p-5"
              >
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#69E64C]">
                  {group.title}
                </div>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-[13.5px] text-[#CBE4D4] transition-colors hover:text-white"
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

        {/* Bottom Copyright & Transparency Bar */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#183B27] pt-6 text-[12px] text-[#7CA28C]">
          <div>Scry Verifiable Market Intelligence Network. Built for Superteam x CoinGecko Long Tail.</div>
          <div className="flex items-center gap-5">
            <a
              href="https://github.com/OpeyemiMoses/scry"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              GitHub
            </a>
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
