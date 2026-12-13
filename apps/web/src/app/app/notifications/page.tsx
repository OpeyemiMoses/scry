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

interface NotifPrefs {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
}

export default function AppNotificationsPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [items, setItems] = useState<Notif[]>([]);
  const [prefs, setPrefs] = useState<NotifPrefs>({
    inAppEnabled: true,
    emailEnabled: false,
    pushEnabled: false,
  });
  const [prefNotice, setPrefNotice] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const [nRes, pRes] = await Promise.all([
      clientApiFetch<Notif[]>('/api/v1/notifications'),
      clientApiFetch<NotifPrefs>('/api/v1/notifications/preferences'),
    ]);
    if (nRes.ok && Array.isArray(nRes.data)) setItems(nRes.data);
    if (pRes.ok && pRes.data) {
      setPrefs({
        inAppEnabled: Boolean(pRes.data.inAppEnabled),
        emailEnabled: Boolean(pRes.data.emailEnabled),
        pushEnabled: Boolean(pRes.data.pushEnabled),
      });
    }
  };

  useEffect(() => {
    void load();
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

  const handleTogglePref = async (key: keyof NotifPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    const res = await clientApiFetch('/api/v1/notifications/preferences', {
      method: 'PATCH',
      body: JSON.stringify(next),
    });
    if (res.ok) {
      setPrefNotice('Notification preferences updated.');
      window.setTimeout(() => setPrefNotice(null), 2000);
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
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-3">
            {items.length === 0 ? (
              <StatePanel
                mascotState="idle"
                title="All caught up"
                description="You have no notifications right now. Completions, price alerts, and resolved forecasts appear here."
              />
            ) : (
              items.map((n) => (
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
              ))
            )}
          </div>

          <ScryCard hoverable={false} className="self-start space-y-4">
            <h2 className="text-[16px] font-semibold text-[#0D3B22]">Delivery Preferences</h2>
            <div className="space-y-2.5">
              {(
                [
                  { key: 'inAppEnabled', label: 'In-App Notifications', desc: 'Research runs, alerts, and resolutions' },
                  { key: 'emailEnabled', label: 'Email Digests', desc: 'Important forecast resolutions and disputes' },
                  { key: 'pushEnabled', label: 'Browser Push', desc: 'Instant watchlist threshold triggers' },
                ] as const
              ).map((row) => (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => void handleTogglePref(row.key)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] p-3 text-left transition-colors hover:border-[#B9DFC4]"
                >
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#0D3B22]">{row.label}</div>
                    <div className="text-[12px] text-[#556B5E]">{row.desc}</div>
                  </div>
                  <span
                    className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      prefs[row.key] ? 'bg-[#16A34A]' : 'bg-[#D8DFDA]'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        prefs[row.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
            {prefNotice && <p className="text-[12px] text-[#15803D]">{prefNotice}</p>}
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
