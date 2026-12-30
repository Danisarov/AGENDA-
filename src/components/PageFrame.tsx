import React from 'react';
import { BorderStyleId } from '../lib/designThemes';

interface PageFrameProps {
  borderStyle: BorderStyleId;
  className?: string;
}

/**
 * Refined, non-floral vintage architectural frame decorator.
 * Renders cleanly inside any relative overflow-hidden container and stays
 * strictly pointer-events-none so drawing, typing, and swiping are never blocked.
 */
export const PageFrame: React.FC<PageFrameProps> = ({ borderStyle, className = '' }) => {
  if (borderStyle === 'none') return null;

  if (borderStyle === 'thin') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] border border-[var(--border-hairline)] z-[15] print:border-[#8C7A63]/50 ${className}`}
      />
    );
  }

  if (borderStyle === 'thick') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] border-[4px] border-[var(--accent)]/60 z-[15] print:border-[#6A563E] ${className}`}
      />
    );
  }

  if (borderStyle === 'eink-bezel') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] border-[3px] border-[var(--text-primary)]/70 shadow-[inset_0_0_0_2px_var(--surface-canvas)] z-[15] ${className}`}
      />
    );
  }

  if (borderStyle === 'minimal-frame') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] overflow-hidden z-[15] ${className}`}
      >
        <div className="absolute inset-0 rounded-[inherit] border border-[var(--border-hairline)]" />
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-[var(--accent)]" />
      </div>
    );
  }

  if (borderStyle === 'stitched') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-2 rounded-[calc(1rem-6px)] border border-dashed border-[var(--accent)]/55 z-[15] print:border-[#7A6857]/60 ${className}`}
      />
    );
  }

  if (borderStyle === 'double') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] z-[15] ${className}`}
      >
        <div className="absolute inset-0 rounded-[inherit] border border-[var(--border-hairline)] print:border-[#8C7A63]/60" />
        <div className="absolute inset-[7px] rounded-[calc(1rem-6px)] border border-[var(--accent)]/40 print:border-[#8C7A63]/40" />
      </div>
    );
  }

  // 'corners' — crisp typographic editorial corner brackets
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 rounded-[inherit] z-[15] ${className}`}
    >
      <div className="absolute inset-0 rounded-[inherit] border border-[var(--border-hairline)]/60" />
      <span className="absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-[var(--accent)]/75" />
      <span className="absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-[var(--accent)]/75" />
      <span className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 border-[var(--accent)]/75" />
      <span className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 border-[var(--accent)]/75" />
    </div>
  );
};
