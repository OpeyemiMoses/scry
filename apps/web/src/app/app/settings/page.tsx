'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Coins,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { useScryTheme } from '@/components/providers/ThemeProvider';
import { clientApiFetch } from '@/lib/client-api';
import { explorerAddressUrl, SOLANA_NETWORK } from '@/lib/api';

interface NotifPrefs {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
}

export default function AppSettingsPage() {
  const {
    user,
    firstName,
    email,
    authenticated,
    walletAddress,
    embeddedWalletAddress,
    hasEmbeddedSolanaWallet,
    walletName,
    solBalance,
    solBalanceLoading,
    hasEnoughGas,
    refreshSolBalance,
    requestDevnetGas,
    createDedicatedWallet,
    exportSolanaWallet,
    loginWithPrivy,
    logout,
  } = useScryAuth();
  const { theme, setTheme } = useScryTheme();

  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [creatingWallet, setCreatingWallet] = useState(false);
  const [fundingGas, setFundingGas] = useState(false);
  const [walletStatus, setWalletStatus] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<NotifPrefs>({
    inAppEnabled: true,
    emailEnabled: false,
    pushEnabled: false,
  });
  const [prefNotice, setPrefNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!authenticated || !user) return;
    clientApiFetch<NotifPrefs>('/api/v1/notifications/preferences').then((res) => {
      if (res.ok && res.data) {
        setPrefs({
          inAppEnabled: Boolean(res.data.inAppEnabled),
          emailEnabled: Boolean(res.data.emailEnabled),
          pushEnabled: Boolean(res.data.pushEnabled),
        });
      }
    });
  }, [authenticated, user?.id]);

  const handleTogglePref = async (key: keyof NotifPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    const res = await clientApiFetch('/api/v1/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify(next),
    });
    if (res.ok) {
      setPrefNotice('Delivery preferences saved.');
      window.setTimeout(() => setPrefNotice(null), 2000);
    }
  };

  const displayAddress = embeddedWalletAddress || walletAddress;

  const handleCopyAddress = async () => {
    if (!displayAddress) return;
    try {
      await navigator.clipboard.writeText(displayAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setWalletError('Unable to copy address to clipboard.');
    }
  };

  const handleExportWallet = async () => {
    setWalletError(null);
    setWalletStatus(null);
    setExporting(true);
    try {
      await exportSolanaWallet();
      setWalletStatus('Privy wallet export session completed.');
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : 'Unable to open the wallet export window.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleGetDevnetGas = async () => {
    setWalletError(null);
    setWalletStatus(null);
    setFundingGas(true);
    try {
      const res = await requestDevnetGas();
      if (res.ok) {
        setWalletStatus(res.message);
      } else {
        setWalletError(res.message);
      }
    } finally {
      setFundingGas(false);
    }
  };

  const handleCreateDedicatedWallet = async () => {
    setWalletError(null);
    setWalletStatus(null);
    setCreatingWallet(true);
    try {
      const addr = await createDedicatedWallet();
      if (addr) {
        setWalletStatus('Dedicated Solana wallet created and linked to your Scry account.');
      }
    } catch (err) {
      setWalletError(
        err instanceof Error ? err.message : 'Unable to create dedicated Solana wallet.'
      );
    } finally {
      setCreatingWallet(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Appearance preferences, dedicated Solana wallet export, and global Scry account details."
    >
      {/* Strictly show zero settings controls (not even theme switch) when not signed in */}
      {authenticated ? (
        <div className="max-w-[700px] space-y-6">
          {/* Appearance & Theme Card */}
          <ScryCard hoverable={false} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-4">
              <div>
                <h2 className="text-[17px] font-semibold text-[#0D3B22]">Appearance</h2>
                <p className="mt-0.5 text-[13px] text-[#556B5E]">
                  Switch between Pure White Light mode and Obsidian Dark mode with floating particles and cursor illumination.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex cursor-pointer items-start gap-3.5 rounded-[16px] border p-4 text-left transition-all duration-200 ${
                  theme === 'light'
                    ? 'border-[#16A34A] bg-[#EAF8EE]'
                    : 'border-[#E6EAE7] bg-white hover:border-[#B9DFC4]'
                }`}
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#16A34A] shadow-sm">
                  <Sun className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-[#0D3B22]">Light Mode</div>
                  <div className="mt-0.5 text-[12px] text-[#556B5E]">
                    Crisp pure white canvas with emerald accents.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex cursor-pointer items-start gap-3.5 rounded-[16px] border p-4 text-left transition-all duration-200 ${
                  theme === 'dark'
                    ? 'border-[#4CD63C] bg-[#15281D]'
                    : 'border-[#E6EAE7] bg-white hover:border-[#B9DFC4]'
                }`}
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D3B22] text-[#69E64C] shadow-sm">
                  <Moon className="h-4 w-4" />
                </span>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0D3B22]">
                    <span>Dark Mode</span>
                    <Sparkles className="h-3.5 w-3.5 text-[#4CD63C]" />
                  </div>
                  <div className="mt-0.5 text-[12px] text-[#556B5E]">
                    Obsidian forest surfaces, floating particles, and soft cursor light.
                  </div>
                </div>
              </button>
            </div>
          </ScryCard>

          {/* Delivery Preferences Card */}
          <ScryCard hoverable={false} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-4">
              <div className="inline-flex items-center gap-2">
                <Bell className="h-5 w-5 text-[#16A34A]" />
                <div>
                  <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                    Delivery Preferences
                  </h2>
                  <p className="text-[12.5px] text-[#556B5E]">
                    Choose how Scry notifies you about research completions, alerts, and forecast resolutions.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  { key: 'inAppEnabled', label: 'In-App Notifications', desc: 'Research runs, alerts, and resolutions' },
                  { key: 'emailEnabled', label: 'Email Digests', desc: 'Important forecast resolutions and disputes' },
                  { key: 'pushEnabled', label: 'Browser Push', desc: 'Instant watchlist threshold triggers' },
                ] as const
              ).map((row) => (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => void handleTogglePref(row.key)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] p-3.5 text-left transition-colors hover:border-[#B9DFC4]"
                >
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#0D3B22]">{row.label}</div>
                    <div className="text-[12px] text-[#556B5E]">{row.desc}</div>
                  </div>
                  <span
                    className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      prefs[row.key] ? 'bg-[#16A34A]' : 'bg-[#D8DFDA]'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        prefs[row.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
            {prefNotice && <p className="text-[12px] text-[#15803D]">{prefNotice}</p>}
          </ScryCard>

          {/* Dedicated Solana Wallet & Export Card */}
          <ScryCard hoverable={false} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F1] pb-4">
              <div className="inline-flex items-center gap-2">
                <Wallet className="h-5 w-5 text-[#16A34A]" />
                <div>
                  <h2 className="text-[17px] font-semibold text-[#0D3B22]">
                    Dedicated Solana Wallet
                  </h2>
                  <p className="text-[12.5px] text-[#556B5E]">
                    Tied globally to your Scry account for publishing verified dossiers and forecasts on Solana ({SOLANA_NETWORK}).
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#EAF8EE] px-2.5 py-1 text-[11px] font-semibold text-[#15803D]">
                {hasEmbeddedSolanaWallet ? 'Privy Embedded' : walletName || 'Solana'}
              </span>
            </div>

            {walletStatus && (
              <div className="rounded-[12px] border border-[#B9DFC4] bg-[#EAF8EE] px-3.5 py-2.5 text-[12.5px] text-[#15803D]">
                {walletStatus}
              </div>
            )}
            {walletError && (
              <div className="rounded-[12px] border border-[#EBC5C3] bg-[#FDEEEE] px-3.5 py-2.5 text-[12.5px] text-[#B63B37]">
                {walletError}
              </div>
            )}

            {displayAddress ? (
              <div className="space-y-3">
                <div className="rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64786C]">
                    Solana Wallet Address
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <code className="break-all font-mono text-[13px] font-medium text-[#0D3B22]">
                      {displayAddress}
                    </code>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyAddress()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6EAE7] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0D3B22] transition-colors hover:border-[#16A34A]"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-[#556B5E]" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <a
                        href={explorerAddressUrl(displayAddress)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6EAE7] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#15803D] transition-colors hover:border-[#16A34A]"
                      >
                        <span>Explorer</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Live SOL Gas Balance Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E6EAE7] bg-white px-4 py-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64786C]">
                      Network Fee Balance ({SOLANA_NETWORK})
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <strong className="font-mono text-[16px] font-semibold tabular-nums text-[#0D3B22]">
                        {solBalance !== null ? `${solBalance.toFixed(4)} SOL` : 'Checking...'}
                      </strong>
                      {solBalance !== null && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            hasEnoughGas
                              ? 'bg-[#EAF8EE] text-[#15803D]'
                              : 'bg-[#FDF6E7] text-[#9A6712]'
                          }`}
                        >
                          {!hasEnoughGas && <AlertTriangle className="h-3 w-3" />}
                          {hasEnoughGas ? 'Ready to sign' : 'Low gas (need 0.005 SOL)'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={solBalanceLoading}
                      onClick={() => void refreshSolBalance()}
                      aria-label="Refresh SOL balance"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E6EAE7] bg-[#F8F9F8] text-[#556B5E] transition-colors hover:border-[#16A34A] hover:text-[#0D3B22]"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${solBalanceLoading ? 'animate-spin' : ''}`} />
                    </button>
                    {SOLANA_NETWORK === 'devnet' && !hasEnoughGas && (
                      <ScryButton
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={() => void handleGetDevnetGas()}
                        className="!min-h-[36px]"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>{fundingGas ? 'Funding...' : 'Get Free Devnet SOL'}</span>
                      </ScryButton>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {hasEmbeddedSolanaWallet ? (
                    <ScryButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => void handleExportWallet()}
                      className="rounded-[14px]"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>{exporting ? 'Opening Export...' : 'Export Wallet'}</span>
                    </ScryButton>
                  ) : (
                    <ScryButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => void handleCreateDedicatedWallet()}
                      className="rounded-[14px]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>
                        {creatingWallet ? 'Creating Wallet...' : 'Create Dedicated Wallet'}
                      </span>
                    </ScryButton>
                  )}
                  <span className="text-[12px] text-[#556B5E]">
                    {hasEmbeddedSolanaWallet
                      ? 'Opens Privy secure export so only you can view or copy your private key.'
                      : 'Create an embedded Solana wallet inside your Privy account for instant signing and export.'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-[14px] border border-[#E6EAE7] bg-[#F8F9F8] p-4">
                <p className="text-[13px] text-[#556B5E]">
                  Your dedicated Solana wallet is ready to be provisioned for your Scry account.
                </p>
                <ScryButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void handleCreateDedicatedWallet()}
                  className="rounded-[14px]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{creatingWallet ? 'Creating Wallet...' : 'Create Dedicated Solana Wallet'}</span>
                </ScryButton>
              </div>
            )}
          </ScryCard>

          {/* Global Account Card */}
          <ScryCard hoverable={false} className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-4">
              <div className="inline-flex items-center gap-2 font-semibold text-[#0D3B22]">
                <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
                <span>Global Scry Account</span>
              </div>
              <span className="rounded-full bg-[#EAF8EE] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#15803D]">
                {user?.role || 'analyst'}
              </span>
            </div>

            <dl className="space-y-3 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[#556B5E]">First Name</dt>
                <dd className="font-semibold text-[#0D3B22]">{firstName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#556B5E]">Email</dt>
                <dd className="font-mono text-[#0D3B22]">{email || 'Connected via Solana wallet'}</dd>
              </div>
              {user?.handle && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#556B5E]">Researcher Handle</dt>
                  <dd className="font-mono text-[#15803D]">@{user.handle}</dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center gap-4 border-t border-[#F0F2F1] pt-4">
              <ScryButton
                variant="secondary"
                size="sm"
                onClick={() => void logout()}
                className="text-[#B63B37] hover:text-[#8E2825]"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </ScryButton>
            </div>
          </ScryCard>
        </div>
      ) : (
        <StatePanel
          mascotState="wink"
          title="Sign in to access Settings"
          description="You are currently browsing as a guest. Sign in with Privy to manage appearance, export your dedicated Solana wallet, and view account details."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      )}
    </AppShell>
  );
}
