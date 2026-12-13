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
    variant === 'dark' ? 'text-[#9EC4AE] hover:text-white' : 'text-[#5A7063] hover:text-[#0D3B22]';
  const dotClass = variant === 'dark' ? 'bg-[#4CD63C]' : 'bg-[#16A34A]';

  return (
    <div className={`inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium ${className}`}>
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
      <a
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noopener noreferrer"
        className={`underline decoration-current/30 underline-offset-2 transition-colors ${textClass}`}
      >
        Powered by CoinGecko
      </a>
      {showGeckoTerminal && (
        <>
          <span className={variant === 'dark' ? 'text-[#4D735D]' : 'text-[#A8BDB0]'}>/</span>
          <a
            href="https://www.geckoterminal.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`underline decoration-current/30 underline-offset-2 transition-colors ${textClass}`}
          >
            On-chain data by GeckoTerminal
          </a>
        </>
      )}
    </div>
  );
}
