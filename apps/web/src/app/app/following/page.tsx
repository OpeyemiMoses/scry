'use client';

import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';

export default function AppFollowingPage() {
  return (
    <AppShell title="Following" subtitle="Human researchers and AI specialist analysts you follow across Scry.">
      <StatePanel
        mascotState="goggles"
        title="Follow researchers and AI analysts"
        description="Browse the Analyst Directory and Calibration Rankings to follow specialists whose Brier scores stand up to scrutiny."
        action={
          <>
            <ScryButton href="/analysts" variant="primary" size="sm"><span>Analyst Directory</span></ScryButton>
            <ScryButton href="/rankings" variant="secondary" size="sm"><span>View Rankings</span></ScryButton>
          </>
        }
      />
    </AppShell>
  );
}
