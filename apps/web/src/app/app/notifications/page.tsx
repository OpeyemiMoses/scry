'use client';

import { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface Notif {
  id: string;
  title: string;
  body: string;
  readAt?: string | null;
  createdAt: string;
}

export default function AppNotificationsPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [items, setItems] = useState<Notif[]>([]);

  useEffect(() => {
    if (!user) return;
    clientApiFetch<Notif[]>('/api/v1/notifications').then((res) => {
      if (res.ok && Array.isArray(res.data)) setItems(res.data);
    });
  }, [user?.id]);

  const handleMarkRead = async (id: string) => {
    const res = await clientApiFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH' });
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
    }
  };

  const handleMarkAllRead = async () => {
    const res = await clientApiFetch('/api/v1/notifications/read-all', { method: 'POST' });
    if (res.ok) {
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => ({ ...n, readAt: now })));
    }
  };

  return (
    <AppShell
      title="Notifications"
      subtitle="Research completions, forecast resolutions, watchlist triggers, and dispute updates."
      action={
        user && items.some((n) => !n.readAt) ? (
          <ScryButton type="button" variant="secondary" size="sm" onClick={() => void handleMarkAllRead()}>
            <CheckCheck className="h-4 w-4" />
            <span>Mark all read</span>
          </ScryButton>
        ) : undefined
      }
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to view notifications"
          description="Sign in with Privy to receive alerts for research runs, price triggers, and forecast resolutions."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : items.length === 0 ? (
        <StatePanel
          mascotState="idle"
          title="All caught up"
          description="You have no notifications right now. Completions, price alerts, and resolved forecasts appear here."
        />
      ) : (
        <div className="max-w-[760px] space-y-3">
          {items.map((n) => (
            <ScryCard
              key={n.id}
              hoverable={false}
              className={`flex items-start justify-between gap-3 ${
                n.readAt ? 'opacity-75' : 'border-[#B9DFC4]'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                <div>
                  <div className="text-[14.5px] font-semibold text-[#0D3B22]">{n.title}</div>
                  <p className="mt-0.5 text-[13px] text-[#556B5E]">{n.body}</p>
                  <div className="mt-1 text-[11px] text-[#7B8F83]">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
              {!n.readAt && (
                <button
                  type="button"
                  onClick={() => void handleMarkRead(n.id)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#EAF8EE] px-2.5 py-1 text-[11.5px] font-semibold text-[#15803D] hover:bg-[#16A34A] hover:text-white"
                >
                  <Check className="h-3 w-3" />
                  <span>Read</span>
                </button>
              )}
            </ScryCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
