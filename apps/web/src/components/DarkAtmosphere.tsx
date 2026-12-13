'use client';

import { useEffect, useRef } from 'react';
import { useScryTheme } from './providers/ThemeProvider';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  hue: 'lime' | 'emerald' | 'mint';
}

/**
 * Renders subtle ambient floating particles and a silky soft cursor illumination
 * spotlight exclusively when Scry Dark Mode is active.
 */
export function DarkAtmosphere() {
  const { isDark } = useScryTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDark) return;
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    if (!canvas || !glow) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = Math.min(54, Math.max(28, Math.floor((width * height) / 28000)));
    const hues: Array<Particle['hue']> = ['lime', 'emerald', 'mint'];
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(0.12 + Math.random() * 0.26),
      r: 1.0 + Math.random() * 1.9,
      alpha: 0.16 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
      hue: hues[i % hues.length]!,
    }));

    // Smooth lerped mouse coordinates for soft illumination light
    let targetX = width * 0.5;
    let targetY = height * 0.35;
    let curX = targetX;
    let curY = targetY;
    let pointerActive = false;

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      pointerActive = true;
      glow.style.opacity = '1';
    };

    const onPointerLeave = () => {
      pointerActive = false;
      glow.style.opacity = '0';
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    let rafId = 0;
    let hidden = false;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (ts: number) => {
      if (!hidden) {
        // Silky ease toward live pointer position
        curX += (targetX - curX) * 0.12;
        curY += (targetY - curY) * 0.12;

        if (pointerActive) {
          glow.style.background = `radial-gradient(520px circle at ${curX.toFixed(1)}px ${curY.toFixed(1)}px, rgba(76, 214, 60, 0.13), rgba(22, 163, 74, 0.055) 38%, transparent 72%), radial-gradient(150px circle at ${curX.toFixed(1)}px ${curY.toFixed(1)}px, rgba(200, 248, 178, 0.11), transparent 70%)`;
        }

        ctx.clearRect(0, 0, width, height);
        const t = ts / 1000;

        for (const p of particles) {
          if (!prefersReduced) {
            p.x += p.vx + Math.sin(t * 0.55 + p.phase) * 0.14;
            p.y += p.vy;
            if (p.y < -12) {
              p.y = height + 12;
              p.x = Math.random() * width;
            }
            if (p.x < -12) p.x = width + 12;
            if (p.x > width + 12) p.x = -12;
          }

          // Brighten particles gently when illuminated by the cursor light
          const dx = p.x - curX;
          const dy = p.y - curY;
          const dist = Math.hypot(dx, dy);
          const boost = pointerActive && dist < 240 ? (1 - dist / 240) * 0.45 : 0;
          const twinkle = 0.78 + Math.sin(t * 1.4 + p.phase) * 0.22;
          const finalAlpha = Math.min(0.85, (p.alpha + boost) * twinkle);

          const rgb =
            p.hue === 'lime'
              ? '105, 230, 76'
              : p.hue === 'emerald'
                ? '34, 197, 94'
                : '214, 248, 224';

          // Soft ambient halo
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.8);
          grad.addColorStop(0, `rgba(${rgb}, ${finalAlpha.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(${rgb}, ${(finalAlpha * 0.35).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isDark]);

  if (!isDark) return null;

  return (
    <>
      {/* Floating ambient particles layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[15]"
      />
      {/* Soft cursor illumination spotlight */}
      <div
        ref={glowRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 z-[16] transition-opacity duration-500"
      />
    </>
  );
}
