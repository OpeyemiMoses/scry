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
 * Shared Scry button primitive.
 * Secondary buttons strictly have ZERO background and ZERO stroke/border,
 * and draw a smooth left-to-right underline on hover.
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
  const isSecondary = variant === 'secondary' || variant === 'secondary-on-dark';

  const sizeClass = isSecondary
    ? size === 'sm'
      ? 'py-1.5 text-[13.5px]'
      : 'py-2 text-[14.5px]'
    : size === 'sm'
      ? 'min-h-[42px] px-5 text-[13.5px]'
      : 'min-h-[50px] px-6 text-[14.5px]';

  let variantClass = '';
  if (variant === 'primary') {
    variantClass =
      'scry-btn-primary rounded-[16px] bg-[#16A34A] text-white hover:-translate-y-0.5 hover:bg-[#138A3E] hover:shadow-[0_12px_28px_rgba(22,163,74,0.24)] active:translate-y-0 active:scale-[0.98]';
  } else if (variant === 'primary-inverted') {
    variantClass =
      'scry-btn-inverted rounded-[16px] bg-white text-[#0D3B22] hover:-translate-y-0.5 hover:bg-[#F7F9F8] hover:shadow-[0_12px_28px_rgba(9,36,22,0.20)] active:translate-y-0 active:scale-[0.98]';
  } else if (variant === 'soft') {
    variantClass =
      'rounded-[14px] bg-[#F3F6F4] text-[#0D3B22] hover:bg-[#E7F5EB] hover:text-[#0D3B22] active:scale-[0.98]';
  } else if (variant === 'secondary') {
    // Strictly ZERO background and ZERO stroke/border, left-to-right animated underline
    variantClass =
      'scry-underline-draw bg-transparent border-0 shadow-none px-0.5 text-[#0D3B22] hover:text-[#16A34A]';
  } else if (variant === 'secondary-on-dark') {
    // Strictly ZERO background and ZERO stroke/border, left-to-right animated underline
    variantClass =
      'scry-underline-draw bg-transparent border-0 shadow-none px-0.5 text-white hover:text-[#C8F7C5]';
  }

  const classes = `group inline-flex items-center justify-center gap-2 font-semibold leading-none transition-all duration-300 ease-out cursor-pointer ${sizeClass} ${variantClass} ${className}`;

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
