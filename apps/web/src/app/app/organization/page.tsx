'use client';

import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

export default function AppOrganizationPage() {
  const { user, openAuthModal } = useScryAuth();
  const [name, setName] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('wallet');
      return;
    }
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const res = await clientApiFetch('/api/v1/organizations', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() || 'Independent Research Desk', slug }),
    });
    if (res.ok) {
      setName('');
      setNotice('Organization workspace created with strict private research isolation.');
    } else {
      setNotice(res.error?.message || 'Unable to create organization.');
    }
  };

  return (
    <AppShell title="Organization Workspace" subtitle="Private team research rooms, shared analyst councils, and explicit public publication controls.">
      {!user ? (
        <StatePanel
          mascotState="wink"
          title="Sign in to create an organization"
          description="Private team dossiers remain strictly offchain until explicitly approved for public Solana commitment."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('wallet')}><span>Connect Account</span></ScryButton>}
        />
      ) : (
        <ScryCard hoverable={false} className="max-w-[580px]">
          <div className="flex items-center gap-2 text-[17px] font-semibold text-[#0D3B22]">
            <Building2 className="h-4 w-4 text-[#16A34A]" />
            <span>Create Research Organization</span>
          </div>
          <form onSubmit={handleCreateOrg} className="mt-4 space-y-3.5">
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Solana Market Intelligence Desk" className="w-full rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2.5 text-[13.5px]" />
            <ScryButton type="submit" variant="primary" size="sm" className="rounded-[14px]">
              <Plus className="h-4 w-4" />
              <span>Create Organization</span>
            </ScryButton>
            {notice && <p className="text-[12.5px] text-[#15803D]">{notice}</p>}
          </form>
        </ScryCard>
      )}
    </AppShell>
  );
}
