import React, { useEffect, useState } from 'react';

export interface HighlighterColor {
  id: string;
  label: string;
  swatch: string;
}

/**
 * Classic fluorescent & pastel highlighter colors used in real stationery markers.
 */
export const HIGHLIGHTER_PALETTE: HighlighterColor[] = [
  { id: '#FFF04D', label: 'Amarillo flúor', swatch: '#FFF04D' },
  { id: '#9BFF66', label: 'Verde lima', swatch: '#9BFF66' },
  { id: '#FF7EC8', label: 'Rosado destacador', swatch: '#FF7EC8' },
  { id: '#FFA94D', label: 'Naranjo flúor', swatch: '#FFA94D' },
  { id: '#66E3FF', label: 'Celeste destacador', swatch: '#66E3FF' },
  { id: '#C89BFF', label: 'Lila destacador', swatch: '#C89BFF' },
];

export interface TextFormatStyle {
  underline: boolean;
  overline: boolean;
  strikethrough: boolean;
  highlightColor: string; // '' = sin destacado, o hex de HIGHLIGHTER_PALETTE
}

export const DEFAULT_TEXT_FORMAT: TextFormatStyle = {
  underline: false,
  overline: false,
  strikethrough: false,
  highlightColor: '',
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(255, 240, 77, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getTextFormatCss(fmt: TextFormatStyle): React.CSSProperties {
  const lines: string[] = [];
  if (fmt.underline) lines.push('underline');
  if (fmt.overline) lines.push('overline');
  if (fmt.strikethrough) lines.push('line-through');

  const style: React.CSSProperties = {
    textDecorationLine: lines.length > 0 ? lines.join(' ') : 'none',
    textDecorationThickness: lines.length > 0 ? '1.6px' : undefined,
    textUnderlineOffset: fmt.underline ? '4px' : undefined,
  };

  if (fmt.highlightColor) {
    style.backgroundColor = hexToRgba(fmt.highlightColor, 0.24);
  }

  return style;
}

export function usePageTextFormat(
  pageId: string
): [TextFormatStyle, React.Dispatch<React.SetStateAction<TextFormatStyle>>] {
  const storageKey = `vela-text-fmt-${pageId}`;

  const [format, setFormat] = useState<TextFormatStyle>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return DEFAULT_TEXT_FORMAT;
      const parsed = JSON.parse(raw) as Partial<TextFormatStyle>;
      return {
        underline: !!parsed.underline,
        overline: !!parsed.overline,
        strikethrough: !!parsed.strikethrough,
        highlightColor: typeof parsed.highlightColor === 'string' ? parsed.highlightColor : '',
      };
    } catch {
      return DEFAULT_TEXT_FORMAT;
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setFormat(DEFAULT_TEXT_FORMAT);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<TextFormatStyle>;
      setFormat({
        underline: !!parsed.underline,
        overline: !!parsed.overline,
        strikethrough: !!parsed.strikethrough,
        highlightColor: typeof parsed.highlightColor === 'string' ? parsed.highlightColor : '',
      });
    } catch {
      setFormat(DEFAULT_TEXT_FORMAT);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      const isDefault =
        !format.underline &&
        !format.overline &&
        !format.strikethrough &&
        !format.highlightColor;
      if (isDefault) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(format));
    } catch {
      // ignore storage errors
    }
  }, [format, storageKey]);

  return [format, setFormat];
}
