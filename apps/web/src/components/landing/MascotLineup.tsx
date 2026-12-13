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
    label: 'Explorer',
    caption: 'Live market discovery',
    href: '/markets',
  },
  {
    state: 'goggles',
    goggles: true,
    label: 'Investigator',
    caption: 'Deep evidence checks',
    href: '/discover',
  },
  {
    state: 'thinking',
    goggles: false,
    label: 'Analyst',
    caption: 'Weighing arguments',
    href: '/app/research/new',
  },
  {
    state: 'verified',
    goggles: true,
    label: 'Verifier',
    caption: 'Record confirmed',
    href: '/verify/b9f991ed-1f3f-4b2c-88ea-14371ad55308',
  },
  {
    state: 'excited',
    goggles: false,
    label: 'Outcome Ready',
    caption: 'Forecast resolved',
    href: '/forecasts',
  },
  {
    state: 'wink',
    goggles: true,
    label: 'Guide',
    caption: 'Personal watchlists',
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
          className="group flex flex-col items-center rounded-[20px] border border-[#E6EAE7] bg-white px-3 py-5 text-center transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#B9DFC4] hover:shadow-[0_18px_36px_rgba(13,59,34,0.07)]"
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
          <span className="mt-2 text-[13.5px] font-semibold text-[#0D3B22]">{item.label}</span>
          <span className="mt-0.5 text-[11.5px] leading-snug text-[#64786C]">{item.caption}</span>
        </Link>
      ))}
    </div>
  );
}
