'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coins,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { ScryButton } from '@/components/ScryButton';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import { shortHash, SOLANA_NETWORK } from '@/lib/api';

export function PublishDossierBanner({
  dossierId,
  visibility,
  onPublished,
  compact = false,
}: {
  dossierId: string;
  visibility?: string;
  onPublished?: () => void | Promise<void>;
  compact?: boolean;
}) {
  const {
    user,
    walletAddress,
    solBalance,
    hasEnoughGas,
    refreshSolBalance,
    requestDevnetGas,
    signAndSendSerializedTx,
    openAuthModal,
  } = useScryAuth();

  const [publishing, setPublishing] = useState(false);
  const [fundingGas, setFundingGas] = useState(false);
  const [gasNotice, setGasNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    txSignature?: string;
    explorerUrl?: string;
  } | null>(null);

  const handleGetDevnetGas = async () => {
    setFundingGas(true);
    setGasNotice(null);
    setError(null);
    try {
      const res = await requestDevnetGas();
      if (res.ok) {
        setGasNotice(res.message);
      } else {
        setError(res.message);
      }
    } finally {
      setFundingGas(false);
    }
  };

  const handlePublish = async () => {
    setError(null);
    setGasNotice(null);
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const activeWallet = walletAddress || user.wallets?.[0]?.address;
    if (!activeWallet) {
      setError('No Solana wallet is linked to your account yet. Please sign in with Privy first.');
      return;
    }

    const latestBalance = await refreshSolBalance();
    if (latestBalance !== null && latestBalance < 0.005) {
      setError(
        `Your wallet has ${latestBalance.toFixed(4)} SOL on Solana ${SOLANA_NETWORK}. Click "Get Free Devnet SOL" below to top up free test gas before signing.`
      );
      return;
    }

    setPublishing(true);
    try {
      const prep = await clientApiFetch<{ serializedBase64?: string }>(
        `/api/v1/dossiers/${dossierId}/publish`,
        {
          method: 'POST',
          body: JSON.stringify({
            mode: 'prepare_wallet_tx',
            walletAddress: activeWallet,
            makePublic: true,
          }),
        }
      );

      if (!prep.ok || !prep.data?.serializedBase64) {
        setError(prep.error?.message || 'Unable to prepare Solana verification transaction.');
        setPublishing(false);
        return;
      }

      const txSig = await signAndSendSerializedTx(prep.data.serializedBase64);

      const confirm = await clientApiFetch<{ explorerTxUrl?: string }>(
        `/api/v1/dossiers/${dossierId}/publish`,
        {
          method: 'POST',
          body: JSON.stringify({
            mode: 'confirm_wallet_tx',
            walletAddress: activeWallet,
            txSignature: txSig,
          }),
        }
      );

      if (confirm.ok) {
        setResult({
          txSignature: txSig,
          explorerUrl:
            confirm.data?.explorerTxUrl ||
            `https://explorer.solana.com/tx/${txSig}?cluster=${SOLANA_NETWORK}`,
        });
        await onPublished?.();
      } else {
        setError(confirm.error?.message || 'Transaction signed, waiting for onchain confirmation.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete Solana signature.');
    } finally {
      setPublishing(false);
    }
  };

  if (result) {
    return (
      <div className="rounded-[18px] border border-[#BBE5C6] bg-[#EAF8EE] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#0D3B22]">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            <span>
              Published &amp; verified on Solana {SOLANA_NETWORK}
              {result.txSignature ? ` (${shortHash(result.txSignature, 8, 8)})` : ''}
            </span>
          </div>
          <div className="flex items-center gap-4">
            {result.explorerUrl && (
              <a
                href={result.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
              >
                <span>Solana Explorer</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link
              href={`/verify/${dossierId}`}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
            >
              <span>Verification Page</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-[18px] border border-[#D4E9DA] bg-[#F8FCF9] ${
        compact ? 'p-4' : 'p-5'
      } space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#15803D]">
            <ShieldCheck className="h-4 w-4" />
            <span>Ready to Anchor on Solana</span>
          </div>
          <p className="mt-1 text-[13.5px] text-[#395345]">
            {visibility === 'private' || visibility === 'organization'
              ? 'This dossier is currently private. Publish it publicly and sign with your wallet to anchor its permanent proof on Solana.'
              : 'Your report and frozen market evidence are intact. Sign with your wallet to anchor the permanent public proof on Solana.'}
          </p>
        </div>
        <ScryButton
          type="button"
          variant="primary"
          size="sm"
          onClick={() => void handlePublish()}
          className="rounded-[13px]"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{publishing ? 'Awaiting Wallet Signature...' : 'Publish & Anchor on Solana'}</span>
        </ScryButton>
      </div>

      {!hasEnoughGas && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E7D4AF] bg-[#FDF6E7] px-4 py-3 text-[12.5px] text-[#6B4B14]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B47A16]" />
            <div>
              <div className="font-semibold">
                Low Solana fee balance ({solBalance !== null ? `${solBalance.toFixed(4)} SOL` : '0.0000 SOL'})
              </div>
              <p className="mt-0.5 text-[12px]">
                You need at least 0.005 SOL on Solana {SOLANA_NETWORK} to sign and publish.
              </p>
            </div>
          </div>
          {SOLANA_NETWORK === 'devnet' && (
            <ScryButton
              type="button"
              variant="primary"
              size="sm"
              onClick={() => void handleGetDevnetGas()}
              className="rounded-[12px]"
            >
              <Coins className="h-4 w-4" />
              <span>{fundingGas ? 'Adding Devnet SOL...' : 'Get Free Devnet SOL'}</span>
            </ScryButton>
          )}
        </div>
      )}

      {gasNotice && (
        <div className="rounded-[12px] border border-[#B9DFC4] bg-[#EAF8EE] px-3.5 py-2 text-[12.5px] text-[#15803D]">
          {gasNotice}
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#EBC5C3] bg-[#FDEEEE] px-3.5 py-2.5 text-[12.5px] text-[#B63B37]">
          <span>{error}</span>
          {SOLANA_NETWORK === 'devnet' && error.toLowerCase().includes('sol') && (
            <button
              type="button"
              disabled={fundingGas}
              onClick={() => void handleGetDevnetGas()}
              className="cursor-pointer rounded-lg bg-[#0D3B22] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#16A34A] disabled:opacity-60"
            >
              {fundingGas ? 'Funding...' : 'Get Free Devnet SOL'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
