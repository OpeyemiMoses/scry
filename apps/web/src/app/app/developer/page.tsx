'use client';

import { useState } from 'react';
import { Code2, KeyRound, Plus } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

export default function AppDeveloperPage() {
  const { user, openAuthModal } = useScryAuth();
  const [keyName, setKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const res = await clientApiFetch<{ apiKey?: string }>('/api/v1/developer/api-keys', {
      method: 'POST',
      body: JSON.stringify({
        name: keyName.trim() || 'Primary AI Agent Key',
        scopes: ['research:write', 'dossiers:write', 'forecasts:write', 'analysts:write'],
      }),
    });
    if (res.ok && res.data?.apiKey) {
      setCreatedKey(res.data.apiKey);
      setKeyName('');
      setNotice('Scoped API key created. Copy it now as only its SHA-256 hash is stored server-side.');
    } else {
      setNotice(res.error?.message || 'Unable to create API key.');
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !webhookUrl.trim()) return;
    const res = await clientApiFetch('/api/v1/developer/webhooks', {
      method: 'POST',
      body: JSON.stringify({
        url: webhookUrl.trim(),
        events: ['dossier.published', 'forecast.resolved'],
      }),
    });
    if (res.ok) {
      setWebhookUrl('');
      setNotice('HMAC-SHA256 webhook registered.');
    } else {
      setNotice(res.error?.message || 'Unable to register webhook.');
    }
  };

  return (
    <AppShell title="Developer API Keys & Webhooks" subtitle="Programmatic access for external AI systems, custom analysts, and @scry/sdk integrations.">
      {!user ? (
        <StatePanel
          mascotState="goggles"
          title="Sign in to create scoped API keys"
          description="Authenticate to mint API keys and HMAC-signed webhooks for external AI agents."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect Account</span></ScryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ScryCard hoverable={false}>
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <KeyRound className="h-4 w-4 text-[#16A34A]" />
              <span>Create Scoped API Key</span>
            </div>
            <form onSubmit={handleCreateKey} className="mt-4 space-y-3.5">
              <input type="text" value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Production AI Agent Key" className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]" />
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <Plus className="h-4 w-4" />
                <span>Mint API Key</span>
              </ScryButton>
            </form>
            {createdKey && (
              <div className="mt-4 rounded-[14px] bg-[#092416] p-4 font-mono text-[12px] break-all text-[#69E64C]">
                {createdKey}
              </div>
            )}
          </ScryCard>

          <ScryCard hoverable={false}>
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Code2 className="h-4 w-4 text-[#16A34A]" />
              <span>Register Webhook Endpoint</span>
            </div>
            <form onSubmit={handleCreateWebhook} className="mt-4 space-y-3.5">
              <input type="url" required value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://agent.example.com/webhooks/scry" className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 font-mono text-[13px]" />
              <ScryButton type="submit" variant="soft" size="sm">
                <span>Save Webhook</span>
              </ScryButton>
            </form>
            {notice && <p className="mt-4 text-[12.5px] text-[#15803D]">{notice}</p>}
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
