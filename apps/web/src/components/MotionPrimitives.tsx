'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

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
 * Masked editorial line-by-line Rise-In text animation.
 * Each line slides smoothly upward out of a clean horizontal clip mask.
 */
export function RiseInText({
  lines,
  immediate = false,
  baseDelay = 0,
  stagger = 110,
  className = '',
  lineClassNames = [],
}: {
  lines: string[];
  immediate?: boolean;
  baseDelay?: number;
  stagger?: number;
  className?: string;
  lineClassNames?: string[];
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }

    if (immediate) {
      const raf = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(raf);
    }

    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: '60px 0px 60px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate]);

  return (
    <span ref={ref} className={`inline-block ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <span
            style={{
              transitionDelay: `${baseDelay + i * stagger}ms`,
            }}
            className={`block transition-all duration-[760ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              shown ? 'translate-y-0 opacity-100' : 'translate-y-[110%] opacity-0'
            } ${lineClassNames[i] || ''}`}
          >
            {line}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Smooth Write-In (typewriter) reveal with a restrained emerald caret
 * that disappears cleanly once typing completes. Zero layout shift.
 */
export function WriteInText({
  text,
  immediate = false,
  speedMs = 26,
  delayMs = 0,
  className = '',
  cursorClassName = 'bg-[#16A34A]',
}: {
  text: string;
  immediate?: boolean;
  speedMs?: number;
  delayMs?: number;
  className?: string;
  cursorClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setStarted(true);
      setCount(text.length);
      setDone(true);
      return;
    }

    if (immediate) {
      const t = setTimeout(() => setStarted(true), delayMs);
      return () => clearTimeout(t);
    }

    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          timer = setTimeout(() => setStarted(true), delayMs);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '60px 0px 60px 0px' }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [immediate, delayMs, text.length]);

  useEffect(() => {
    if (!started) return;
    if (count >= text.length) {
      const doneTimer = setTimeout(() => setDone(true), 420);
      return () => clearTimeout(doneTimer);
    }
    const step = setTimeout(() => {
      setCount((c) => c + 1);
    }, speedMs);
    return () => clearTimeout(step);
  }, [started, count, text.length, speedMs]);

  return (
    <span
      ref={ref}
      aria-label={text}
      className={`inline-grid align-baseline whitespace-nowrap ${className}`}
    >
      {/* Invisible full text occupies exact same grid cell so typing stays on one line with zero shift */}
      <span
        className="col-start-1 row-start-1 invisible select-none whitespace-nowrap"
        aria-hidden="true"
      >
        {text}
      </span>
      <span
        className="col-start-1 row-start-1 inline-flex items-center whitespace-nowrap"
        aria-hidden="true"
      >
        <span>{text.slice(0, count)}</span>
        {started && !done && (
          <span
            className={`ml-[2px] inline-block h-[0.92em] w-[1.8px] shrink-0 animate-pulse ${cursorClassName}`}
          />
        )}
      </span>
    </span>
  );
}

/**
 * Per-pixel gradual dissolve at the top sticky navbar edge across every Scry page.
 * Content below y = fadeEnd stays 100% opaque; only the exact pixels scrolling
 * upward into the sticky navbar (fadeEnd -> topZero) fade smoothly to 0 opacity.
 */
export function NavScrollFadeController({
  topZero = 24,
  fadeEnd = 96,
  selector,
}: {
  topZero?: number;
  fadeEnd?: number;
  selector?: string;
} = {}) {
  const pathname = usePathname();

  useEffect(() => {
    let rafId = 0;

    const getTargets = (): HTMLElement[] => {
      if (selector) {
        return Array.from(document.querySelectorAll<HTMLElement>(selector));
      }
      const explicit = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-fade]'));
      if (explicit.length > 0) return explicit;
      return Array.from(document.querySelectorAll<HTMLElement>('main'));
    };

    const update = () => {
      const nodes = getTargets();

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
      getTargets().forEach((node) => {
        node.style.maskImage = '';
        node.style.webkitMaskImage = '';
      });
    };
  }, [pathname, topZero, fadeEnd, selector]);

  return null;
}
