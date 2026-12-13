'use client';

import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface RepSummary {
  credibilityScore?: number;
  brierScore?: number | null;
  calibrationError?: number | null;
  resolvedCount?: number;
  unresolvedCount?: number;
}

interface RepPayload {
  summary?: RepSummary | null;
  byCategory?: Array<{
    id: string;
    category: string;
    sampleSize?: number;
    brierScore?: number | null;
    directionalAccuracy?: number | null;
  }>;
}

export default function AppReputationPage() {
  const { user, openAuthModal } = useScryAuth();
  const [rep, setRep] = useState<RepSummary | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    clientApiFetch<RepPayload>(`/api/v1/reputation/${user.id}`).then((res) => {
      if (res.ok && res.data) {
        setRep(res.data.summary ?? (res.data as unknown as RepSummary));
      }
    });
  }, [user?.id]);

  return (
    <AppShell title="Personal Performance & Calibration" subtitle="Multi-dimensional Brier score, calibration error, and resolved sample counts.">
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Connect to inspect your track record"
          description="Your reputation is calculated transparently from resolved forecasts committed under your researcher identity."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect Account</span></ScryButton>}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ScryCard hoverable={false}>
              <div className="font-mono text-[10px] uppercase text-[#5A7063]">Credibility Score</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#0D3B22]">
                {rep?.credibilityScore != null ? rep.credibilityScore.toFixed(1) : 'N/A'}
              </div>
            </ScryCard>
            <ScryCard hoverable={false}>
              <div className="font-mono text-[10px] uppercase text-[#5A7063]">Brier Score</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#15803D]">
                {rep?.brierScore != null ? rep.brierScore.toFixed(3) : 'N/A'}
              </div>
            </ScryCard>
            <ScryCard hoverable={false}>
              <div className="font-mono text-[10px] uppercase text-[#5A7063]">Resolved Sample</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#0D3B22]">
                {rep?.resolvedCount ?? 0}
              </div>
            </ScryCard>
            <ScryCard hoverable={false}>
              <div className="font-mono text-[10px] uppercase text-[#5A7063]">Unresolved Active</div>
              <div className="mt-1 tabular-nums text-[26px] font-semibold text-[#5A7063]">
                {rep?.unresolvedCount ?? 0}
              </div>
            </ScryCard>
          </div>
          <ScryCard hoverable={false} className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
            <p className="text-[13.5px] leading-relaxed text-[#526A5D]">
              Scry never collapses researcher credibility into a single opaque win rate. Confidence calibration, sample size, and category-specific accuracy remain inspectable alongside every dossier.
            </p>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
