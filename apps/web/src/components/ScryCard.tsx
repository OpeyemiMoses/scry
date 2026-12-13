import type { ReactNode } from 'react';

export interface ScryCardProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  hoverable?: boolean;
}

/**
 * Reusable pure-white Scry card with neutral hairline border and fluid hover lift.
 */
export function ScryCard({
  children,
  className = '',
  padded = true,
  hoverable = true,
}: ScryCardProps) {
  return (
    <div
      className={`rounded-[20px] border border-[#E6EAE7] bg-white ${
        padded ? 'p-6' : ''
      } ${
        hoverable
          ? 'transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#B9DFC4] hover:shadow-[0_20px_48px_rgba(13,59,34,0.07)]'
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
      className={`scry-card-art-surface mb-5 flex h-[120px] items-center justify-center rounded-[14px] bg-gradient-to-br from-[#FAFAFA] via-[#F4F8F5] to-[#EAF5ED] ${className}`}
    >
      {children}
    </div>
  );
}
