'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { SkeletonDossierList } from '@/components/ScrySkeleton';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

export default function AppDossiersPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setDossiers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?mine=true&limit=40').then((res) => {
      if (res.ok && Array.isArray(res.data)) setDossiers(res.data);
      setLoading(false);
    });
  }, [user?.id]);

  return (
    <AppShell
      title="My Dossiers"
      subtitle="Drafts, published research reports, and verified records authored by your account."
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <Plus className="h-4 w-4" />
          <span>New Dossier</span>
        </ScryButton>
      }
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to view your dossiers"
          description="Sign in with Privy to author, manage, and publish verifiable research dossiers under your account."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : loading ? (
        <SkeletonDossierList count={3} />
      ) : dossiers.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="You have not published any dossiers yet"
          description="Start a new research inquiry to run an independent Analyst Council review and publish your first verified dossier."
          action={
            <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
              <span>New Inquiry</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="space-y-3">
          {dossiers.map((d) => (
            <ScryCard key={d.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <AssetAvatar
                  id={d.assets?.[0]?.coingeckoId}
                  symbol={d.assets?.[0]?.symbol}
                  name={d.assets?.[0]?.name}
                  size={34}
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-[11px] capitalize text-[#15803D]">
                    <span>{d.publicationState}</span>
                    <span>·</span>
                    <span>
                      {d.verdict.replace(/_/g, ' ')} ({Math.round(d.confidence * 100)}%)
                    </span>
                  </div>
                  <Link
                    href={`/dossiers/${d.id}`}
                    className="block text-[16px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {d.title}
                  </Link>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <DossierEngagementStats
                  reactionCount={d.reactionCount}
                  bookmarkCount={d.bookmarkCount}
                />
                {d.publicationState !== 'published' ? (
                  <ScryButton href={`/verify/${d.id}`} variant="primary" size="sm" className="rounded-[12px]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Publish on Solana</span>
                  </ScryButton>
                ) : (
                  <Link
                    href={`/verify/${d.id}`}
                    className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#15803D]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verify</span>
                  </Link>
                )}
                <ScryButton href={`/dossiers/${d.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </ScryButton>
              </div>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
