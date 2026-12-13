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
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

export default function AppDossiersPage() {
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=40').then((res) => {
      if (res.ok && Array.isArray(res.data)) setDossiers(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Saved & Authored Dossiers"
      subtitle="Manage drafts, published research records, linked revisions, and verified records."
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <Plus className="h-4 w-4" />
          <span>New Dossier</span>
        </ScryButton>
      }
    >
      {loading ? (
        <SkeletonDossierList count={4} />
      ) : dossiers.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="No dossiers yet"
          description="Create your first inquiry to synthesize an evidence-backed dossier."
          action={<ScryButton href="/app/research/new" variant="primary" size="sm"><span>New Inquiry</span></ScryButton>}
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
                    <span>{d.verdict.replace(/_/g, ' ')} ({Math.round(d.confidence * 100)}%)</span>
                  </div>
                  <Link href={`/dossiers/${d.id}`} className="block text-[16px] font-semibold text-[#0D3B22] hover:text-[#16A34A]">
                    {d.title}
                  </Link>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Link href={`/verify/${d.id}`} className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#15803D]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify</span>
                </Link>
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
