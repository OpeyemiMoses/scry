'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Smooth entrance glide as sections and cards enter the viewport.
 */
export function RevealOnScroll({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Per-pixel gradual dissolve at the top sticky transparent navbar edge.
 * Content below y = 96px stays 100% opaque; only the exact pixels scrolling
 * upward into the sticky navbar (96px -> 24px) fade smoothly to 0 opacity.
 */
export function NavScrollFadeController() {
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const nodes = document.querySelectorAll<HTMLElement>('[data-nav-fade]');
      const topZero = 24;
      const fadeEnd = 96;

      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();

        if (rect.top >= fadeEnd) {
          if (node.style.maskImage) {
            node.style.maskImage = '';
            node.style.webkitMaskImage = '';
          }
          return;
        }

        if (rect.bottom <= topZero) {
          const hiddenMask = 'linear-gradient(to bottom, transparent 0%, transparent 100%)';
          node.style.maskImage = hiddenMask;
          node.style.webkitMaskImage = hiddenMask;
          return;
        }

        const stop0 = Math.max(0, Math.round(topZero - rect.top));
        const stop1 = Math.max(stop0 + 1, Math.round(fadeEnd - rect.top));
        const mask = `linear-gradient(to bottom, transparent ${stop0}px, black ${stop1}px)`;
        node.style.maskImage = mask;
        node.style.webkitMaskImage = mask;
      });
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return null;
}
