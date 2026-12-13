'use client';

import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { PrivyMark } from '@/components/PrivyLogo';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

interface OrgItem {
  id: string;
  name: string;
  slug: string;
  memberRole?: string;
  canPublishPublic?: boolean;
}

export default function AppOrganizationPage() {
  const { user, loginWithPrivy } = useScryAuth();
  const [orgs, setOrgs] = useState<OrgItem[]>([]);
  const [name, setName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    const res = await clientApiFetch<OrgItem[]>('/api/v1/organizations');
    if (res.ok && Array.isArray(res.data)) setOrgs(res.data);
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      loginWithPrivy();
      return;
    }
    const cleanBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'research-desk';
    const slug = `${cleanBase.slice(0, 48)}-${Date.now().toString().slice(-4)}`;
    const res = await clientApiFetch('/api/v1/organizations', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() || 'Independent Research Desk', slug }),
    });
    if (res.ok) {
      setName('');
      setNotice('Organization workspace created with strict private research isolation.');
      void load();
    } else {
      setNotice(res.error?.message || 'Unable to create organization.');
    }
  };

  return (
    <AppShell
      title="Organization Workspace"
      subtitle="Private team research rooms, shared analyst councils, and explicit public publication controls."
    >
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to create an organization"
          description="Private team dossiers remain strictly offchain until explicitly approved for public Solana commitment."
          action={
            <ScryButton type="button" variant="primary" size="sm" onClick={loginWithPrivy} className="rounded-[14px]">
              <PrivyMark className="h-4 w-4" />
              <span>Login with Privy</span>
            </ScryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <ScryCard hoverable={false} className="self-start">
            <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
              <Building2 className="h-4 w-4 text-[#16A34A]" />
              <span>Create Research Organization</span>
            </div>
            <form onSubmit={handleCreateOrg} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Solana Market Intelligence Desk"
                className="w-full rounded-[12px] border border-[#E6EAE7] bg-white px-3.5 py-2.5 text-[13.5px]"
              />
              <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
                <Plus className="h-4 w-4" />
                <span>Create Organization</span>
              </ScryButton>
              {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
            </form>
          </ScryCard>

          <ScryCard hoverable={false}>
            <h2 className="text-[17px] font-semibold text-[#0D3B22]">
              Your Organizations ({orgs.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {orgs.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-[#ECEFEF] bg-[#FAFAFA] p-4"
                >
                  <div>
                    <div className="text-[14.5px] font-semibold text-[#0D3B22]">{o.name}</div>
                    <div className="font-mono text-[11px] text-[#64786C]">@{o.slug}</div>
                  </div>
                  <span className="rounded-full bg-[#EAF8EE] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#15803D]">
                    {o.memberRole || 'owner'}
                  </span>
                </div>
              ))}
              {orgs.length === 0 && (
                <p className="text-[13px] text-[#556B5E]">
                  You have not created or joined an organization workspace yet.
                </p>
              )}
            </div>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
