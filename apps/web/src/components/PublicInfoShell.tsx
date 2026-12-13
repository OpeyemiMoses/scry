import type { ReactNode } from 'react';
import { SiteNav } from '@/components/SiteNav';
import { SiteFooter } from '@/components/SiteFooter';

export function PublicInfoShell({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F5F9F5] text-[#16281E]">
      <SiteNav />
      <main className="scry-container py-12 space-y-8">
        <div className="max-w-[700px]">
          <span className="scry-eyebrow text-[#15803D]">{eyebrow}</span>
          <h1 className="mt-2.5 text-[clamp(30px,4vw,46px)] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0D3B22]">
            {title}
          </h1>
          <p className="mt-3 text-[16px] leading-[1.7] text-[#526A5D]">{lead}</p>
        </div>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
