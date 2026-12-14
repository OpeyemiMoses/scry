'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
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
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ScryLogo, ScryMascot } from '@scry/ui';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { useScryTheme } from '@/components/providers/ThemeProvider';
import { ScryButton } from '@/components/ScryButton';
import { NavScrollFadeController } from '@/components/MotionPrimitives';
import { SkeletonBlock, SkeletonSidebar } from '@/components/ScrySkeleton';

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
      { label: 'Rankings', href: '/app/rankings', icon: Trophy },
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

// Only show the side nav skeleton on the initial entry into the app, never again on subsequent tab switches
let sidebarLoadedOnce = false;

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
  const {
    firstName,
    email,
    ready,
    authenticated,
    guestMode,
    enterGuestMode,
    loading: authLoading,
    syncError,
    loginWithPrivy,
    logout,
  } = useScryAuth();
  const { isDark } = useScryTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [hoveredTip, setHoveredTip] = useState<{ label: string; top: number; left: number } | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [hasLoadedSidebar, setHasLoadedSidebar] = useState(sidebarLoadedOnce);

  useEffect(() => {
    if (!hasLoadedSidebar && ready && !authLoading && !loadingSidebar) {
      sidebarLoadedOnce = true;
      setHasLoadedSidebar(true);
    }
  }, [hasLoadedSidebar, ready, authLoading, loadingSidebar]);

  const showSidebarSkeleton = !hasLoadedSidebar && (loadingSidebar || authLoading);

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const showCollapsedTip = (el: HTMLElement, label: string) => {
    if (!collapsed) return;
    const rect = el.getBoundingClientRect();
    setHoveredTip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideCollapsedTip = () => setHoveredTip(null);

  useEffect(() => {
    if (!collapsed) setHoveredTip(null);
  }, [collapsed]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/app/markets?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setMobileOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  // Loading state while Privy initializes session state
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-12">
        <div className="w-full max-w-[440px] rounded-[28px] border border-[#E6EAE7] bg-white p-8 shadow-[0_20px_60px_rgba(13,59,34,0.06)]">
          <div className="flex flex-col items-center space-y-5">
            <SkeletonBlock className="h-8 w-28 rounded-xl" />
            <SkeletonBlock className="h-24 w-24 rounded-full" />
            <SkeletonBlock className="h-7 w-52" />
            <SkeletonBlock className="h-4 w-72" />
            <SkeletonBlock className="h-12 w-full rounded-[16px]" />
          </div>
        </div>
      </div>
    );
  }

  // Focused Privy Login Screen when user clicks "Open App" while unauthenticated and not in guest mode
  if (!authenticated && !guestMode) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFAFA] px-4 py-12 text-[#122119]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-[540px] -translate-x-1/2 rounded-full bg-[#4CD63C]/10 blur-3xl"
        />

        <div className="relative w-full max-w-[440px]">
          <div className="mb-8 flex justify-center">
            <Link href="/" className="inline-flex items-center">
              <ScryLogo variant="lockup" theme={isDark ? 'dark' : 'light'} height={34} />
            </Link>
          </div>

          <div className="rounded-[28px] border border-[#E6EAE7] bg-white p-8 text-center shadow-[0_24px_70px_rgba(13,59,34,0.08)] sm:p-10">
            <div className="mx-auto flex justify-center">
              <ScryMascot
                state="wink"
                goggles
                size={104}
                showGroundTrack={false}
                label="Scry sign in companion"
              />
            </div>

            <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Sign in to Scry
            </h1>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#556B5E]">
              Continue with Privy using your email, Google account, or Solana wallet. Your account includes a dedicated Solana wallet tied to all your research.
            </p>

            {syncError && (
              <div className="mt-4 rounded-[14px] border border-[#EBC5C3] bg-[#FDEEEE] px-3.5 py-2.5 text-[12.5px] text-[#B63B37]">
                {syncError}
              </div>
            )}

            <div className="mt-7 space-y-3.5">
              <ScryButton
                type="button"
                variant="primary"
                size="md"
                onClick={loginWithPrivy}
                className="w-full rounded-[16px]"
              >
                <PrivyMark className="h-4 w-4" />
                <span>Login with Privy</span>
                <ArrowRight className="h-4 w-4" />
              </ScryButton>

              <div className="flex justify-center pt-1">
                <ScryButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={enterGuestMode}
                >
                  <span>View as Guest</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-[12px] text-[#64786C]">
              <span>Email</span>
              <span aria-hidden="true">·</span>
              <span>Google</span>
              <span aria-hidden="true">·</span>
              <span>Solana Wallet</span>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <ScryButton href="/" variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </ScryButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#122119]">
      <NavScrollFadeController topZero={68} fadeEnd={114} selector="[data-app-nav-fade]" />
      {/* Clean Pure-White Top Application Bar (No dark mode switch here; theme lives in Settings) */}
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
            <span className="hidden items-center rounded-full bg-[#F3F8F4] px-3 py-1 text-[11.5px] font-medium text-[#15803D] sm:inline-flex">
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

            {authenticated ? (
              <Link
                href="/app/settings"
                title={email || firstName}
                className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#E6EAE7] bg-white px-3 text-[12.5px] font-semibold text-[#0D3B22] transition-colors hover:border-[#16A34A]"
              >
                <PrivyMark className="h-4 w-4 text-[#16A34A]" />
                <span className="max-w-[130px] truncate">{firstName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={loginWithPrivy}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[14px] border border-[#E6EAE7] bg-white px-3.5 text-[12.5px] font-semibold text-[#0D3B22] transition-colors hover:border-[#16A34A] hover:bg-[#F8F9F8]"
              >
                <PrivyMark className="h-4 w-4 text-[#0D3B22]" />
                <span>Login with Privy</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-68px)]">
        {/* Clean Pure-White Sticky Collapsible Sidebar */}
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
              onMouseEnter={(e) => showCollapsedTip(e.currentTarget, 'Expand sidebar')}
              onMouseLeave={hideCollapsedTip}
              onFocus={(e) => showCollapsedTip(e.currentTarget, 'Expand sidebar')}
              onBlur={hideCollapsedTip}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="ml-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#5A7063] hover:bg-[#F5F6F5] hover:text-[#0D3B22]"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          {showSidebarSkeleton ? (
            <SkeletonSidebar collapsed={collapsed} />
          ) : (
            <nav
              onScroll={hideCollapsedTip}
              className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3"
            >
              {APP_NAV_GROUPS.map((group) => {
                const isGroupCollapsed = Boolean(collapsedGroups[group.label]);
                return (
                  <div key={group.label}>
                    {!collapsed && (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.label)}
                        aria-expanded={!isGroupCollapsed}
                        className="mb-1.5 flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[#7B8F83] transition-colors hover:bg-[#F7F8F7] hover:text-[#0D3B22]"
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
                                onMouseEnter={(e) => showCollapsedTip(e.currentTarget, item.label)}
                                onMouseLeave={hideCollapsedTip}
                                onFocus={(e) => showCollapsedTip(e.currentTarget, item.label)}
                                onBlur={hideCollapsedTip}
                                className={`flex items-center gap-3 rounded-[12px] px-2.5 py-2 text-[13.5px] font-medium transition-all duration-200 ${
                                  collapsed ? 'justify-center' : ''
                                } ${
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

          {/* Dedicated Log Out or Sign In Action Pinned at Bottom of Side Nav */}
          <div className="border-t border-[#ECEFEF] p-2.5">
            {authenticated ? (
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                onMouseEnter={(e) => showCollapsedTip(e.currentTarget, 'Log out')}
                onMouseLeave={hideCollapsedTip}
                onFocus={(e) => showCollapsedTip(e.currentTarget, 'Log out')}
                onBlur={hideCollapsedTip}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2.5 py-2.5 text-[13.5px] font-medium text-[#B63B37] transition-colors hover:bg-[#FDEEEE] disabled:opacity-60 ${
                  collapsed ? 'justify-center' : ''
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>}
              </button>
            ) : (
              <button
                type="button"
                onClick={loginWithPrivy}
                onMouseEnter={(e) => showCollapsedTip(e.currentTarget, 'Login with Privy')}
                onMouseLeave={hideCollapsedTip}
                onFocus={(e) => showCollapsedTip(e.currentTarget, 'Login with Privy')}
                onBlur={hideCollapsedTip}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2.5 py-2.5 text-[13.5px] font-semibold text-[#15803D] transition-colors hover:bg-[#EAF8EE] ${
                  collapsed ? 'justify-center' : ''
                }`}
              >
                <PrivyMark className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Login with Privy</span>}
              </button>
            )}
          </div>
        </aside>

        {/* Light Rounded Floating Tooltip for Collapsed Sidebar Icons */}
        {collapsed && hoveredTip && (
          <div
            role="tooltip"
            style={{
              top: `${hoveredTip.top}px`,
              left: `${hoveredTip.left}px`,
              backgroundColor: '#FFFFFF',
              color: '#0D3B22',
              borderColor: '#DCE5DF',
            }}
            className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-[10px] border px-3 py-1.5 text-[12.5px] font-medium shadow-[0_10px_28px_rgba(13,59,34,0.12)]"
          >
            {hoveredTip.label}
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 top-[68px] z-40 bg-[#092416]/40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <nav
              className="flex h-full w-[264px] flex-col border-r border-[#ECEFEF] bg-white p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex-1 space-y-4 overflow-y-auto">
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
                                    active
                                      ? 'bg-[#EAF8EE] font-semibold text-[#0D3B22]'
                                      : 'text-[#4A6355]'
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

              <div className="mt-4 border-t border-[#ECEFEF] pt-3">
                {authenticated ? (
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-medium text-[#B63B37] hover:bg-[#FDEEEE] disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      loginWithPrivy();
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold text-[#15803D] hover:bg-[#EAF8EE]"
                  >
                    <PrivyMark className="h-4 w-4 shrink-0" />
                    <span>Login with Privy</span>
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}

        {/* Main Content Canvas */}
        <main data-app-nav-fade className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
          <div className="mx-auto max-w-[1220px] space-y-6">
            {syncError && (
              <div className="rounded-[16px] border border-[#EBC5C3] bg-[#FDEEEE] px-4 py-3 text-[13px] text-[#B63B37]">
                {syncError}
              </div>
            )}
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
