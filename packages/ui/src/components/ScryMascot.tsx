'use client';

import { useEffect, useId, useRef } from 'react';
import type { ScryMascotState } from '../tokens';

export interface ScryMascotProps {
  state?: ScryMascotState;
  goggles?: boolean;
  showPivots?: boolean;
  showGroundTrack?: boolean;
  size?: number;
  className?: string;
  label?: string;
}

function footStride(phase: number) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const x = s * 17;
  const lift = c > 0 ? Math.pow(c, 0.85) * 16 : 0;
  const rot = c > 0 ? -s * 16 - 8 * c : -s * 14;
  return { x, y: -lift, rot };
}

export function ScryMascot({
  state = 'idle',
  goggles,
  showPivots = false,
  showGroundTrack,
  size = 180,
  className,
  label = 'Scry mascot',
}: ScryMascotProps) {
  const uid = useId().replace(/:/g, '');
  const showGoggles = goggles ?? state === 'goggles';
  const renderGroundTrack = showGroundTrack ?? state === 'walk';

  const rootRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const faceRef = useRef<SVGGElement>(null);
  const armLRef = useRef<SVGGElement>(null);
  const armRRef = useRef<SVGGElement>(null);
  const legLRef = useRef<SVGGElement>(null);
  const legRRef = useRef<SVGGElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const floorTicksRef = useRef<SVGGElement>(null);
  const blinkRef = useRef<SVGGElement>(null);
  const sparklesRef = useRef<SVGGElement>(null);
  const badgeRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTs = 0;
    let floorOffset = 0;

    const tick = (ts: number) => {
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      const t = ts / 1000;

      // Natural eye blink
      const blinkCycle = t % 4.1;
      let blinkScaleY = 1;
      if (blinkCycle > 3.92 && blinkCycle < 4.06) {
        const b = Math.sin(((blinkCycle - 3.92) / 0.14) * Math.PI);
        blinkScaleY = Math.max(0.08, 1 - b * 0.92);
      }
      blinkRef.current?.setAttribute(
        'transform',
        `translate(160,127) scale(1,${blinkScaleY.toFixed(3)}) translate(-160,-127)`
      );

      let rootY = 0;
      let rootSx = 1;
      let rootSy = 1;
      let bodyRot = 0;
      let faceX = 0;
      let faceY = 0;
      let armLRot = 0;
      let armLY = 0;
      let armRRot = 0;
      let armRY = 0;
      let legL = { x: 0, y: 0, rot: 0 };
      let legR = { x: 0, y: 0, rot: 0 };
      let shadowSx = 1;
      let shadowOp = 0.21;

      if (state === 'walk') {
        const phase = t * 5.4;
        legL = footStride(phase);
        legR = footStride(phase + Math.PI);

        const bounce = Math.abs(Math.sin(phase));
        rootY = -bounce * 10 + 1;
        rootSx = 1 + (1 - bounce) * 0.035 - bounce * 0.02;
        rootSy = 1 - (1 - bounce) * 0.035 + bounce * 0.025;
        bodyRot = 5.5 + Math.cos(phase) * 3.8;
        faceX = 6 + Math.sin(phase) * 2.2;
        faceY = Math.abs(Math.cos(phase)) * 1.5;

        armLRot = -Math.sin(phase) * 34 + 4;
        armRRot = Math.sin(phase) * 34 + 4;
        armLY = -bounce * 2;
        armRY = -bounce * 2;

        shadowSx = 1.02 - bounce * 0.14;
        shadowOp = 0.22 - bounce * 0.05;

        floorOffset = (floorOffset + dt * 58) % 48;
        floorTicksRef.current?.setAttribute(
          'transform',
          `translate(${(-floorOffset).toFixed(2)}, 0)`
        );
      } else if (state === 'goggles') {
        const p = t * 2.4;
        rootY = Math.sin(p) * -4;
        bodyRot = Math.sin(p * 0.65) * 4.5;
        faceX = Math.sin(p * 0.65) * 6;
        faceY = Math.cos(p) * 1.5;
        armLRot = 12 + Math.sin(p) * 6;
        armRRot = -52 + Math.sin(p) * 10;
        shadowSx = 1 - Math.sin(p) * 0.05;
      } else if (state === 'excited') {
        const p = t * 7.2;
        const jump = Math.max(0, Math.sin(p));
        const land = Math.max(0, -Math.sin(p));
        rootY = -Math.pow(jump, 0.78) * 28 + land * 3;
        rootSx = 1 + land * 0.08 - jump * 0.05;
        rootSy = 1 - land * 0.08 + jump * 0.06;
        bodyRot = Math.sin(p * 0.5) * 4;
        armLRot = 122 + Math.sin(p * 2) * 16;
        armRRot = -122 - Math.sin(p * 2) * 16;
        legL = { x: -3 * jump, y: -6 * jump, rot: 14 * jump };
        legR = { x: 3 * jump, y: -6 * jump, rot: -14 * jump };
        shadowSx = 1.06 - jump * 0.36;
        shadowOp = 0.24 - jump * 0.12;
        const spScale = 0.9 + jump * 0.22;
        sparklesRef.current?.setAttribute(
          'transform',
          `translate(160,60) scale(${spScale.toFixed(3)}) translate(-160,-60)`
        );
      } else if (state === 'wink') {
        const p = t * 3.0;
        rootY = Math.sin(p) * -3.5;
        bodyRot = -6.5 + Math.sin(p) * 2;
        faceX = -3;
        armLRot = 10 + Math.sin(p) * 4;
        armRRot = -124 + Math.sin(t * 9.5) * 16;
      } else if (state === 'thinking') {
        const p = t * 2.2;
        rootY = Math.sin(p) * -3.5;
        bodyRot = 4.5 + Math.sin(p) * 2;
        faceX = 4;
        faceY = -3;
        armLRot = 8;
        armRRot = -96 + Math.sin(p) * 6;
      } else if (state === 'verified') {
        const p = t * 2.6;
        rootY = Math.sin(p) * -3.5;
        rootSx = 1 - Math.sin(p) * 0.015;
        rootSy = 1 + Math.sin(p) * 0.02;
        armLRot = 14 + Math.sin(p) * 4;
        armRRot = -84 + Math.sin(p) * 4;
        badgeRef.current?.setAttribute('transform', `translate(0, ${(Math.sin(p) * -4).toFixed(2)})`);
      } else if (state === 'caution') {
        const shake = Math.sin(t * 28) * (Math.sin(t * 3.2) > 0.35 ? 3.2 : 0);
        bodyRot = shake * 0.7;
        faceX = shake;
        armLRot = 58 + Math.sin(t * 8) * 6;
        armRRot = -58 - Math.sin(t * 8) * 6;
      } else {
        const p = t * 2.4;
        rootY = Math.sin(p) * -3.5;
        rootSx = 1 - Math.sin(p) * 0.015;
        rootSy = 1 + Math.sin(p) * 0.02;
        armLRot = 4 + Math.sin(p) * 5;
        armRRot = -4 - Math.sin(p) * 5;
        shadowSx = 1 - Math.sin(p) * 0.04;
      }

      rootRef.current?.setAttribute(
        'transform',
        `translate(160, 290) translate(0, ${rootY.toFixed(2)}) scale(${rootSx.toFixed(3)}, ${rootSy.toFixed(3)}) translate(-160, -290)`
      );
      bodyRef.current?.setAttribute('transform', `rotate(${bodyRot.toFixed(2)} 160 210)`);
      faceRef.current?.setAttribute('transform', `translate(${faceX.toFixed(2)}, ${faceY.toFixed(2)})`);
      armLRef.current?.setAttribute(
        'transform',
        `rotate(${bodyRot.toFixed(2)} 160 210) translate(0, ${armLY.toFixed(2)}) rotate(${armLRot.toFixed(2)} 108 166)`
      );
      armRRef.current?.setAttribute(
        'transform',
        `rotate(${bodyRot.toFixed(2)} 160 210) translate(0, ${armRY.toFixed(2)}) rotate(${armRRot.toFixed(2)} 212 166)`
      );
      legLRef.current?.setAttribute(
        'transform',
        `translate(${legL.x.toFixed(2)}, ${legL.y.toFixed(2)}) rotate(${legL.rot.toFixed(2)} 138 252)`
      );
      legRRef.current?.setAttribute(
        'transform',
        `translate(${legR.x.toFixed(2)}, ${legR.y.toFixed(2)}) rotate(${legR.rot.toFixed(2)} 182 252)`
      );
      shadowRef.current?.setAttribute(
        'transform',
        `translate(160, 296) scale(${shadowSx.toFixed(3)}, 1) translate(-160, -296)`
      );
      shadowRef.current?.setAttribute('opacity', shadowOp.toFixed(3));

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [state]);

  const ids = {
    softBlur: `scry-soft-${uid}`,
    tinyBlur: `scry-tiny-${uid}`,
    glassGlow: `scry-glow-${uid}`,
    body3D: `scry-body3d-${uid}`,
    armL3D: `scry-arml3d-${uid}`,
    armR3D: `scry-armr3d-${uid}`,
    foot3D: `scry-foot3d-${uid}`,
    face3D: `scry-face3d-${uid}`,
    goggleRim3D: `scry-rim3d-${uid}`,
    transparentGlass: `scry-glass-${uid}`,
    bodyClip: `scry-bodyclip-${uid}`,
    floorClip: `scry-floorclip-${uid}`,
  };

  const eyeMode: 'default' | 'excited' | 'wink' | 'thinking' | 'caution' =
    state === 'excited'
      ? 'excited'
      : state === 'wink'
        ? 'wink'
        : state === 'thinking'
          ? 'thinking'
          : state === 'caution'
            ? 'caution'
            : 'default';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={label}
    >
      <defs>
        <filter id={ids.softBlur} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={ids.tinyBlur} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id={ids.glassGlow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0B351E" floodOpacity="0.22" />
        </filter>

        <radialGradient id={ids.body3D} cx="35%" cy="22%" r="74%" fx="28%" fy="16%">
          <stop offset="0%" stopColor="#A8FA68" />
          <stop offset="22%" stopColor="#5CE349" />
          <stop offset="56%" stopColor="#22BC4C" />
          <stop offset="84%" stopColor="#11873D" />
          <stop offset="100%" stopColor="#0A5E2B" />
        </radialGradient>

        <radialGradient id={ids.armL3D} cx="32%" cy="24%" r="75%">
          <stop offset="0%" stopColor="#8DF360" />
          <stop offset="38%" stopColor="#35CC4B" />
          <stop offset="80%" stopColor="#159140" />
          <stop offset="100%" stopColor="#0B632E" />
        </radialGradient>

        <radialGradient id={ids.armR3D} cx="38%" cy="22%" r="75%">
          <stop offset="0%" stopColor="#76EB55" />
          <stop offset="40%" stopColor="#29BD49" />
          <stop offset="82%" stopColor="#12853B" />
          <stop offset="100%" stopColor="#095828" />
        </radialGradient>

        <radialGradient id={ids.foot3D} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#7BE957" />
          <stop offset="35%" stopColor="#24B94B" />
          <stop offset="78%" stopColor="#11803A" />
          <stop offset="100%" stopColor="#095526" />
        </radialGradient>

        <radialGradient id={ids.face3D} cx="46%" cy="38%" r="64%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="74%" stopColor="#F7FCF8" />
          <stop offset="93%" stopColor="#E2F0E6" />
          <stop offset="100%" stopColor="#CBE2D3" />
        </radialGradient>

        <linearGradient id={ids.goggleRim3D} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#EFF7F1" />
          <stop offset="100%" stopColor="#B9D4C2" />
        </linearGradient>

        <radialGradient id={ids.transparentGlass} cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#D8FBE0" stopOpacity="0.14" />
          <stop offset="85%" stopColor="#4CD63C" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#16A34A" stopOpacity="0.28" />
        </radialGradient>

        <clipPath id={ids.bodyClip}>
          <path d="M 160 54 C 202 54 224 85 228 134 C 233 184 234 224 210 247 C 195 261 178 266 160 266 C 142 266 125 261 110 247 C 86 224 87 184 92 134 C 96 85 118 54 160 54 Z" />
        </clipPath>

        <clipPath id={ids.floorClip}>
          <rect x="24" y="280" width="272" height="36" />
        </clipPath>
      </defs>

      {renderGroundTrack && (
        <g clipPath={`url(#${ids.floorClip})`} opacity="0.75">
          <line x1="36" y1="296" x2="284" y2="296" stroke="#D6E4DA" strokeWidth="2" strokeLinecap="round" />
          <g ref={floorTicksRef}>
            <circle cx="40" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="88" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="136" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="184" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="232" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="280" cy="296" r="2.2" fill="#9BBAA4" />
            <circle cx="328" cy="296" r="2.2" fill="#9BBAA4" />
          </g>
        </g>
      )}

      {showPivots && (
        <g opacity="0.55">
          <line x1="160" y1="20" x2="160" y2="310" stroke="#7A9183" strokeWidth="1.2" strokeDasharray="4 4" />
        </g>
      )}

      <ellipse ref={shadowRef} cx="160" cy="296" rx="62" ry="12" fill="#0B351E" opacity="0.20" />

      <g ref={rootRef}>
        {/* Back Right Leg */}
        <g ref={legRRef}>
          <path
            d="M 166 238 L 166 268 C 164 281 166 291 177 295 C 192 300 212 296 212 287 C 212 280 202 275 196 266 L 195 238 Z"
            fill={`url(#${ids.foot3D})`}
            stroke="#0B351E"
            strokeWidth="5.2"
            strokeLinejoin="round"
          />
          <ellipse cx="195" cy="283" rx="7.5" ry="4.2" transform="rotate(14 195 283)" fill="#FFFFFF" opacity="0.82" />
          <circle cx="204" cy="288" r="2.2" fill="#FFFFFF" opacity="0.72" />
          {showPivots && (
            <g>
              <circle cx="182" cy="252" r="6" fill="#FFFFFF" stroke="#E06D3B" strokeWidth="2" />
              <line x1="173" y1="252" x2="191" y2="252" stroke="#E06D3B" strokeWidth="1.6" />
              <line x1="182" y1="243" x2="182" y2="261" stroke="#E06D3B" strokeWidth="1.6" />
            </g>
          )}
        </g>

        {/* Front Left Leg */}
        <g ref={legLRef}>
          <path
            d="M 125 238 L 124 266 C 118 275 108 280 108 287 C 108 296 128 300 143 295 C 154 291 156 281 154 268 L 154 238 Z"
            fill={`url(#${ids.foot3D})`}
            stroke="#0B351E"
            strokeWidth="5.2"
            strokeLinejoin="round"
          />
          <ellipse cx="125" cy="283" rx="7.5" ry="4.2" transform="rotate(-14 125 283)" fill="#FFFFFF" opacity="0.82" />
          <circle cx="116" cy="288" r="2.2" fill="#FFFFFF" opacity="0.72" />
          {showPivots && (
            <g>
              <circle cx="138" cy="252" r="6" fill="#FFFFFF" stroke="#E06D3B" strokeWidth="2" />
              <line x1="129" y1="252" x2="147" y2="252" stroke="#E06D3B" strokeWidth="1.6" />
              <line x1="138" y1="243" x2="138" y2="261" stroke="#E06D3B" strokeWidth="1.6" />
            </g>
          )}
        </g>

        {/* Back Right Arm */}
        <g ref={armRRef}>
          <path
            d="M 210 156 C 232 165 247 198 244 226 C 242 240 232 246 224 243 C 218 241 215 234 214 228 C 210 231 204 228 205 220 C 206 205 206 186 202 172 Z"
            fill={`url(#${ids.armR3D})`}
            stroke="#0B351E"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 227 177 C 234 192 235 209 233 223"
            stroke="#99F679"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity="0.52"
            filter={`url(#${ids.tinyBlur})`}
          />
          {showPivots && (
            <g>
              <circle cx="212" cy="166" r="6" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2" />
              <line x1="203" y1="166" x2="221" y2="166" stroke="#16A34A" strokeWidth="1.6" />
              <line x1="212" y1="157" x2="212" y2="175" stroke="#16A34A" strokeWidth="1.6" />
            </g>
          )}
        </g>

        {/* Main Bubbly 3D Body */}
        <g ref={bodyRef}>
          <path
            d="M 160 54 C 202 54 224 85 228 134 C 233 184 234 224 210 247 C 195 261 178 266 160 266 C 142 266 125 261 110 247 C 86 224 87 184 92 134 C 96 85 118 54 160 54 Z"
            fill={`url(#${ids.body3D})`}
          />

          <g clipPath={`url(#${ids.bodyClip})`}>
            <path
              d="M 214 96 C 226 150 225 212 204 238 C 188 256 154 262 124 252 C 146 270 194 268 216 246 C 238 220 236 162 226 112 Z"
              fill="#07441E"
              opacity="0.52"
              filter={`url(#${ids.softBlur})`}
            />
            <path
              d="M 222 142 C 226 184 223 222 202 243 C 190 254 172 259 156 260"
              fill="none"
              stroke="#85F572"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.34"
              filter={`url(#${ids.softBlur})`}
            />
            <ellipse
              cx="128"
              cy="86"
              rx="44"
              ry="32"
              transform="rotate(-24 128 86)"
              fill="#CCFF88"
              opacity="0.35"
              filter={`url(#${ids.softBlur})`}
            />
            <ellipse
              cx="126"
              cy="216"
              rx="22"
              ry="30"
              transform="rotate(-14 126 216)"
              fill="#9BF874"
              opacity="0.24"
              filter={`url(#${ids.softBlur})`}
            />
          </g>

          <ellipse cx="121" cy="81" rx="13.5" ry="7.4" transform="rotate(-36 121 81)" fill="#FFFFFF" opacity="0.92" />
          <circle cx="106" cy="97" r="3.6" fill="#FFFFFF" opacity="0.88" />

          <path
            d="M 160 54 C 202 54 224 85 228 134 C 233 184 234 224 210 247 C 195 261 178 266 160 266 C 142 266 125 261 110 247 C 86 224 87 184 92 134 C 96 85 118 54 160 54 Z"
            fill="none"
            stroke="#0B351E"
            strokeWidth="5.6"
            strokeLinejoin="round"
          />

          {/* Faceplate, Expressions & Big Round Transparent Goggles */}
          <g ref={faceRef}>
            <ellipse cx="160" cy="133" rx="47" ry="49" fill="#0D632F" opacity="0.22" filter={`url(#${ids.tinyBlur})`} />
            <ellipse cx="160" cy="131" rx="45.5" ry="48" fill={`url(#${ids.face3D})`} />
            <path d="M 122 106 C 134 86 186 86 198 106 C 184 92 136 92 122 106 Z" fill="#C2DEC9" opacity="0.65" />

            <ellipse cx="131" cy="147" rx="6" ry="3.2" fill="#82E38A" opacity="0.52" />
            <ellipse cx="189" cy="147" rx="6" ry="3.2" fill="#82E38A" opacity="0.52" />

            {eyeMode === 'default' && (
              <g ref={blinkRef}>
                <rect x="137" y="114" width="14" height="26" rx="7" fill="#0B351E" />
                <ellipse cx="141.5" cy="121" rx="3.1" ry="4.2" fill="#FFFFFF" />
                <circle cx="146" cy="132" r="1.5" fill="#FFFFFF" opacity="0.55" />
                <rect x="169" y="114" width="14" height="26" rx="7" fill="#0B351E" />
                <ellipse cx="173.5" cy="121" rx="3.1" ry="4.2" fill="#FFFFFF" />
                <circle cx="178" cy="132" r="1.5" fill="#FFFFFF" opacity="0.55" />
              </g>
            )}

            {eyeMode === 'excited' && (
              <g>
                <path d="M 134 131 C 138 117 150 117 154 131" fill="none" stroke="#0B351E" strokeWidth="5" strokeLinecap="round" />
                <path d="M 166 131 C 170 117 182 117 186 131" fill="none" stroke="#0B351E" strokeWidth="5" strokeLinecap="round" />
                <path d="M 150 144 C 155 152 165 152 170 144" fill="none" stroke="#0B351E" strokeWidth="3.6" strokeLinecap="round" />
              </g>
            )}

            {eyeMode === 'wink' && (
              <g>
                <rect x="137" y="114" width="14" height="26" rx="7" fill="#0B351E" />
                <ellipse cx="141.5" cy="121" rx="3.1" ry="4.2" fill="#FFFFFF" />
                <path d="M 167 128 C 172 120 181 120 186 128" fill="none" stroke="#0B351E" strokeWidth="4.8" strokeLinecap="round" />
                <path d="M 153 145 C 158 149 164 148 168 143" fill="none" stroke="#0B351E" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            )}

            {eyeMode === 'thinking' && (
              <g>
                <rect x="139" y="114" width="13.5" height="23" rx="6.75" fill="#0B351E" />
                <circle cx="147" cy="120" r="2.8" fill="#FFFFFF" />
                <rect x="171" y="111" width="13.5" height="25" rx="6.75" fill="#0B351E" />
                <circle cx="179" cy="117" r="2.8" fill="#FFFFFF" />
                <path d="M 135 107 L 152 109" stroke="#0B351E" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M 169 104 L 186 100" stroke="#0B351E" strokeWidth="3.4" strokeLinecap="round" />
                <circle cx="161" cy="147" r="3" fill="#0B351E" />
              </g>
            )}

            {eyeMode === 'caution' && (
              <g>
                <circle cx="144" cy="127" r="10.5" fill="#FFFFFF" stroke="#0B351E" strokeWidth="3.8" />
                <circle cx="144" cy="128" r="3.8" fill="#0B351E" />
                <circle cx="176" cy="127" r="10.5" fill="#FFFFFF" stroke="#0B351E" strokeWidth="3.8" />
                <circle cx="176" cy="128" r="3.8" fill="#0B351E" />
                <ellipse cx="160" cy="149" rx="4.5" ry="5.6" fill="#0B351E" />
              </g>
            )}

            {showGoggles && (
              <g filter={`url(#${ids.glassGlow})`}>
                <path d="M 91 126 C 96 124 100 124 104 125" stroke="#0B351E" strokeWidth="11" strokeLinecap="round" fill="none" />
                <path d="M 229 126 C 224 124 220 124 216 125" stroke="#0B351E" strokeWidth="11" strokeLinecap="round" fill="none" />
                <path d="M 93 126 C 97 124.5 100 124.5 104 125" stroke="#4CD63C" strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d="M 227 126 C 223 124.5 220 124.5 216 125" stroke="#4CD63C" strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d="M 154 123 C 158 119 162 119 166 123 L 166 130 C 162 127 158 127 154 130 Z" fill="#0B351E" />

                <g>
                  <circle cx="131" cy="126" r="21.5" fill={`url(#${ids.transparentGlass})`} />
                  <path d="M 116 118 C 119 111 127 109 134 111" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" opacity="0.92" />
                  <circle cx="116" cy="126" r="2" fill="#FFFFFF" opacity="0.86" />
                  <path d="M 137 141 C 142 139 145 135 146 131" fill="none" stroke="#B4FC8E" strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
                  <path
                    fillRule="evenodd"
                    d="M 131 98 A 28 28 0 1 0 131 154 A 28 28 0 1 0 131 98 Z M 131 105 A 21 21 0 1 1 131 147 A 21 21 0 1 1 131 105 Z"
                    fill={`url(#${ids.goggleRim3D})`}
                  />
                  <circle cx="131" cy="126" r="28" fill="none" stroke="#0B351E" strokeWidth="4" />
                  <circle cx="131" cy="126" r="21" fill="none" stroke="#0B351E" strokeWidth="2.2" />
                  <path d="M 112 109 C 118 102 128 100 138 102" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
                </g>

                <g>
                  <circle cx="189" cy="126" r="21.5" fill={`url(#${ids.transparentGlass})`} />
                  <path d="M 174 118 C 177 111 185 109 192 111" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" opacity="0.92" />
                  <circle cx="174" cy="126" r="2" fill="#FFFFFF" opacity="0.86" />
                  <path d="M 195 141 C 200 139 203 135 204 131" fill="none" stroke="#B4FC8E" strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
                  <path
                    fillRule="evenodd"
                    d="M 189 98 A 28 28 0 1 0 189 154 A 28 28 0 1 0 189 98 Z M 189 105 A 21 21 0 1 1 189 147 A 21 21 0 1 1 189 105 Z"
                    fill={`url(#${ids.goggleRim3D})`}
                  />
                  <circle cx="189" cy="126" r="28" fill="none" stroke="#0B351E" strokeWidth="4" />
                  <circle cx="189" cy="126" r="21" fill="none" stroke="#0B351E" strokeWidth="2.2" />
                  <path d="M 170 109 C 176 102 186 100 196 102" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
                </g>

                <circle cx="103" cy="126" r="3" fill="#4CD63C" stroke="#0B351E" strokeWidth="1.6" />
                <circle cx="217" cy="126" r="3" fill="#4CD63C" stroke="#0B351E" strokeWidth="1.6" />
              </g>
            )}
          </g>

          {state === 'excited' && (
            <g ref={sparklesRef}>
              <polygon points="84,60 88,68 96,72 88,76 84,84 80,76 72,72 80,68" fill="#4CD63C" />
              <polygon points="236,54 239,61 246,64 239,67 236,74 233,67 226,64 233,61" fill="#16A34A" />
              <polygon points="160,18 163,25 170,28 163,31 160,38 157,31 150,28 157,25" fill="#4CD63C" />
            </g>
          )}

          {state === 'verified' && (
            <g ref={badgeRef}>
              <rect x="220" y="114" width="40" height="40" rx="11" fill="#FFFFFF" stroke="#0B351E" strokeWidth="3.8" />
              <polygon points="240,121 251,134 240,147 229,134" fill="#4CD63C" />
              <path d="M 235 134 L 239 138 L 246 130" fill="none" stroke="#0B351E" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}

          {state === 'thinking' && (
            <g>
              <polygon points="228,88 232,92 228,96 224,92" fill="#16A34A" />
              <polygon points="241,73 246,78 241,83 236,78" fill="#4CD63C" />
              <polygon points="256,56 263,63 256,70 249,63" fill="#0B351E" />
            </g>
          )}

          {state === 'caution' && (
            <g>
              <polygon points="160,10 177,27 160,44 143,27" fill="#FDF6E7" stroke="#B87D1E" strokeWidth="3.4" />
              <line x1="160" y1="19" x2="160" y2="28" stroke="#B87D1E" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="160" cy="34.5" r="2.2" fill="#B87D1E" />
            </g>
          )}

          {showPivots && (
            <g>
              <circle cx="160" cy="184" r="7" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.2" />
              <line x1="149" y1="184" x2="171" y2="184" stroke="#2563EB" strokeWidth="1.8" />
              <line x1="160" y1="173" x2="160" y2="195" stroke="#2563EB" strokeWidth="1.8" />
            </g>
          )}
        </g>

        {/* Front Left Arm */}
        <g ref={armLRef}>
          <path
            d="M 110 156 C 88 165 73 198 76 226 C 78 240 88 246 96 243 C 102 241 105 234 106 228 C 110 231 116 228 115 220 C 114 205 114 186 118 172 Z"
            fill={`url(#${ids.armL3D})`}
            stroke="#0B351E"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 92 176 C 85 191 84 208 86 222"
            stroke="#B6FA87"
            strokeWidth="4.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.72"
            filter={`url(#${ids.tinyBlur})`}
          />
          {showPivots && (
            <g>
              <circle cx="108" cy="166" r="6" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2" />
              <line x1="99" y1="166" x2="117" y2="166" stroke="#16A34A" strokeWidth="1.6" />
              <line x1="108" y1="157" x2="108" y2="175" stroke="#16A34A" strokeWidth="1.6" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
