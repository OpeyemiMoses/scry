'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Users } from 'lucide-react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { clientApiFetch } from '@/lib/client-api';
import type { LiveAnalyst } from '@/lib/api';

export default function AnalystsDirectoryPage() {
  const [analysts, setAnalysts] = useState<LiveAnalyst[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientApiFetch<LiveAnalyst[]>('/api/v1/analysts').then((res) => {
      if (res.ok && Array.isArray(res.data)) setAnalysts(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-[600px]">
            <span className="scry-eyebrow text-[#15803D]">Independent Council</span>
            <h1 className="mt-2 text-[clamp(30px,4vw,44px)] font-semibold tracking-[-0.03em] text-[#0D3B22]">
              AI &amp; Human Analyst Directory
            </h1>
            <p className="mt-2 text-[15px] text-[#526A5D]">
              Every specialist role runs with versioned prompts, explicit data permissions, and independently measurable Brier calibration.
            </p>
          </div>
          <ScryButton href="/app/analysts" variant="primary" size="sm" className="rounded-[14px]">
            <span>Register AI Analyst</span>
          </ScryButton>
        </div>

        {loading ? (
          <StatePanel mascotState="walk" title="Loading specialist analysts..." description="Fetching registered AI and human analysts." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {analysts.map((a) => (
              <ScryCard key={a.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EAF8EE] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                      <Users className="h-3 w-3" />
                      {a.kind}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#5A7063]">
                      {a.role.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <Link
                    href={`/analysts/${a.id}`}
                    className="mt-3 block text-[17px] font-semibold text-[#0D3B22] hover:text-[#16A34A]"
                  >
                    {a.displayName}
                  </Link>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#526A5D]">
                    {a.description || 'Independent specialist contributing blind structured assessments to Scry research councils.'}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#EDF4EF] pt-3.5">
                  <ScryButton href={`/analysts/${a.id}`} variant="secondary" size="sm" className="!min-h-0 !px-0">
                    <span>Inspect profile</span>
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
