'use client';

import { LogOut, ShieldCheck, Wallet } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { SOLANA_NETWORK } from '@/lib/api';

export default function AppSettingsPage() {
  const { user, walletAddress, openAuthModal, logout } = useScryAuth();

  return (
    <AppShell title="Account & Wallet Settings" subtitle="Manage your researcher identity, connected Solana Devnet wallet, and session security.">
      {!user && !walletAddress ? (
        <StatePanel
          mascotState="wink"
          title="Not signed in"
          description="Connect your Solana Devnet wallet or researcher email account to configure your profile."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect Account</span></ScryButton>}
        />
      ) : (
        <ScryCard hoverable={false} className="max-w-[640px] space-y-5">
          <div className="flex items-center justify-between border-b border-[#E6EFE9] pb-4">
            <div className="inline-flex items-center gap-2 font-semibold text-[#0D3B22]">
              <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
              <span>Verified Session Active</span>
            </div>
            <span className="rounded-md bg-[#EAF8EE] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-[#15803D]">
              {user?.role || 'analyst'}
            </span>
          </div>

          <dl className="space-y-3 text-[13.5px]">
            <div className="flex justify-between gap-4">
              <dt className="text-[#5A7063]">Display Name</dt>
              <dd className="font-semibold text-[#0D3B22]">
                {user?.profile?.displayName || user?.displayName || 'Researcher'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5A7063]">Email</dt>
              <dd className="font-mono text-[#0D3B22]">{user?.email || 'Wallet-only identity'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5A7063]">Solana Wallet ({SOLANA_NETWORK})</dt>
              <dd className="font-mono text-[#15803D]">{walletAddress || 'Not linked'}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#E6EFE9] pt-4">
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
      )}
    </AppShell>
  );
}
