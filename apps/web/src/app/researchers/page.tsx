'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';

interface ResearcherRow {
  id?: string;
  researcherId?: string;
  displayName?: string;
  resolvedCount?: number;
  credibilityScore?: number;
}

export default function ResearchersPage() {
  const [researchers, setResearchers] = useState<ResearcherRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<ResearcherRow[]>('/api/v1/rankings').then((res) => {
      if (res.ok && Array.isArray(res.data)) setResearchers(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Independent Researchers</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              Public Researcher Profiles
            </h1>
            <p className="mt-2 text-[15px] text-[#526A5D]">
              Inspect independent human analysts, wallet-verified track records, published dossiers, and forecast calibration histories.
            </p>
          </div>
          <ScryButton href="/app" variant="primary" size="sm" className="rounded-[14px]">
            <span>Join as Researcher</span>
          </ScryButton>
        </div>

        {loading ? (
          <StatePanel mascotState="walk" title="Loading researchers..." description="Retrieving verified researcher profiles." />
        ) : researchers.length === 0 ? (
          <StatePanel
            mascotState="wink"
            title="Be among the first verified researchers"
            description="Connect your Solana Devnet wallet or register an account in Scry to publish evidence-backed dossiers and establish your public track record."
            action={
              <ScryButton href="/app" variant="primary" size="sm">
                <span>Open Scry App</span>
              </ScryButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {researchers.map((r, i) => (
              <ScryCard key={r.researcherId || i}>
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#15803D]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Verified Profile</span>
                </div>
                <Link
                  href={`/researchers/${r.researcherId || r.id || ''}`}
                  className="mt-2 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                >
                  {r.displayName || 'Researcher'}
                </Link>
                <div className="mt-3 flex items-center justify-between text-[12.5px] text-[#5A7063]">
                  <span>{r.resolvedCount ?? 0} resolved forecasts</span>
                  <ScryButton href={`/researchers/${r.researcherId || r.id || ''}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                    <span>Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ScryButton>
                </div>
              </ScryCard>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
