import React from 'react';

interface AivoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', number> = {
  sm: 24,
  md: 32,
  lg: 42,
};

export const AivoraLogo: React.FC<AivoraLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const px = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="61" height="61" rx="8" fill="#161513" stroke="#D5B477" strokeOpacity="0.55" strokeWidth="2" />
        {/* Architectural 'A' apex */}
        <path
          d="M32 13L49.5 49.5H41.8L32 28.4L22.2 49.5H14.5L32 13Z"
          fill="#F4F0E8"
        />
        {/* Champagne gold crossbar */}
        <path d="M23.5 39.5H40.5L38.2 44.2H25.8L23.5 39.5Z" fill="#D5B477" />
        {/* Keystone apex diamond */}
        <path d="M32 7.5L35.8 12L32 16.5L28.2 12L32 7.5Z" fill="#D5B477" />
      </svg>

      {showWordmark && (
        <span className="flex flex-col text-left leading-none">
          <span
            className={`font-display font-semibold tracking-tight text-[#F4F0E8] ${
              size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl'
            }`}
          >
            AIVORA
          </span>
          {showTagline && (
            <span className="mt-0.5 font-mono text-[9px] tracking-[0.18em] text-[#D5B477] uppercase">
              Intelligence Behind Every Event
            </span>
          )}
        </span>
      )}
    </span>
  );
};
