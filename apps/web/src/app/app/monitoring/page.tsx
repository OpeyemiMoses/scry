'use client';

import { useState } from 'react';
import { Activity, Plus } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

export default function AppMonitoringPage() {
  const { user, openAuthModal } = useScryAuth();
  const [assetId, setAssetId] = useState('solana');
  const [alertType, setAlertType] = useState('price_above');
  const [threshold, setThreshold] = useState('220');
  const [notice, setNotice] = useState<string | null>(null);

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const res = await clientApiFetch('/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify({
        alertType,
        targetAssetId: assetId,
        condition: { threshold: Number(threshold) || 220 },
      }),
    });
    if (res.ok) {
      setNotice(`Alert armed for ${assetId.toUpperCase()} (${alertType.replace(/_/g, ' ')} $${threshold}).`);
    } else {
      setNotice(res.error?.message || 'Unable to create monitoring alert.');
    }
  };

  return (
    <AppShell
      title="Monitoring & Market Alerts"
      subtitle="Configure automated price, DEX liquidity, volatility, and forecast resolution alerts."
    >
      <ScryCard hoverable={false} className="max-w-[640px]">
        <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
          <Activity className="h-4 w-4 text-[#16A34A]" />
          <span>Create Monitoring Alert</span>
        </div>
        <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select value={assetId} onChange={(e) => setAssetId(e.target.value)} className="rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-2.5 text-[13px]">
              <option value="solana">Solana (SOL)</option>
              <option value="bitcoin">Bitcoin (BTC)</option>
              <option value="ethereum">Ethereum (ETH)</option>
              <option value="jupiter-exchange-solana">Jupiter (JUP)</option>
            </select>
            <select value={alertType} onChange={(e) => setAlertType(e.target.value)} className="rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-2.5 text-[13px]">
              <option value="price_above">Price Above</option>
              <option value="price_below">Price Below</option>
              <option value="liquidity_drop">DEX Liquidity Drop</option>
              <option value="volume_spike">Volume Spike</option>
            </select>
            <input type="number" step="any" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-2.5 font-mono text-[13px]" />
          </div>
          <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
            <Plus className="h-4 w-4" />
            <span>Save Alert</span>
          </ScryButton>
          {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
        </form>
      </ScryCard>
    </AppShell>
  );
}
