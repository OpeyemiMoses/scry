'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { ScryButton } from './ScryButton';

const NAV_LINKS = [
  { label: 'Markets', href: '/markets' },
  { label: 'Dossiers', href: '/dossiers' },
  { label: 'Forecasts', href: '/forecasts' },
  { label: 'Analysts', href: '/analysts' },
  { label: 'Rankings', href: '/rankings' },
];

export function SiteNav({ transparent = false }: { transparent?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={`relative z-30 w-full ${
        transparent ? 'bg-transparent' : 'border-b border-[#D6E4DA] bg-white/95 backdrop-blur-md'
      }`}
    >
      <div className="scry-container flex h-[82px] items-center justify-between gap-6">
        <Link href="/" className="inline-flex items-center focus-visible:outline-none">
          <ScryLogo variant="lockup" theme="light" height={34} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[14px] font-medium text-[#2E483A] transition-colors hover:text-[#16A34A]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308"
            className="inline-flex items-center gap-2 font-mono text-[12px] font-medium text-[#15803D] transition-colors hover:text-[#0D3B22]"
          >
            <span className="h-2 w-2 rounded-full bg-[#4CD63C]" />
            <span>Solana Devnet</span>
          </Link>
          <ScryButton href="/app" variant="primary" size="sm" className="rounded-[14px] px-5">
            Open App
          </ScryButton>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#0D3B22] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#D6E4DA] bg-white px-5 py-5 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-1.5 text-[15px] font-medium text-[#16281E]"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-[#E6EFE9] pt-4">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-[#15803D]">
                <span className="h-2 w-2 rounded-full bg-[#4CD63C]" />
                Solana Devnet
              </span>
              <ScryButton href="/app" variant="primary" size="sm" className="rounded-[14px]">
                Open App
              </ScryButton>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
