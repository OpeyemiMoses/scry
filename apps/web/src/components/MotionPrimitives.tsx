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
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Smoothly fades any [data-nav-fade] element toward opacity 0 as it scrolls
 * upward into the sticky transparent navigation bar zone (0..92px).
 */
export function NavScrollFadeController() {
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const nodes = document.querySelectorAll<HTMLElement>('[data-nav-fade]');
      const fadeStart = 112; // starts gently fading below the sticky nav
      const fadeEnd = 36; // reaches 0 opacity cleanly inside the sticky nav

      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        // Only fade as the top of the content block rises into the navbar zone
        if (rect.top >= fadeStart) {
          if (node.style.opacity !== '') {
            node.style.opacity = '';
          }
        } else if (rect.top <= fadeEnd) {
          node.style.opacity = '0';
        } else {
          const ratio = (rect.top - fadeEnd) / (fadeStart - fadeEnd);
          node.style.opacity = Math.max(0, Math.min(1, ratio)).toFixed(3);
        }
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
