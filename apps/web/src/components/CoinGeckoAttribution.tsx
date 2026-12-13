export function CoinGeckoAttribution({
  variant = 'light',
  showGeckoTerminal = false,
  className = '',
}: {
  variant?: 'light' | 'dark';
  showGeckoTerminal?: boolean;
  className?: string;
}) {
  const textClass =
    variant === 'dark'
      ? 'text-[#CBE6D4] hover:text-white'
      : 'text-[#556B5E] hover:text-[#0D3B22]';

  return (
    <div className={`inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-medium ${className}`}>
      <a
        href="https://www.coingecko.com"
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-2 transition-colors ${textClass}`}
      >
        <img
          src="/brands/coingecko-mark.svg"
          alt="CoinGecko logo"
          width={18}
          height={18}
          className="h-[18px] w-[18px] shrink-0 rounded-full"
        />
        <span>Powered by CoinGecko</span>
      </a>
      {showGeckoTerminal && (
        <>
          <span className={variant === 'dark' ? 'text-white/30' : 'text-[#C5CFC9]'}>/</span>
          <a
            href="https://www.geckoterminal.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`transition-colors ${textClass}`}
          >
            GeckoTerminal
          </a>
        </>
      )}
    </div>
  );
}
