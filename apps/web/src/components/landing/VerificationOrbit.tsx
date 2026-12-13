'use client';

import { ScryMascot } from '@scry/ui';

export function VerificationOrbit() {
  return (
    <div className="relative mx-auto flex w-full max-w-[460px] flex-col items-center">
      {/* Main Luminous Circular Verification Sphere */}
      <div className="relative flex h-[310px] w-[310px] items-center justify-center rounded-full border border-[#CBE4D1] bg-white shadow-[0_28px_80px_rgba(13,59,34,0.10)] sm:h-[370px] sm:w-[370px]">
        {/* Concentric Orbital SVG Network */}
        <svg
          viewBox="0 0 360 360"
          className="h-full w-full p-4"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="scryOrbitBg" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="72%" stopColor="#F2FAF3" />
              <stop offset="100%" stopColor="#E1F4E6" />
            </radialGradient>
          </defs>
          <circle cx="180" cy="180" r="164" fill="url(#scryOrbitBg)" />
          <circle cx="180" cy="180" r="136" stroke="#CBE6D2" strokeWidth="1.2" strokeDasharray="5 6" />
          <circle cx="180" cy="180" r="96" stroke="#A7DCBA" strokeWidth="1.4" className="scry-orbit-pulse" />
          <circle cx="180" cy="180" r="54" stroke="#4CD63C" strokeWidth="1.6" strokeOpacity="0.6" />

          {/* Meridian Curves */}
          <ellipse cx="180" cy="180" rx="68" ry="136" stroke="#D1E7D7" strokeWidth="1.1" />
          <ellipse cx="180" cy="180" rx="136" ry="56" stroke="#D1E7D7" strokeWidth="1.1" />

          {/* Centered Refraction Window Diamond Core */}
          <polygon points="180,156 204,180 180,204 156,180" fill="#0D3B22" />
          <polygon points="180,166 194,180 180,194 166,180" fill="#4CD63C" />

          {/* Active Orbital Proof Nodes */}
          <circle cx="276" cy="112" r="6" fill="#16A34A" />
          <circle cx="276" cy="112" r="12" fill="#4CD63C" fillOpacity="0.22" />

          <circle cx="94" cy="96" r="5" fill="#0D3B22" />
          <circle cx="282" cy="244" r="5.5" fill="#4CD63C" />
          <circle cx="222" cy="48" r="4" fill="#16A34A" />
        </svg>

        {/* Crisp Floating Verification Micro-Labels */}
        <div className="absolute right-4 top-10 rounded-[12px] border border-[#D6E4DA] bg-white/95 px-3 py-1.5 font-mono text-[10px] font-semibold text-[#0D3B22] shadow-sm">
          SHA-256 MATCH
        </div>
        <div className="absolute right-3 bottom-14 rounded-[12px] border border-[#D6E4DA] bg-white/95 px-3 py-1.5 font-mono text-[10px] font-semibold text-[#15803D] shadow-sm">
          DEVNET PDA LIVE
        </div>

        {/* Bubbly 3D Mascot perched cleanly on the lower-left rim (mirroring reference) */}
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

      <span className="mt-7 font-mono text-[11px] text-[#5A7063]">
        Canonical offchain snapshots anchored to public Solana PDAs.
      </span>
    </div>
  );
}
