'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Compass,
  FileText,
  Menu,
  Scale,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { ScryButton } from '@/components/ScryButton';
import { NavScrollFadeController } from '@/components/MotionPrimitives';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';
import { ThemeToggleButton, useScryTheme } from '@/components/providers/ThemeProvider';

export interface DocsTocItem {
  id: string;
  label: string;
}

export interface DocsNavPage {
  href: string;
  title: string;
  shortTitle: string;
  description: string;
  group: 'Start Here' | 'Trust & Policies';
  icon: typeof BookOpen;
}

export const DOCS_PAGES: DocsNavPage[] = [
  {
    href: '/docs',
    title: 'Docs',
    shortTitle: 'Docs',
    description: 'How Scry works from start to finish.',
    group: 'Start Here',
    icon: BookOpen,
  },
  {
    href: '/guide',
    title: 'How to Use',
    shortTitle: 'How to Use',
    description: 'Step-by-step guide to researching, publishing, and tracking.',
    group: 'Start Here',
    icon: Compass,
  },
  {
    href: '/privacy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy Policy',
    description: 'What stays private, what becomes public, and how your account is protected.',
    group: 'Trust & Policies',
    icon: ShieldCheck,
  },
  {
    href: '/terms',
    title: 'Terms of Use',
    shortTitle: 'Terms of Use',
    description: 'Clear, fair rules for publishing research and using Scry.',
    group: 'Trust & Policies',
    icon: Scale,
  },
  {
    href: '/disclaimers',
    title: 'Disclaimers',
    shortTitle: 'Disclaimers',
    description: 'Important notes on financial risk, live market data, and analyst opinions.',
    group: 'Trust & Policies',
    icon: ShieldAlert,
  },
];

const NAV_GROUPS: Array<'Start Here' | 'Trust & Policies'> = ['Start Here', 'Trust & Policies'];

export function DocsShell({
  sectionLabel,
  title,
  summary,
  readTime,
  updatedAt = 'December 13, 2026',
  toc,
  children,
}: {
  sectionLabel: string;
  title: string;
  summary: string;
  readTime: string;
  updatedAt?: string;
  toc: DocsTocItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { isDark } = useScryTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(toc[0]?.id ?? '');

  const normalizedPath = pathname === '/documentation' ? '/docs' : pathname;
  const currentIndex = DOCS_PAGES.findIndex((p) => p.href === normalizedPath);
  const prevPage = currentIndex > 0 ? DOCS_PAGES[currentIndex - 1] : null;
  const nextPage =
    currentIndex >= 0 && currentIndex < DOCS_PAGES.length - 1 ? DOCS_PAGES[currentIndex + 1] : null;

  useEffect(() => {
    if (toc.length === 0) return;

    const handleScroll = () => {
      let current = toc[0]?.id ?? '';
      for (const item of toc) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 135) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [toc]);

  return (
    <div className="min-h-screen bg-white text-[#122119]">
      <NavScrollFadeController topZero={68} fadeEnd={114} selector="[data-docs-nav-fade]" />
      {/* Sticky Crisp Docs Header */}
      <header className="sticky top-0 z-40 border-b border-[#ECEFEF] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle guide navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EAE7] text-[#0D3B22] transition-colors hover:bg-[#F7F8F7] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link href="/" className="inline-flex items-center">
              <ScryLogo variant="lockup" theme={isDark ? 'dark' : 'light'} height={28} />
            </Link>
            <span className="hidden h-5 w-px bg-[#E6EAE7] sm:inline-block" />
            <Link
              href="/docs"
              className="hidden items-center gap-1.5 rounded-lg bg-[#F5F9F5] px-2.5 py-1 text-[12px] font-semibold text-[#15803D] sm:inline-flex"
            >
              <FileText className="h-3.5 w-3.5" />
              Help &amp; Docs
            </Link>
          </div>

          <nav aria-label="Quick docs links" className="hidden items-center gap-6 md:flex">
            {DOCS_PAGES.map((item) => {
              const active = normalizedPath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-active={active ? 'true' : 'false'}
                  className={`scry-underline-draw py-1 text-[13.5px] font-medium transition-colors ${
                    active ? 'text-[#15803D]' : 'text-[#4A6355] hover:text-[#0D3B22]'
                  }`}
                >
                  {item.shortTitle}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="scry-underline-draw hidden py-1 text-[13px] font-medium text-[#556B5E] transition-colors hover:text-[#0D3B22] sm:inline-block"
            >
              Home
            </Link>
            <ThemeToggleButton />
            <ScryButton href="/app" variant="primary" size="sm" className="rounded-[12px] px-4">
              Open App
            </ScryButton>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0D1A12]/45 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-[285px] max-w-[85vw] flex-col border-r border-[#ECEFEF] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#F0F2F1]">
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                <ScryLogo variant="lockup" theme={isDark ? 'dark' : 'light'} height={26} />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#556B5E] hover:bg-[#F5F6F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 flex-1 space-y-6 overflow-y-auto">
              {NAV_GROUPS.map((group) => (
                <div key={group}>
                  <div className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-[#6B7F73]">
                    {group}
                  </div>
                  <div className="mt-2 space-y-1">
                    {DOCS_PAGES.filter((p) => p.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = normalizedPath === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
                            active
                              ? 'bg-[#EAF8EE] text-[#0D3B22]'
                              : 'text-[#4A6355] hover:bg-[#F7F8F7] hover:text-[#0D3B22]'
                          }`}
                        >
                          <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#16A34A]' : 'text-[#6B7F73]'}`} />
                          {item.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-[#F0F2F1] pt-4">
              <CoinGeckoAttribution variant={isDark ? 'dark' : 'light'} />
            </div>
          </aside>
        </div>
      )}

      {/* Main 3-Column Editorial Docs Layout */}
      <div className="mx-auto flex w-full max-w-[1380px] items-start gap-8 px-4 sm:px-6 lg:px-8">
        {/* Left Sticky Sidebar */}
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-[248px] shrink-0 flex-col justify-between overflow-y-auto border-r border-[#ECEFEF] py-8 pr-5 lg:flex">
          <nav aria-label="Documentation sections" className="space-y-7">
            {NAV_GROUPS.map((group) => (
              <div key={group}>
                <div className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7F73]">
                  {group}
                </div>
                <ul className="mt-2.5 space-y-1">
                  {DOCS_PAGES.filter((p) => p.group === group).map((item) => {
                    const Icon = item.icon;
                    const active = normalizedPath === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] transition-colors ${
                            active
                              ? 'bg-[#EAF8EE] font-semibold text-[#0D3B22]'
                              : 'font-medium text-[#4A6355] hover:bg-[#F7F8F7] hover:text-[#0D3B22]'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              active ? 'text-[#16A34A]' : 'text-[#7B8F83] group-hover:text-[#0D3B22]'
                            }`}
                          />
                          <span>{item.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="mt-8 space-y-4 border-t border-[#F0F2F1] pt-5">
            <div className="rounded-2xl border border-[#E6EAE7] bg-[#F8F9F8] p-4">
              <div className="text-[13px] font-semibold text-[#0D3B22]">Ready to try Scry?</div>
              <p className="mt-1 text-[12.5px] leading-[1.55] text-[#556B5E]">
                Browse live markets as a guest or sign in to run your first research dossier.
              </p>
              <Link
                href="/app"
                className="scry-underline-draw mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#15803D]"
              >
                Open Scry App
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <CoinGeckoAttribution variant={isDark ? 'dark' : 'light'} />
          </div>
        </aside>

        {/* Center Article Canvas */}
        <main data-docs-nav-fade className="min-w-0 flex-1 py-9 sm:py-12 lg:px-4">
          <article className="mx-auto max-w-[740px]">
            {/* Breadcrumb & Meta */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6B7F73]">
                <Link href="/docs" className="hover:text-[#0D3B22]">
                  Help &amp; Docs
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="font-semibold text-[#15803D]">{sectionLabel}</span>
              </div>
              <div className="flex items-center gap-3 text-[12px] text-[#6B7F73]">
                <span>{readTime}</span>
                <span aria-hidden="true">·</span>
                <span>Updated {updatedAt}</span>
              </div>
            </div>

            {/* Page Title & Summary */}
            <header className="mt-4 border-b border-[#ECEFEF] pb-8">
              <h1 className="text-[clamp(30px,4.2vw,42px)] font-semibold leading-[1.12] tracking-[-0.03em] text-[#0D3B22]">
                {title}
              </h1>
              <p className="mt-4 text-[16.5px] leading-[1.7] text-[#4A6355]">{summary}</p>
            </header>

            {/* Mobile Quick Jump Pills */}
            {toc.length > 0 && (
              <div className="mt-6 rounded-2xl border border-[#ECEFEF] bg-[#F8F9F8] p-4 xl:hidden">
                <div className="text-[11px] font-semibold uppercase tracking-[0.11em] text-[#6B7F73]">
                  On this page
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="text-[13px] font-medium text-[#395345] hover:text-[#15803D]"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Main Prose Body */}
            <div className="mt-9 space-y-12">{children}</div>

            {/* Previous / Next Pagination */}
            <nav
              aria-label="Guide pagination"
              className="mt-16 grid grid-cols-1 gap-4 border-t border-[#ECEFEF] pt-8 sm:grid-cols-2"
            >
              {prevPage ? (
                <Link
                  href={prevPage.href}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E6EAE7] bg-white p-5 transition-all hover:border-[#B9DFC4] hover:bg-[#F8FCF9]"
                >
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7F73]">
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                    Previous
                  </div>
                  <div className="mt-2 text-[15.5px] font-semibold text-[#0D3B22]">
                    {prevPage.title}
                  </div>
                  <p className="mt-1 text-[13px] text-[#556B5E]">{prevPage.description}</p>
                </Link>
              ) : (
                <div />
              )}

              {nextPage && (
                <Link
                  href={nextPage.href}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E6EAE7] bg-white p-5 text-left transition-all hover:border-[#B9DFC4] hover:bg-[#F8FCF9] sm:items-end sm:text-right"
                >
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7F73]">
                    Next
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <div className="mt-2 text-[15.5px] font-semibold text-[#0D3B22]">
                    {nextPage.title}
                  </div>
                  <p className="mt-1 text-[13px] text-[#556B5E]">{nextPage.description}</p>
                </Link>
              )}
            </nav>
          </article>
        </main>

        {/* Right Sticky On-This-Page Outline */}
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-[224px] shrink-0 overflow-y-auto py-10 pl-3 xl:block">
          {toc.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7F73]">
                On this page
              </div>
              <ul className="mt-3.5 space-y-2 border-l border-[#ECEFEF]">
                {toc.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id} className="-ml-px">
                      <a
                        href={`#${item.id}`}
                        className={`block border-l-2 py-1 pl-3.5 text-[13px] leading-[1.45] transition-colors ${
                          isActive
                            ? 'border-[#16A34A] font-semibold text-[#0D3B22]'
                            : 'border-transparent text-[#556B5E] hover:border-[#B9DFC4] hover:text-[#0D3B22]'
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ============================================================
   Reusable Editorial Building Blocks for Help & Docs Pages
   ============================================================ */

export function DocsSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4">
      <h2 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#0D3B22]">
        {title}
      </h2>
      <div className="space-y-4 text-[15.5px] leading-[1.78] text-[#395345]">{children}</div>
    </section>
  );
}

export function DocsCallout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'highlight';
  title: string;
  children: ReactNode;
}) {
  const styles =
    tone === 'warning'
      ? 'border-[#E7D4AF] bg-[#FDF6E7] text-[#6B4B14]'
      : tone === 'highlight'
      ? 'border-[#C6E8CF] bg-[#EAF8EE] text-[#0D3B22]'
      : 'border-[#E6EAE7] bg-[#F8F9F8] text-[#2C4638]';

  return (
    <div className={`rounded-2xl border p-5 ${styles}`}>
      <div className="text-[14px] font-semibold">{title}</div>
      <div className="mt-1.5 text-[14.5px] leading-[1.68] opacity-95">{children}</div>
    </div>
  );
}

export function DocsStepList({
  steps,
}: {
  steps: Array<{ title: string; body: string }>;
}) {
  return (
    <ol className="space-y-4">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="flex items-start gap-4 rounded-2xl border border-[#ECEFEF] bg-[#F8F9F8] p-5"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-[13px] font-semibold text-white">
            {index + 1}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="text-[15.5px] font-semibold text-[#0D3B22]">{step.title}</h3>
            <p className="text-[14.5px] leading-[1.68] text-[#4A6355]">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DocsCardGrid({
  items,
}: {
  items: Array<{ title: string; body: string }>;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-2xl border border-[#ECEFEF] bg-white p-5"
        >
          <h3 className="text-[15px] font-semibold text-[#0D3B22]">{item.title}</h3>
          <p className="mt-1.5 text-[14px] leading-[1.65] text-[#556B5E]">{item.body}</p>
        </div>
      ))}
    </div>
  );
}
