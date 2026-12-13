'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, Shield, Users } from 'lucide-react';
import { AppShell } from '@/components/app/AppShell';
import { StatePanel } from '@/components/app/StatePanel';
import { ScryButton } from '@/components/ScryButton';
import { ScryCard } from '@/components/ScryCard';
import { useScryAuth } from '@/components/providers/ScryProviders';
import { clientApiFetch } from '@/lib/client-api';

const ADMIN_SECTIONS = [
  { slug: 'users', label: 'Users' },
  { slug: 'research', label: 'Research' },
  { slug: 'moderation', label: 'Moderation' },
  { slug: 'analysts', label: 'Analysts' },
  { slug: 'providers', label: 'Providers' },
  { slug: 'jobs', label: 'Jobs' },
  { slug: 'transactions', label: 'Transactions' },
  { slug: 'disputes', label: 'Disputes' },
  { slug: 'settings', label: 'Settings' },
];

export default function AdminOverviewPage() {
  const { user, openAuthModal } = useScryAuth();
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (!user) return;
    clientApiFetch<Record<string, unknown>>('/api/v1/admin/overview').then((res) => {
      if (res.ok && res.data) {
        setHealth(res.data);
      } else if (res.error?.code === 'FORBIDDEN' || res.error?.code === 'HTTP_403') {
        setForbidden(true);
      }
    });
  }, [user?.id]);

  return (
    <AppShell title="Admin Operations Console" subtitle="Auditable platform administration, provider health, disputes, and Solana transaction monitoring.">
      <div className="flex flex-wrap gap-2">
        {ADMIN_SECTIONS.map((s) => (
          <Link
            key={s.slug}
            href={`/admin/${s.slug}`}
            className="rounded-[12px] border border-[#D6E4DA] bg-white px-3.5 py-2 font-mono text-[11px] font-semibold uppercase text-[#0D3B22] hover:border-[#16A34A] hover:bg-[#EAF8EE]"
          >
            {s.label}
          </Link>
        ))}
      </div>

      {!user ? (
        <StatePanel
          mascotState="caution"
          title="Administrator authentication required"
          description="Sign in with an administrator account to access audit logs, moderation queues, and system controls."
          action={<ScryButton variant="primary" size="sm" onClick={() => openAuthModal('login')}><span>Sign In</span></ScryButton>}
        />
      ) : forbidden ? (
        <StatePanel
          mascotState="caution"
          title="Permission Denied (Admin Role Required)"
          description="Your current account does not hold platform administrator permissions. All admin actions are RBAC-enforced and logged."
          action={<ScryButton href="/app" variant="primary" size="sm"><span>Return to Dashboard</span></ScryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <ScryCard hoverable={false}>
            <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase text-[#15803D]">
              <Shield className="h-4 w-4" />
              <span>Audit Governance</span>
            </div>
            <div className="mt-2 text-[17px] font-semibold text-[#0D3B22]">RBAC Enforced</div>
            <p className="mt-1 text-[13px] text-[#5A7063]">Every administrative action records actor ID, timestamp, and reason in audit_logs.</p>
          </ScryCard>
          <ScryCard hoverable={false}>
            <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase text-[#15803D]">
              <Activity className="h-4 w-4" />
              <span>Providers</span>
            </div>
            <div className="mt-2 text-[17px] font-semibold text-[#0D3B22]">CoinGecko + Groq + Devnet</div>
            <p className="mt-1 text-[13px] text-[#5A7063]">Circuit breakers, rate limits, and Redis cache telemetry active.</p>
          </ScryCard>
          <ScryCard hoverable={false}>
            <div className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase text-[#15803D]">
              <Users className="h-4 w-4" />
              <span>System Overview</span>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[#F5F9F5] p-2.5 font-mono text-[11px] text-[#0D3B22]">
              {health ? JSON.stringify(health, null, 2).slice(0, 220) : 'Connected'}
            </pre>
          </ScryCard>
        </div>
      )}
    </AppShell>
  );
}
