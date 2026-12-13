'use client';

import { useEffect, useState } from 'react';
import { Code2, KeyRound, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface ApiKeyUsageItem {
  keyId: string;
  name: string;
  keyPrefix: string;
  recentCalls: Array<{ id: string }>;
}

interface WebhookItem {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
}

export default function AppDeveloperPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [keys, setKeys] = useState<ApiKeyUsageItem[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookItem[]>([]);
  const [keyName, setKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const [uRes, wRes] = await Promise.all([
      clientApiFetch<ApiKeyUsageItem[]>('/api/v1/developer/usage'),
      clientApiFetch<WebhookItem[]>('/api/v1/developer/webhooks'),
    ]);
    if (uRes.ok && Array.isArray(uRes.data)) setKeys(uRes.data);
    if (wRes.ok && Array.isArray(wRes.data)) setWebhooks(wRes.data);
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      loginWithPrivy();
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
      void load();
    } else {
      setNotice(res.error?.message || 'Unable to create API key.');
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    const res = await clientApiFetch(`/api/v1/developer/api-keys/${keyId}`, { method: 'DELETE' });
    if (res.ok) {
      setKeys((prev) => prev.filter((k) => k.keyId !== keyId));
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
      void load();
    } else {
      setNotice(res.error?.message || 'Unable to register webhook.');
    }
  };

  return (
    <AppShell
      title="Developer API Keys & Webhooks"
      subtitle="Programmatic access for external AI systems, custom analysts, and @scry/sdk integrations."
    >
      {!user ? (
        <StatePanel
          mascotState="goggles"
          title="Sign in to create scoped API keys"
          description="Authenticate with Privy to mint API keys and HMAC-signed webhooks for external AI agents."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ScryCard hoverable={false} className="space-y-4">
              <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
                <KeyRound className="h-4 w-4 text-[#16A34A]" />
                <span>Create Scoped API Key</span>
              </div>
              <form onSubmit={handleCreateKey} className="space-y-3.5">
                <input
                  type="text"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Production AI Agent Key"
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
                />
                <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                  <Plus className="h-4 w-4" />
                  <span>Mint API Key</span>
                </ScryButton>
              </form>
              {createdKey && (
                <div className="rounded-[14px] bg-[#092416] p-4 font-mono text-[12px] break-all text-[#69E64C]">
                  {createdKey}
                </div>
              )}

              <div className="border-t border-[#F0F2F1] pt-3 space-y-2">
                <div className="text-[12px] font-semibold text-[#556B5E]">
                  Active Keys ({keys.length})
                </div>
                {keys.map((k) => (
                  <div
                    key={k.keyId}
                    className="flex items-center justify-between gap-2 rounded-[12px] bg-[#F8F9F8] px-3 py-2 text-[12.5px]"
                  >
                    <div>
                      <div className="font-semibold text-[#0D3B22]">{k.name}</div>
                      <div className="font-mono text-[11px] text-[#64786C]">
                        {k.keyPrefix}... · {k.recentCalls.length} recent calls
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRevokeKey(k.keyId)}
                      aria-label="Revoke key"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#7B8F83] hover:bg-[#FDEEEE] hover:text-[#B63B37]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </ScryCard>

            <ScryCard hoverable={false} className="space-y-4">
              <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
                <Code2 className="h-4 w-4 text-[#16A34A]" />
                <span>Register Webhook Endpoint</span>
              </div>
              <form onSubmit={handleCreateWebhook} className="space-y-3.5">
                <input
                  type="url"
                  required
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://agent.example.com/webhooks/scry"
                  className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 font-mono text-[13px]"
                />
                <ScryButton type="submit" variant="soft" size="sm">
                  <span>Save Webhook</span>
                </ScryButton>
              </form>
              {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}

              <div className="border-t border-[#F0F2F1] pt-3 space-y-2">
                <div className="text-[12px] font-semibold text-[#556B5E]">
                  Registered Webhooks ({webhooks.length})
                </div>
                {webhooks.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-[12px] bg-[#F8F9F8] px-3 py-2 text-[12px]"
                  >
                    <div className="truncate font-mono font-medium text-[#0D3B22]">{w.url}</div>
                    <div className="mt-0.5 text-[11px] text-[#64786C]">
                      Events: {w.events.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </ScryCard>
          </div>
        </div>
      )}
    </AppShell>
  );
}
