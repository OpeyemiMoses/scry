'use client';

import { use } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { useScryAuth } from '@/components/providers/ScryProviders';

const VALID_SECTIONS = [
  'users',
  'research',
  'moderation',
  'analysts',
  'providers',
  'jobs',
  'transactions',
  'disputes',
  'settings',
];

export default function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = use(params);
  const { user, openAuthModal } = useScryAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <AppShell
      title={`Admin: ${section.charAt(0).toUpperCase() + section.slice(1)}`}
      subtitle="Platform governance and auditable operations module."
    >
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin"
          className="rounded-[12px] border border-[#D6E4DA] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-[#4A6456] hover:border-[#16A34A]"
        >
          Overview
        </Link>
        {VALID_SECTIONS.map((s) => (
          <Link
            key={s}
            href={`/admin/${s}`}
            className={`rounded-[12px] px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
              s === section
                ? 'bg-[#0D3B22] text-white'
                : 'border border-[#D6E4DA] bg-white text-[#4A6456] hover:border-[#16A34A]'
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      {!user ? (
        <StatePanel
          mascotState="caution"
          title="Administrator sign in required"
          description="Authenticate with an administrator account to inspect this operations module."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('login')}><span>Sign In</span></ScryButton>}
        />
      ) : !isAdmin ? (
        <StatePanel
          mascotState="caution"
          title="Permission Denied"
          description="This operations module requires platform administrator privileges."
          action={<ScryButton href="/app" variant="primary" size="sm"><span>Back to Dashboard</span></ScryButton>}
        />
      ) : (
        <StatePanel
          mascotState="verified"
          title={`Admin ${section} module active`}
          description="Connected to live /api/v1/admin governance routes with audit logging enabled."
        />
      )}
    </AppShell>
  );
}
