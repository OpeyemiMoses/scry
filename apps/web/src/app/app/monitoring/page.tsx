'use client';

import { useEffect, useState } from 'react';
import { Activity, Bell, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface SavedAlert {
  id: string;
  targetType: string;
  targetId: string;
  alertType: string;
  isActive: boolean;
  condition?: { threshold?: number };
  createdAt: string;
}

export default function AppMonitoringPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [alerts, setAlerts] = useState<SavedAlert[]>([]);
  const [assetId, setAssetId] = useState('solana');
  const [alertType, setAlertType] = useState('price_above');
  const [threshold, setThreshold] = useState('220');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const res = await clientApiFetch<SavedAlert[]>('/api/v1/alerts');
    if (res.ok && Array.isArray(res.data)) {
      setAlerts(res.data);
    }
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      loginWithPrivy();
      return;
    }
    setNotice(null);
    setError(null);
    const res = await clientApiFetch('/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify({
        targetType: 'asset',
        targetId: assetId,
        alertType,
        channels: ['in_app'],
        condition: { threshold: Number(threshold) || 220 },
      }),
    });
    if (res.ok) {
      setNotice(
        `Alert armed for ${assetId.toUpperCase()} (${alertType.replace(/_/g, ' ')} $${threshold}).`
      );
      void load();
    } else {
      setError(res.error?.message || 'Unable to create monitoring alert.');
    }
  };

  const handleDeleteAlert = async (id: string) => {
    const res = await clientApiFetch(`/api/v1/alerts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <AppShell
      title="Monitoring & Market Alerts"
      subtitle="Configure automated price, DEX liquidity, volatility, and forecast resolution alerts."
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to create monitoring alerts"
          description="Arm live price, volume, and liquidity threshold alerts tied to your Scry account."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <ScryCard hoverable={false} className="self-start">
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Activity className="h-4 w-4 text-[#16A34A]" />
              <span>Create Monitoring Alert</span>
            </div>
            <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  className="rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 text-[13px]"
                >
                  <option value="solana">Solana (SOL)</option>
                  <option value="bitcoin">Bitcoin (BTC)</option>
                  <option value="ethereum">Ethereum (ETH)</option>
                  <option value="jupiter-exchange-solana">Jupiter (JUP)</option>
                  <option value="raydium">Raydium (RAY)</option>
                  <option value="bonk">Bonk (BONK)</option>
                </select>
                <select
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value)}
                  className="rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 text-[13px]"
                >
                  <option value="price_above">Price Above</option>
                  <option value="price_below">Price Below</option>
                  <option value="liquidity_drop">DEX Liquidity Drop</option>
                  <option value="volume_spike">Volume Spike</option>
                  <option value="volatility_spike">Volatility Spike</option>
                </select>
                <input
                  type="number"
                  step="any"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  placeholder="USD threshold"
                  className="rounded-[12px] border border-[#E6EAE7] bg-white px-3 py-2.5 font-mono text-[13px]"
                />
              </div>
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <Plus className="h-4 w-4" />
                <span>Save Alert</span>
              </ScryButton>
              {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
              {error && <p className="text-[12.5px] text-[#B63B37]">{error}</p>}
            </form>
          </ScryCard>

          <ScryCard hoverable={false}>
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Bell className="h-4 w-4 text-[#16A34A]" />
              <span>Active Alerts ({alerts.length})</span>
            </div>
            <div className="mt-4 space-y-2.5">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-3.5"
                >
                  <div>
                    <div className="text-[14px] font-semibold capitalize text-[#0D3B22]">
                      {a.targetId.replace(/-/g, ' ')} · {a.alertType.replace(/_/g, ' ')}
                    </div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-[#64786C]">
                      Threshold: ${a.condition?.threshold ?? 'N/A'} · Status: {a.isActive ? 'Armed' : 'Paused'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAlert(a.id)}
                    aria-label="Delete alert"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#7B8F83] hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {alerts.length === 0 && (
                <p className="text-[13px] text-[#556B5E]">
                  No active alerts armed yet. Add a price, liquidity, or volume alert on the left.
                </p>
              )}
            </div>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
