'use client';

import { ScryMascot } from '@scry/ui';
import { WriteInText } from '@/components/MotionPrimitives';
import { useScryTheme } from '@/components/providers/ThemeProvider';

export function VerificationOrbit() {
  const { isDark } = useScryTheme();
  return (
    <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center">
      {/* Main Luminous Circular Verification Sphere */}
      <div className="relative flex h-[310px] w-[310px] items-center justify-center rounded-full border border-[#E2EAE4] bg-white shadow-[0_28px_80px_rgba(13,59,34,0.09)] sm:h-[370px] sm:w-[370px]">
        <svg
          viewBox="0 0 360 360"
          className="h-full w-full p-4"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="scryOrbitBg" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={isDark ? '#15251C' : '#FFFFFF'} />
              <stop offset="76%" stopColor={isDark ? '#101C15' : '#F9FBFA'} />
              <stop offset="100%" stopColor={isDark ? '#0B140F' : '#EAF5ED'} />
            </radialGradient>
          </defs>
          <circle cx="180" cy="180" r="164" fill="url(#scryOrbitBg)" />
          <circle cx="180" cy="180" r="136" stroke={isDark ? '#254433' : '#DCE8DF'} strokeWidth="1.2" strokeDasharray="5 6" />
          <circle cx="180" cy="180" r="96" stroke={isDark ? '#2E6947' : '#B6DFC2'} strokeWidth="1.4" className="scry-orbit-pulse" />
          <circle cx="180" cy="180" r="54" stroke="#4CD63C" strokeWidth="1.6" strokeOpacity="0.65" />

          <ellipse cx="180" cy="180" rx="68" ry="136" stroke={isDark ? '#213B2C' : '#E2ECE5'} strokeWidth="1.1" />
          <ellipse cx="180" cy="180" rx="136" ry="56" stroke={isDark ? '#213B2C' : '#E2ECE5'} strokeWidth="1.1" />

          <polygon points="180,156 204,180 180,204 156,180" fill="#0D3B22" />
          <polygon points="180,166 194,180 180,194 166,180" fill="#4CD63C" />

          <circle cx="276" cy="112" r="6" fill="#16A34A" />
          <circle cx="276" cy="112" r="12" fill="#4CD63C" fillOpacity="0.22" />
          <circle cx="94" cy="96" r="5" fill="#0D3B22" />
          <circle cx="282" cy="244" r="5.5" fill="#4CD63C" />
          <circle cx="222" cy="48" r="4" fill="#16A34A" />
        </svg>

        {/* Human-readable verification micro-labels with write-in reveal */}
        <div className="scry-float-slow absolute right-4 top-10 rounded-[12px] border border-[#E6EAE7] bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#0D3B22] shadow-sm">
          <WriteInText text="Evidence Matched" delayMs={250} speedMs={32} />
        </div>
        <div className="scry-float-delay absolute right-3 bottom-14 rounded-[12px] border border-[#E6EAE7] bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#15803D] shadow-sm">
          <WriteInText text="Timestamp Verified" delayMs={600} speedMs={32} />
        </div>

        {/* Bubbly 3D Mascot perched cleanly on the lower-left arc */}
        <div className="absolute -bottom-5 -left-4 sm:-left-8">
          <ScryMascot
            state="verified"
            goggles
            showGroundTrack={false}
            size={138}
            label="Scry verifier mascot with round transparent goggles"
            className="h-[118px] w-[118px] sm:h-[146px] sm:w-[146px]"
          />
        </div>
      </div>

      <span className="mt-7 text-[12px] text-[#64786C]">
        Full evidence preserved cleanly, anchored to a public Solana record.
      </span>
    </div>
  );
}
