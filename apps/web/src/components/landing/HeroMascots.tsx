'use client';

import { ScryMascot } from '@scry/ui';

export function HeroMascots() {
  return (
    <div className="relative mx-auto mt-10 flex max-w-[680px] items-end justify-center pt-4">
      {/* Subtle luminous mint horizon halo behind the 3 bubbly mascots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 left-1/2 h-[220px] w-[540px] max-w-[92vw] -translate-x-1/2 rounded-full bg-gradient-to-t from-[#B9F2C5]/60 via-[#DDF7E2]/50 to-transparent blur-2xl"
      />

      <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-5">
        <div className="-mr-4 translate-y-2 sm:mr-0">
          <ScryMascot
            state="walk"
            goggles
            showGroundTrack={false}
            size={158}
            label="Scry walking explorer mascot"
            className="h-[118px] w-[118px] sm:h-[164px] sm:w-[164px]"
          />
        </div>

        <div className="z-20 -translate-y-1">
          <ScryMascot
            state="goggles"
            goggles
            showGroundTrack={false}
            size={196}
            label="Scry analyst mascot with big round transparent goggles"
            className="h-[146px] w-[146px] sm:h-[204px] sm:w-[204px]"
          />
        </div>

        <div className="-ml-4 translate-y-2 sm:ml-0">
          <ScryMascot
            state="wink"
            goggles={false}
            showGroundTrack={false}
            size={158}
            label="Scry winking companion mascot"
            className="h-[118px] w-[118px] sm:h-[164px] sm:w-[164px]"
          />
        </div>
      </div>
    </div>
  );
}
