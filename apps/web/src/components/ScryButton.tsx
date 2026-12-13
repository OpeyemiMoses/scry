import Link from 'next/link';
import type { ReactNode } from 'react';

export interface ScryButtonProps {
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'primary-inverted' | 'secondary' | 'secondary-on-dark' | 'soft';
  size?: 'md' | 'sm';
  children: ReactNode;
  className?: string;
}

/**
 * Shared Scry button primitive used on landing and across inner app pages.
 * Strictly enforces zero background and zero stroke/border on all secondary buttons.
 */
export function ScryButton({
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  children,
  className = '',
}: ScryButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-4 text-[13px]'
      : 'min-h-[50px] px-6 text-[14px]';

  let variantClass = '';
  if (variant === 'primary') {
    variantClass =
      'rounded-[18px] bg-[#16A34A] text-white hover:bg-[#12853C] hover:shadow-[0_10px_26px_rgba(13,59,34,0.18)] active:scale-[0.98]';
  } else if (variant === 'primary-inverted') {
    variantClass =
      'rounded-[18px] bg-white text-[#0D3B22] hover:bg-[#EAF8EE] hover:shadow-[0_10px_26px_rgba(9,36,22,0.18)] active:scale-[0.98]';
  } else if (variant === 'soft') {
    variantClass =
      'rounded-[14px] bg-[#EAF8EE] text-[#0D3B22] hover:bg-[#D7F2DF] active:scale-[0.98]';
  } else if (variant === 'secondary') {
    // Strictly NO background and NO stroke/border
    variantClass =
      'bg-transparent border-0 shadow-none px-3 text-[#0D3B22] hover:text-[#16A34A]';
  } else if (variant === 'secondary-on-dark') {
    // Strictly NO background and NO stroke/border
    variantClass =
      'bg-transparent border-0 shadow-none px-3 text-white hover:text-[#B9F8AC]';
  }

  const classes = `group inline-flex items-center justify-center gap-2.5 font-semibold leading-none transition-all duration-200 cursor-pointer ${sizeClass} ${variantClass} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={classes}>
      {children}
    </button>
  );
}
