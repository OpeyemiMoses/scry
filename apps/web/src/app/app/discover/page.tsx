'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { AssetAvatar } from '@/components/AssetAvatar';
import { DossierEngagementStats } from '@/components/DossierEngagementStats';
import { SkeletonDossierList } from '@/components/ScrySkeleton';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

export default function AppDiscoverPage() {
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=20').then((res) => {
      if (res.ok && Array.isArray(res.data)) setDossiers(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Discover Research"
      subtitle="Published community dossiers and verified market intelligence."
      loadingSidebar={loading}
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <span>New Inquiry</span>
        </ScryButton>
      }
    >
      {loading ? (
        <SkeletonDossierList count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {dossiers.map((d) => (
            <ScryCard key={d.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AssetAvatar
                      id={d.assets?.[0]?.coingeckoId}
                      symbol={d.assets?.[0]?.symbol}
                      name={d.assets?.[0]?.name}
                      size={28}
                    />
                    <span className="text-[12px] font-semibold uppercase text-[#556B5E]">
                      {d.assets?.[0]?.symbol || 'Market'}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#15803D]">
                    {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                  </span>
                </div>
                <Link
                  href={`/dossiers/${d.id}`}
                  className="mt-3 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                >
                  {d.title}
                </Link>
                <p className="mt-1.5 line-clamp-2 text-[13.5px] text-[#556B5E]">
                  {d.executiveSummary}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F2F1] pt-3">
                <div className="flex items-center gap-4">
                  <Link href={`/verify/${d.id}`} className="scry-underline-draw inline-flex items-center gap-1 text-[12px] font-semibold text-[#15803D]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verify Record</span>
                  </Link>
                  <DossierEngagementStats
                    reactionCount={d.reactionCount}
                    bookmarkCount={d.bookmarkCount}
                  />
                </div>
                <ScryButton href={`/dossiers/${d.id}`} variant="secondary" size="sm">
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
