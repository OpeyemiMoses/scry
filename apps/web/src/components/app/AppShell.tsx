'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Target,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ScryLogo } from '@scry/ui';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { useScryTheme } from '@/components/providers/ThemeProvider';
import { ScryButton } from '@/components/ScryButton';
import { SkeletonSidebar } from '@/components/ScrySkeleton';
import { shortHash } from '@/lib/api';

interface NavGroup {
  label: string;
  items: Array<{
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const APP_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', href: '/app', icon: LayoutDashboard },
      { label: 'Research', href: '/app/research', icon: FlaskConical },
      { label: 'Analyst Council', href: '/app/council', icon: Users },
      { label: 'My Dossiers', href: '/app/dossiers', icon: FileText },
      { label: 'Forecasts', href: '/app/forecasts', icon: Target },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'Markets', href: '/app/markets', icon: LineChart },
      { label: 'Discover', href: '/app/discover', icon: Compass },
      { label: 'Watchlists', href: '/app/watchlists', icon: Star },
      { label: 'Alerts', href: '/app/monitoring', icon: Activity },
      { label: 'Bookmarks', href: '/app/bookmarks', icon: Bookmark },
      { label: 'Following', href: '/app/following', icon: UserCheck },
    ],
  },
  {
    label: 'Profile & Network',
    items: [
      { label: 'Track Record', href: '/app/reputation', icon: Award },
      { label: 'My Analysts', href: '/app/analysts', icon: BookOpen },
      { label: 'Bounties & Plans', href: '/app/economy', icon: Coins },
      { label: 'Organization', href: '/app/organization', icon: Building2 },
      { label: 'Notifications', href: '/app/notifications', icon: Bell },
      { label: 'Settings', href: '/app/settings', icon: Settings },
    ],
  },
];

export function AppShell({
  children,
  title,
  subtitle,
  action,
  loadingSidebar = false,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  loadingSidebar?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading, walletAddress, openAuthModal, logout } = useScryAuth();
  const { isDark } = useScryTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const showSidebarSkeleton = loadingSidebar || authLoading;

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/app/markets?q=${encodeURIComponent(q)}`);
  };

  const displayIdentity =
    user?.profile?.displayName ||
    user?.displayName ||
    user?.email ||
    (walletAddress ? shortHash(walletAddress, 4, 4) : null);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#122119]">
      {/* Clean Pure-White Top Application Bar */}
      <header className="sticky top-0 z-30 border-b border-[#ECEFEF] bg-white/95 backdrop-blur-md">
        <div className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#0D3B22] hover:bg-[#F5F6F5] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/" className="inline-flex items-center">
              <ScryLogo variant="lockup" theme={isDark ? 'dark' : 'light'} height={28} />
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full bg-[#F3F8F4] px-3 py-1 text-[11.5px] font-medium text-[#15803D] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4CD63C]" />
              Live Network
            </span>
          </div>

          {/* Quick Asset Search */}
          <form onSubmit={handleSearch} className="hidden max-w-[420px] flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8F83]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets, tokens, or market symbols..."
                className="h-10 w-full rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] pl-10 pr-4 text-[13px] text-[#122119] placeholder:text-[#7B8F83] transition-all focus:border-[#16A34A] focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            <ScryButton
              href="/app/research/new"
              variant="primary"
              size="sm"
              className="hidden rounded-[14px] sm:inline-flex"
            >
              <Plus className="h-4 w-4" />
              <span>New Inquiry</span>
            </ScryButton>

            {user || walletAddress ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/app/settings"
                  className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#E6EAE7] bg-white px-3 text-[12.5px] font-semibold text-[#0D3B22] transition-colors hover:border-[#16A34A]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                  <span className="max-w-[120px] truncate">{displayIdentity}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[#5A7063] transition-colors hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('wallet')}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#E6EAE7] bg-white px-3.5 text-[13px] font-semibold text-[#0D3B22] transition-colors hover:border-[#16A34A] hover:bg-[#F8F9F8]"
              >
                <Wallet className="h-4 w-4 text-[#16A34A]" />
                <span>Connect</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-68px)]">
        {/* Clean Pure-White Sticky Collapsible Sidebar (stays locked while page scrolls) */}
        <aside
          className={`hidden shrink-0 flex-col border-r border-[#ECEFEF] bg-white transition-all duration-300 ease-out lg:sticky lg:top-[68px] lg:flex lg:h-[calc(100vh-68px)] lg:self-start ${
            collapsed ? 'w-[74px]' : 'w-[244px]'
          }`}
        >
          <div className="flex items-center justify-between px-3.5 pt-3.5">
            {!collapsed && (
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8F83]">
                Navigation
              </span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5A7063] hover:bg-[#F5F6F5] hover:text-[#0D3B22]"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          {showSidebarSkeleton ? (
            <SkeletonSidebar collapsed={collapsed} />
          ) : (
            <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
              {APP_NAV_GROUPS.map((group) => {
                const isGroupCollapsed = Boolean(collapsedGroups[group.label]);
                return (
                  <div key={group.label}>
                    {!collapsed && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.label)}
                        aria-expanded={!isGroupCollapsed}
                        className="mb-1.5 flex w-full items-center justify-between rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[#7B8F83] transition-colors hover:bg-[#F7F8F7] hover:text-[#0D3B22] cursor-pointer"
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                          }`}
                        />
                      </button>
                    )}
                    {(collapsed || !isGroupCollapsed) && (
                      <ul className="space-y-0.5">
                        {group.items.map((item) => {
                          const active =
                            item.href === '/app'
                              ? pathname === '/app'
                              : pathname === item.href || pathname.startsWith(`${item.href}/`);
                          const Icon = item.icon;
                          return (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                title={collapsed ? item.label : undefined}
                                className={`flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-[13.5px] font-medium transition-all duration-200 ${
                                  active
                                    ? 'bg-[#EAF8EE] font-semibold text-[#0D3B22]'
                                    : 'text-[#4A6355] hover:bg-[#F7F8F7] hover:text-[#0D3B22]'
                                }`}
                              >
                                <Icon
                                  className={`h-4 w-4 shrink-0 ${
                                    active ? 'text-[#16A34A]' : 'text-[#738B7D]'
                                  }`}
                                />
                                {!collapsed && <span className="truncate">{item.label}</span>}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </nav>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 top-[68px] z-40 bg-[#092416]/40 lg:hidden" onClick={() => setMobileOpen(false)}>
            <nav
              className="h-full w-[264px] overflow-y-auto border-r border-[#ECEFEF] bg-white p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-4">
                {APP_NAV_GROUPS.map((group) => {
                  const isGroupCollapsed = Boolean(collapsedGroups[group.label]);
                  return (
                    <div key={group.label}>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.label)}
                        aria-expanded={!isGroupCollapsed}
                        className="mb-1.5 flex w-full items-center justify-between rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[#7B8F83]"
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isGroupCollapsed ? '-rotate-90' : 'rotate-0'
                          }`}
                        />
                      </button>
                      {!isGroupCollapsed && (
                        <ul className="space-y-1">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const active = pathname === item.href;
                            return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  onClick={() => setMobileOpen(false)}
                                  className={`flex items-center gap-3 rounded-[12px] px-3 py-2 text-[13.5px] font-medium ${
                                    active ? 'bg-[#EAF8EE] font-semibold text-[#0D3B22]' : 'text-[#4A6355]'
                                  }`}
                                >
                                  <Icon className="h-4 w-4 text-[#16A34A]" />
                                  <span>{item.label}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
          <div className="mx-auto max-w-[1220px] space-y-6">
            {(title || action) && (
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#ECEFEF] pb-5">
                <div>
                  {title && (
                    <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#0D3B22] sm:text-[28px]">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-[14px] text-[#556B5E]">{subtitle}</p>
                  )}
                </div>
                {action && <div className="flex flex-wrap items-center gap-4">{action}</div>}
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
