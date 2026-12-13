'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

export default function AppBookmarksPage() {
  const { user, openAuthModal } = useScryAuth();
  const [bookmarks, setBookmarks] = useState<Array<{ id: string; targetId: string; targetType: string }>>([]);

  useEffect(() => {
    if (!user) return;
    clientApiFetch<Array<{ id: string; targetId: string; targetType: string }>>('/api/v1/bookmarks').then((res) => {
      if (res.ok && Array.isArray(res.data)) setBookmarks(res.data);
    });
  }, [user?.id]);

  return (
    <AppShell title="Saved Bookmarks" subtitle="Research dossiers and market intelligence saved for quick reference.">
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to access bookmarks"
          description="Save dossiers and forecasts across sessions."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect</span></ScryButton>}
        />
      ) : bookmarks.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="No bookmarks yet"
          description="Explore public research dossiers to bookmark your favorite reports."
          action={<ScryButton href="/dossiers" variant="primary" size="sm"><span>Explore Dossiers</span></ScryButton>}
        />
      ) : (
        <div className="space-y-3">
          {bookmarks.map((b) => (
            <ScryCard key={b.id} hoverable={false} className="flex items-center justify-between">
              <span className="font-mono text-[13px] text-[#0D3B22]">{b.targetType}: {b.targetId}</span>
              <Link href={`/dossiers/${b.targetId}`} className="text-[13px] font-semibold text-[#16A34A]">Open</Link>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
