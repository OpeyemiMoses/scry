import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

export const runtime = 'nodejs';

function clampText(input: string, maxLen: number): string {
  const cleaned = input.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 3).trimEnd()}...`;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawTitle = searchParams.get('title') || 'See Beyond the Signal.';
  const rawEyebrow = searchParams.get('eyebrow') || 'VERIFIABLE MARKET INTELLIGENCE';
  const rawSubtitle =
    searchParams.get('subtitle') ||
    'Independent analyst councils, frozen market evidence, and permanent public verification.';
  const rawBadge = searchParams.get('badge') || '';

  const title = clampText(rawTitle, 92);
  const eyebrow = clampText(rawEyebrow, 42).toUpperCase();
  const subtitle = clampText(rawSubtitle, 145);
  const badge = rawBadge ? clampText(rawBadge, 36) : '';

  const titleFontSize =
    title.length > 62 ? 44 : title.length > 42 ? 52 : title.length > 26 ? 58 : 66;

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          position: 'relative',
          overflow: 'hidden',
          padding: '54px 68px 52px 68px',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        {/* Top subtle emerald hairline bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '6px',
            background: 'linear-gradient(90deg, #0D3B22 0%, #16A34A 55%, #4CD63C 100%)',
            display: 'flex',
          }}
        />

        {/* Soft top-right ambient emerald wash */}
        <div
          style={{
            position: 'absolute',
            top: '-140px',
            right: '-110px',
            width: '560px',
            height: '560px',
            borderRadius: '9999px',
            background:
              'radial-gradient(circle, rgba(76,214,60,0.16) 0%, rgba(22,163,74,0.06) 45%, rgba(255,255,255,0) 72%)',
            display: 'flex',
          }}
        />

        {/* Large Scry Refraction Window logo watermark on the right side (reduced opacity) */}
        <div
          style={{
            position: 'absolute',
            right: '-88px',
            top: '36px',
            width: '560px',
            height: '560px',
            opacity: 0.11,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="560"
            height="560"
            viewBox="0 0 72 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 14 6 L 64 20 L 64 68 L 14 54 Z"
              fill="none"
              stroke="#16A34A"
              strokeWidth="8.5"
              strokeLinejoin="miter"
            />
            <path
              d="M 14 20 L 56 8 L 56 56 L 14 68 Z"
              fill="none"
              stroke="#4CD63C"
              strokeWidth="8.5"
              strokeLinejoin="miter"
            />
            <rect x="10" y="15" width="9" height="9" fill="#FFFFFF" />
            <rect x="51" y="51" width="9" height="9" fill="#FFFFFF" />
            <polygon points="36,27 46,37 36,47 26,37" fill="#0D3B22" />
          </svg>
        </div>

        {/* Top-left small Scry logo lockup + optional badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <svg
              width="42"
              height="42"
              viewBox="0 0 72 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 14 6 L 64 20 L 64 68 L 14 54 Z"
                fill="none"
                stroke="#16A34A"
                strokeWidth="8.5"
                strokeLinejoin="miter"
              />
              <path
                d="M 14 20 L 56 8 L 56 56 L 14 68 Z"
                fill="none"
                stroke="#4CD63C"
                strokeWidth="8.5"
                strokeLinejoin="miter"
              />
              <rect x="10" y="15" width="9" height="9" fill="#FFFFFF" />
              <rect x="51" y="51" width="9" height="9" fill="#FFFFFF" />
              <polygon points="36,27 46,37 36,47 26,37" fill="#0D3B22" />
            </svg>
            <div
              style={{
                fontSize: '34px',
                fontWeight: 700,
                color: '#0D3B22',
                letterSpacing: '-0.04em',
                lineHeight: 1,
                display: 'flex',
              }}
            >
              scry
            </div>
          </div>

          {badge ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#EAF8EE',
                border: '1px solid #C5E8CE',
                color: '#15803D',
                padding: '8px 16px',
                borderRadius: '9999px',
                fontSize: '15px',
                fontWeight: 600,
              }}
            >
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '9999px',
                  backgroundColor: '#16A34A',
                  display: 'flex',
                }}
              />
              <span>{badge}</span>
            </div>
          ) : null}
        </div>

        {/* Center-left page text block */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            maxWidth: '790px',
            position: 'relative',
            marginTop: '12px',
          }}
        >
          <div
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: '#16A34A',
              letterSpacing: '0.16em',
              marginBottom: '16px',
              display: 'flex',
            }}
          >
            {eyebrow}
          </div>

          <div
            style={{
              fontSize: `${titleFontSize}px`,
              fontWeight: 700,
              color: '#0D3B22',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              display: 'flex',
            }}
          >
            {title}
          </div>

          <div
            style={{
              marginTop: '20px',
              fontSize: '22px',
              fontWeight: 400,
              color: '#4F675A',
              lineHeight: 1.45,
              maxWidth: '720px',
              display: 'flex',
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom-left: Powered by CoinGecko [logo] x Solana [logo] */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            position: 'relative',
            paddingTop: '20px',
            borderTop: '1px solid #EDF2EE',
            maxWidth: '740px',
          }}
        >
          {/* CoinGecko Official Mark + Attribution */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg
              width="28"
              height="28"
              viewBox="0 0 256 259"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M255.999 128.34C256.319 199.542 199.268 257.52 128.582 257.842C57.8863 258.164 0.321361 200.705 0.00133978 129.503C-0.318681 58.3008 56.7323 0.323582 127.428 0.00126924C198.114 -0.311277 255.679 57.1386 255.999 128.34Z"
                fill="#FFE866"
              />
              <path
                d="M192.916 82.7888C183.626 80.0833 174.006 76.2351 164.25 72.3576C163.688 69.8963 161.525 66.8294 157.142 63.0691C150.77 57.5019 138.804 57.6484 128.466 60.1097C117.052 57.4042 105.773 56.4373 94.951 59.0548C6.45066 83.619 56.6261 143.52 24.1294 203.754C28.7552 213.628 79.7738 261.071 150.702 255.803C150.702 255.803 126.041 196.116 181.696 167.459C226.838 144.224 259.451 101.073 192.906 82.779L192.916 82.7888Z"
                fill="#4BCC00"
              />
              <path
                d="M126.594 59.7482C134.517 62.9151 162.887 72.9963 175.406 76.7793C161.245 56.4169 142.542 57.1533 126.594 59.7482Z"
                fill="#35AF00"
              />
              <path
                d="M134.595 97.1501C134.595 110.922 123.51 122.076 109.846 122.076C96.1825 122.076 85.0981 110.922 85.0981 97.1501C85.0981 83.3786 96.1825 72.2344 109.846 72.2344C123.51 72.2344 134.595 83.3884 134.595 97.1501Z"
                fill="white"
              />
              <path
                d="M223.89 133.022C203.845 147.253 181.026 158.045 148.685 158.045C133.547 158.045 130.473 141.842 120.465 149.782C115.296 153.885 97.0838 163.056 82.6247 162.362C68.0395 161.659 44.7555 153.123 38.2097 122.054C35.6204 153.123 34.3015 176.017 22.7129 202.251C51.1605 244.06 100.761 264.86 150.702 255.814C145.339 218.083 178.078 181.135 196.523 162.226C203.505 155.066 216.888 143.375 223.89 133.022Z"
                fill="#4BCC00"
              />
              <ellipse cx="120.278" cy="96.9795" rx="14.5225" ry="20.3316" fill="#0D1217" />
              <path d="M120.278 96.9774L102.851 85.3594V108.595L120.278 96.9774Z" fill="white" />
            </svg>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '18px',
                color: '#556B5E',
              }}
            >
              <span>Powered by</span>
              <span style={{ fontWeight: 700, color: '#0D3B22' }}>CoinGecko</span>
            </div>
          </div>

          {/* x Divider */}
          <div
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#9AB0A3',
              display: 'flex',
            }}
          >
            x
          </div>

          {/* Solana Official 3-Bar Mark + Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg
              width="26"
              height="21"
              viewBox="0 0 397.7 311.7"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="solGradA" x1="360.88" y1="351.46" x2="141.21" y2="-69.29" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#00FFA3" />
                  <stop offset="1" stopColor="#DC1FFF" />
                </linearGradient>
                <linearGradient id="solGradB" x1="264.83" y1="401.6" x2="45.16" y2="-19.15" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#00FFA3" />
                  <stop offset="1" stopColor="#DC1FFF" />
                </linearGradient>
                <linearGradient id="solGradC" x1="312.55" y1="376.69" x2="92.88" y2="-44.06" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#00FFA3" />
                  <stop offset="1" stopColor="#DC1FFF" />
                </linearGradient>
              </defs>
              <path
                d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z"
                fill="url(#solGradA)"
              />
              <path
                d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z"
                fill="url(#solGradB)"
              />
              <path
                d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z"
                fill="url(#solGradC)"
              />
            </svg>
            <span
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: '#0D3B22',
                display: 'flex',
              }}
            >
              Solana
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      },
    }
  );
}
