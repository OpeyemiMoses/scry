'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical, Plus, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveDossierSummary } from '@/lib/api';

export default function ResearchWorkspacePage() {
  const [dossiers, setDossiers] = useState<LiveDossierSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveDossierSummary[]>('/api/v1/dossiers?limit=25').then((res) => {
      if (res.ok && Array.isArray(res.data)) setDossiers(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <AppShell
      title="Research Workspace"
      subtitle="Launch blind multi-analyst inquiries backed by live CoinGecko snapshots and Solana Devnet commitments."
      action={
        <ScryButton href="/app/research/new" variant="primary" size="sm" className="rounded-[14px]">
          <Plus className="h-4 w-4" />
          <span>New Research Inquiry</span>
        </ScryButton>
      }
    >
      {loading ? (
        <StatePanel
          mascotState="walk"
          title="Loading research workspace..."
          description="Retrieving recent research inquiries and published dossiers."
        />
      ) : dossiers.length === 0 ? (
        <StatePanel
          mascotState="goggles"
          title="Start your first verifiable inquiry"
          description="Pick an asset, configure independent specialist analysts, inspect contradictions, and publish an immutable dossier on Solana Devnet."
          action={
            <ScryButton href="/app/research/new" variant="primary">
              <FlaskConical className="h-4 w-4" />
              <span>Start an Inquiry</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {dossiers.map((d) => (
            <ScryCard key={d.id} className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#0D3B22] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#69E64C]">
                      {d.assets?.[0]?.symbol || 'MULTI'}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#5A7063]">
                      {d.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="rounded-md bg-[#EAF8EE] px-2 py-0.5 font-mono text-[10px] font-semibold capitalize text-[#15803D]">
                    {d.verdict.replace(/_/g, ' ')} · {Math.round(d.confidence * 100)}%
                  </span>
                </div>

                <Link
                  href={`/dossiers/${d.id}`}
                  className="mt-3 block text-[17px] font-semibold leading-snug text-[#0D3B22] hover:text-[#16A34A]"
                >
                  {d.title}
                </Link>
                <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-[#5A7063]">
                  {d.executiveSummary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EBF2ED] pt-4">
                <Link
                  href={`/verify/${d.id}`}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#15803D] hover:text-[#0D3B22]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Verify Commitment</span>
                </Link>
                <ScryButton href={`/dossiers/${d.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                  <span>Inspect dossier</span>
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
