'use client';

import Link from 'next/link';
import { ScryMascot, type ScryMascotState } from '@scry/ui';

const LINEUP: Array<{
  state: ScryMascotState;
  goggles: boolean;
  label: string;
  caption: string;
  href: string;
}> = [
  {
    state: 'walk',
    goggles: true,
    label: 'Live Explorer',
    caption: 'Onboarding & market discovery',
    href: '/markets',
  },
  {
    state: 'goggles',
    goggles: true,
    label: 'Evidence Scanner',
    caption: 'CoinGecko & DEX inspection',
    href: '/discover',
  },
  {
    state: 'thinking',
    goggles: false,
    label: 'Council Analyst',
    caption: 'Streaming specialist debate',
    href: '/app/research/new',
  },
  {
    state: 'verified',
    goggles: true,
    label: 'Onchain Verifier',
    caption: 'Solana Devnet SHA-256 match',
    href: '/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308',
  },
  {
    state: 'excited',
    goggles: false,
    label: 'Outcome Resolved',
    caption: 'Verified forecast calibration',
    href: '/forecasts',
  },
  {
    state: 'wink',
    goggles: true,
    label: 'Research Guide',
    caption: 'Saved dossiers & alerts',
    href: '/app',
  },
];

export function MascotLineup() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {LINEUP.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className="group flex flex-col items-center rounded-[20px] border border-[#D6E4DA] bg-white px-3 py-5 text-center transition-all duration-200 hover:-translate-y-1.5 hover:border-[#9ED4AE] hover:shadow-[0_14px_32px_rgba(13,59,34,0.07)]"
        >
          <div className="flex h-[126px] w-full items-center justify-center">
            <ScryMascot
              state={item.state}
              goggles={item.goggles}
              showGroundTrack={false}
              size={126}
              label={item.label}
              className="transition-transform duration-300 group-hover:-translate-y-1"
            />
          </div>
          <span className="mt-2 text-[13px] font-semibold text-[#0D3B22]">{item.label}</span>
          <span className="mt-0.5 text-[11px] leading-snug text-[#5A7063]">{item.caption}</span>
        </Link>
      ))}
    </div>
  );
}
