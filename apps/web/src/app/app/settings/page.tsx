'use client';

import { LogOut, Moon, ShieldCheck, Sparkles, Sun, Wallet } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { useScryTheme } from '@/components/providers/ThemeProvider';

export default function AppSettingsPage() {
  const { user, walletAddress, openAuthModal, logout } = useScryAuth();
  const { theme, setTheme } = useScryTheme();

  return (
    <AppShell
      title="Settings"
      subtitle="Appearance preferences, researcher identity, and connected Solana wallet."
    >
      {!user && !walletAddress ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to access settings"
          description="Connect your Solana wallet or researcher account to manage appearance, profile, and security preferences."
          action={
            <ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}>
              <span>Connect Account</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="max-w-[680px] space-y-6">
          {/* Appearance & Theme Card */}
          <ScryCard hoverable={false} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-4">
              <div>
                <h2 className="text-[17px] font-semibold text-[#0D3B22]">Appearance</h2>
                <p className="mt-0.5 text-[13px] text-[#556B5E]">
                  Choose Pure White Light mode or Obsidian Dark mode with ambient floating particles and cursor illumination.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-start gap-3.5 rounded-[16px] border p-4 text-left transition-all duration-200 cursor-pointer ${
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
                className={`flex items-start gap-3.5 rounded-[16px] border p-4 text-left transition-all duration-200 cursor-pointer ${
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

          {/* Account & Wallet Card */}
          <ScryCard hoverable={false} className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#F0F2F1] pb-4">
              <div className="inline-flex items-center gap-2 font-semibold text-[#0D3B22]">
                <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
                <span>Verified Session Active</span>
              </div>
              <span className="rounded-full bg-[#EAF8EE] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#15803D]">
                {user?.role || 'analyst'}
              </span>
            </div>

            <dl className="space-y-3 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[#556B5E]">Display Name</dt>
                <dd className="font-semibold text-[#0D3B22]">
                  {user?.profile?.displayName || user?.displayName || 'Researcher'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#556B5E]">Email</dt>
                <dd className="font-mono text-[#0D3B22]">{user?.email || 'Wallet-only identity'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#556B5E]">Solana Wallet</dt>
                <dd className="font-mono text-[#15803D]">{walletAddress || 'Not linked'}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-4 border-t border-[#F0F2F1] pt-4">
              <ScryButton variant="soft" size="sm" onClick={() => openAuthModal('wallet')}>
                <Wallet className="h-4 w-4" />
                <span>Switch or Link Wallet</span>
              </ScryButton>
              <ScryButton variant="secondary" size="sm" onClick={() => void logout()} className="text-[#B63B37] hover:text-[#8E2825]">
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </ScryButton>
            </div>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
