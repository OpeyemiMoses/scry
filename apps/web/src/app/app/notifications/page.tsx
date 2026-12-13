'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface Notif {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export default function AppNotificationsPage() {
  const { user, openAuthModal } = useScryAuth();
  const [items, setItems] = useState<Notif[]>([]);

  useEffect(() => {
    if (!user) return;
    clientApiFetch<Notif[]>('/api/v1/notifications').then((res) => {
      if (res.ok && Array.isArray(res.data)) setItems(res.data);
    });
  }, [user?.id]);

  return (
    <AppShell title="Notifications" subtitle="Research completions, forecast resolutions, watchlist triggers, and dispute updates.">
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to view notifications"
          description="Connect your account to receive alerts for research runs and forecast resolutions."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect</span></ScryButton>}
        />
      ) : items.length === 0 ? (
        <StatePanel mascotState="idle" title="All caught up" description="You have no unread notifications right now." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <ScryCard key={n.id} hoverable={false} className="flex items-start gap-3">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              <div>
                <div className="text-[14.5px] font-semibold text-[#0D3B22]">{n.title}</div>
                <p className="mt-0.5 text-[13px] text-[#526A5D]">{n.body}</p>
              </div>
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
