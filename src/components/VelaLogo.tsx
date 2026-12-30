import React from 'react';

interface VelaLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

/**
 * Bespoke futuristic geometric mark for Vela Studio.
 * Combines a precision chamfered orbital frame with a stylized sail / compass vector.
 */
export const VelaMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="vela-grad-bg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95" />
        <stop offset="100%" stopColor="var(--sage)" stopOpacity="0.88" />
      </linearGradient>
    </defs>
    {/* Chamfered futuristic tile */}
    <rect
      x="2"
      y="2"
      width="36"
      height="36"
      rx="10"
      fill="url(#vela-grad-bg)"
    />
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="9"
      stroke="white"
      strokeOpacity="0.28"
      strokeWidth="1"
    />
    {/* Crisp orbital arc */}
    <path
      d="M11 26.5C14.5 29 22 29.8 29 24.5"
      stroke="var(--accent-fg)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.7"
    />
    {/* Primary geometric sail / V vector */}
    <path
      d="M12.5 13.5L20 27.5L27.5 11.5L21 19L12.5 13.5Z"
      fill="var(--accent-fg)"
    />
    {/* Precision apex node */}
    <circle cx="27.5" cy="11.5" r="2" fill="var(--accent-fg)" />
  </svg>
);

export const VelaLogo: React.FC<VelaLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const iconClass = size === 'lg' ? 'w-11 h-11 sm:w-12 sm:h-12' : size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';
  const titleClass =
    size === 'lg'
      ? 'text-4xl sm:text-5xl tracking-[-0.04em]'
      : size === 'sm'
      ? 'text-base tracking-[-0.03em]'
      : 'text-xl tracking-[-0.035em]';
  const subClass =
    size === 'lg'
      ? 'text-xs sm:text-sm tracking-[0.22em]'
      : 'text-[9px] tracking-[0.2em]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <VelaMark className={`${iconClass} shrink-0 drop-shadow-xs`} />
      {showWordmark && (
        <span className="inline-flex items-baseline gap-1.5 leading-none">
          <span className={`font-display font-bold text-[var(--text-primary)] ${titleClass}`}>
            Vela
          </span>
          <span className={`font-semibold uppercase text-[var(--accent)] ${subClass}`}>
            Studio
          </span>
        </span>
      )}
    </span>
  );
};
