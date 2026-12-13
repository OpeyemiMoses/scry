'use client';

import type { ReactNode } from 'react';
import { ScryMascot, type ScryMascotState } from '@scry/ui';

export function StatePanel({
  mascotState = 'idle',
  goggles = true,
  title,
  description,
  action,
  compact = false,
}: {
  mascotState?: ScryMascotState;
  goggles?: boolean;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[20px] border border-[#D6E4DA] bg-white text-center ${
        compact ? 'px-5 py-8' : 'px-6 py-12'
      }`}
    >
      <ScryMascot
        state={mascotState}
        goggles={goggles}
        showGroundTrack={mascotState === 'walk'}
        size={compact ? 110 : 140}
      />
      <h3 className="mt-3 text-[17px] font-semibold tracking-[-0.015em] text-[#0D3B22]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-[44ch] text-[13.5px] leading-relaxed text-[#5A7063]">
        {description}
      </p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
