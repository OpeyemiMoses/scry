import { useId } from 'react';

export interface ScryLogoProps {
  variant?: 'lockup' | 'mark' | 'wordmark';
  theme?: 'light' | 'dark' | 'mono';
  height?: number;
  className?: string;
}

export function ScryLogo({
  variant = 'lockup',
  theme = 'light',
  height = 36,
  className,
}: ScryLogoProps) {
  const uid = useId().replace(/:/g, '');
  const sliceMaskId = `scry-slice-${uid}`;
  const rClipId = `scry-rclip-${uid}`;

  const backFrameColor =
    theme === 'dark' ? '#FFFFFF' : theme === 'mono' ? '#0D3B22' : '#16A34A';
  const frontFrameColor = theme === 'mono' ? '#0D3B22' : '#4CD63C';
  const cutoutColor = theme === 'dark' ? '#0D3B22' : '#FFFFFF';
  const diamondColor = theme === 'dark' ? '#FFFFFF' : '#0D3B22';
  const wordmarkColor = theme === 'dark' ? '#FFFFFF' : '#0D3B22';
  const rAccentColor = theme === 'mono' ? '#0D3B22' : '#4CD63C';

  if (variant === 'mark') {
    return (
      <svg
        width={height}
        height={height}
        viewBox="0 0 72 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="Scry symbol"
      >
        <path
          d="M 14 6 L 64 20 L 64 68 L 14 54 Z"
          fill="none"
          stroke={backFrameColor}
          strokeWidth="8.5"
          strokeLinejoin="miter"
        />
        <path
          d="M 14 20 L 56 8 L 56 56 L 14 68 Z"
          fill="none"
          stroke={frontFrameColor}
          strokeWidth="8.5"
          strokeLinejoin="miter"
        />
        <rect x="10" y="15" width="9" height="9" fill={cutoutColor} />
        <rect x="51" y="51" width="9" height="9" fill={cutoutColor} />
        <polygon points="36,27 46,37 36,47 26,37" fill={diamondColor} />
      </svg>
    );
  }

  if (variant === 'wordmark') {
    const width = Math.round((144 / 64) * height);
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 144 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="scry"
      >
        <defs>
          <mask id={sliceMaskId}>
            <rect x="0" y="0" width="144" height="64" fill="white" />
            <polygon points="0,48 128,12 129,15.6 1,51.6" fill="black" />
          </mask>
          <clipPath id={rClipId}>
            <polygon points="78,6 104,6 104,22 78,29" />
          </clipPath>
        </defs>
        <g
          mask={`url(#${sliceMaskId})`}
          fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
          fontWeight="700"
          fontSize="54"
          letterSpacing="-2.2"
        >
          <text x="6" y="49" fill={wordmarkColor}>
            scry
          </text>
        </g>
        <g
          clipPath={`url(#${rClipId})`}
          fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
          fontWeight="700"
          fontSize="54"
          letterSpacing="-2.2"
        >
          <text x="6" y="49" fill={rAccentColor}>
            scry
          </text>
        </g>
      </svg>
    );
  }

  const width = Math.round((240 / 80) * height);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 240 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="scry"
    >
      <defs>
        <mask id={sliceMaskId}>
          <rect x="0" y="0" width="240" height="80" fill="white" />
          <polygon points="78,56 206,20 207,23.6 79,59.6" fill="black" />
        </mask>
        <clipPath id={rClipId}>
          <polygon points="158,14 184,14 184,30 158,37" />
        </clipPath>
      </defs>
      <g transform="translate(4, 4)">
        <path
          d="M 12 4 L 60 17 L 60 64 L 12 51 Z"
          fill="none"
          stroke={backFrameColor}
          strokeWidth="8.2"
          strokeLinejoin="miter"
        />
        <path
          d="M 12 17 L 52 6 L 52 53 L 12 64 Z"
          fill="none"
          stroke={frontFrameColor}
          strokeWidth="8.2"
          strokeLinejoin="miter"
        />
        <rect x="8" y="12.5" width="8.8" height="8.8" fill={cutoutColor} />
        <rect x="47.5" y="47.5" width="8.8" height="8.8" fill={cutoutColor} />
        <polygon points="33,24 43,34 33,44 23,34" fill={diamondColor} />
      </g>
      <g
        mask={`url(#${sliceMaskId})`}
        fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
        fontWeight="700"
        fontSize="54"
        letterSpacing="-2.2"
      >
        <text x="84" y="57" fill={wordmarkColor}>
          scry
        </text>
      </g>
      <g
        clipPath={`url(#${rClipId})`}
        fontFamily='var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, -apple-system, sans-serif'
        fontWeight="700"
        fontSize="54"
        letterSpacing="-2.2"
      >
        <text x="84" y="57" fill={rAccentColor}>
          scry
        </text>
      </g>
    </svg>
  );
}
