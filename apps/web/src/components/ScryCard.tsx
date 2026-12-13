import type { ReactNode } from 'react';

export interface ScryCardProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  hoverable?: boolean;
}

/**
 * Reusable Scry card matching the landing page grammar:
 * crisp pure-white surface, 1px #D6E4DA hairline border, 20px radius, subtle lift on hover.
 */
export function ScryCard({
  children,
  className = '',
  padded = true,
  hoverable = true,
}: ScryCardProps) {
  return (
    <div
      className={`rounded-[20px] border border-[#D6E4DA] bg-white ${
        padded ? 'p-6' : ''
      } ${
        hoverable
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9ED4AE] hover:shadow-[0_16px_40px_rgba(13,59,34,0.06)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function ScryCardArt({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mb-5 flex h-[120px] items-center justify-center rounded-[14px] bg-gradient-to-br from-[#F2FAF3] to-[#E2F4E5] ${className}`}
    >
      {children}
    </div>
  );
}
