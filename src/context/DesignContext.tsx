import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  BoardStyleId,
  BorderStyleId,
  darkenHex,
  DEFAULT_DESIGN,
  DesignPreferences,
  FONT_OPTIONS,
  FontChoiceId,
  hexToRgba,
  isDarkColor,
  lightenHex,
  VINTAGE_PALETTES,
  VintagePaletteId,
  WALLPAPERS,
  WallpaperId,
} from '../lib/designThemes';

interface DesignContextValue {
  design: DesignPreferences;
  setPalette: (paletteId: VintagePaletteId) => void;
  setCustomAccent: (hex: string | null) => void;
  setCustomBg: (hex: string | null) => void;
  setCustomText: (hex: string | null) => void;
  setCustomPaper: (hex: string | null) => void;
  setCustomBoardBg: (hex: string | null) => void;
  setBoardStyle: (style: BoardStyleId) => void;
  setWallpaper: (wallpaperId: WallpaperId) => void;
  setBorderStyle: (borderStyle: BorderStyleId) => void;
  setPaperFont: (font: 'serif' | 'sans') => void;
  setFontId: (fontId: FontChoiceId) => void;
  randomizeDesign: () => void;
  resetDesign: () => void;
  activeAccent: string;
  activeBg: string;
  activeText: string;
  activePaperBg: string;
  activePaperInk: string;
  activeBoardBg: string;
  activeBoardBorder: string;
  activeBoardInk: string;
  activeBoardCssStyle: React.CSSProperties;
}

const STORAGE_KEY = 'vela-design-v2';
const DesignContext = createContext<DesignContextValue | null>(null);

function normalizeDesign(parsed: Partial<DesignPreferences>): DesignPreferences {
  return {
    paletteId: parsed.paletteId || DEFAULT_DESIGN.paletteId,
    customAccent: parsed.customAccent || null,
    customBg: parsed.customBg || null,
    customText: parsed.customText || null,
    customPaper: parsed.customPaper || null,
    customBoardBg: parsed.customBoardBg || null,
    boardStyle: parsed.boardStyle || DEFAULT_DESIGN.boardStyle,
    syncedTheme:
      parsed.syncedTheme === 'light' || parsed.syncedTheme === 'dark'
        ? parsed.syncedTheme
        : null,
    wallpaperId: parsed.wallpaperId || DEFAULT_DESIGN.wallpaperId,
    borderStyle: parsed.borderStyle || DEFAULT_DESIGN.borderStyle,
    paperFont: parsed.paperFont === 'serif' ? 'serif' : 'sans',
    fontId: parsed.fontId || DEFAULT_DESIGN.fontId,
  };
}

function buildBoardCssStyle(
  boardStyle: BoardStyleId,
  boardBg: string,
  boardBorder: string,
  accent: string,
  isDark: boolean
): React.CSSProperties {
  const dotAlpha = isDark ? 0.24 : 0.18;
  const lineAlpha = isDark ? 0.06 : 0.07;
  const accentDot = hexToRgba(accent, dotAlpha);
  const accentGlow = hexToRgba(accent, isDark ? 0.16 : 0.11);
  const gridLine = isDark ? `rgba(255,255,255,${lineAlpha})` : `rgba(15,23,42,${lineAlpha})`;

  let backgroundImage = 'none';
  let backgroundSize = 'auto';

  switch (boardStyle) {
    case 'grid':
      backgroundImage = `linear-gradient(to right, ${gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${gridLine} 1px, transparent 1px)`;
      backgroundSize = '28px 28px';
      break;
    case 'blueprint':
      backgroundImage = `linear-gradient(to right, ${hexToRgba(accent, isDark ? 0.16 : 0.12)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(accent, isDark ? 0.16 : 0.12)} 1px, transparent 1px), linear-gradient(to right, ${hexToRgba(accent, isDark ? 0.08 : 0.06)} 1px, transparent 1px), linear-gradient(to bottom, ${hexToRgba(accent, isDark ? 0.08 : 0.06)} 1px, transparent 1px)`;
      backgroundSize = '112px 112px, 112px 112px, 28px 28px, 28px 28px';
      break;
    case 'aurora':
      backgroundImage = `radial-gradient(ellipse at 16% 12%, ${hexToRgba(accent, isDark ? 0.24 : 0.18)}, transparent 54%), radial-gradient(ellipse at 86% 88%, rgba(99,102,241,${isDark ? 0.22 : 0.12}), transparent 56%)`;
      backgroundSize = '100% 100%';
      break;
    case 'solid':
      backgroundImage = 'none';
      backgroundSize = 'auto';
      break;
    case 'cork':
      backgroundImage = `radial-gradient(${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(60,38,18,0.14)'} 1px, transparent 1px), radial-gradient(${isDark ? 'rgba(0,0,0,0.22)' : 'rgba(60,38,18,0.08)'} 1.3px, transparent 1.3px)`;
      backgroundSize = '18px 18px, 29px 29px';
      break;
    case 'dots':
    default:
      backgroundImage = `radial-gradient(${accentDot} 1.05px, transparent 1.05px), linear-gradient(to right, ${gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${gridLine} 1px, transparent 1px), radial-gradient(ellipse at 50% 0%, ${accentGlow}, transparent 65%)`;
      backgroundSize = '24px 24px, 72px 72px, 72px 72px, 100% 100%';
      break;
  }

  return {
    backgroundColor: boardBg,
    backgroundImage,
    backgroundSize,
    backgroundPosition: '0 0',
    borderColor: boardBorder,
  };
}

export const DesignProvider: React.FC<{
  theme: 'light' | 'dark';
  remoteDesignJson?: string;
  onSaveRemoteDesign?: (json: string) => void;
  onSyncRemoteTheme?: (theme: 'light' | 'dark') => void;
  children: React.ReactNode;
}> = ({ theme, remoteDesignJson, onSaveRemoteDesign, onSyncRemoteTheme, children }) => {
  const [design, setDesign] = useState<DesignPreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return normalizeDesign(JSON.parse(raw) as Partial<DesignPreferences>);
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_DESIGN;
  });

  const lastRemoteAppliedRef = useRef<string>('');
  const remoteSaveTimerRef = useRef<number | null>(null);
  const saveRemoteRef = useRef(onSaveRemoteDesign);
  saveRemoteRef.current = onSaveRemoteDesign;
  const syncThemeRef = useRef(onSyncRemoteTheme);
  syncThemeRef.current = onSyncRemoteTheme;

  // Apply remote design changes arriving from another device (iPad <-> PC)
  useEffect(() => {
    if (!remoteDesignJson || remoteDesignJson === lastRemoteAppliedRef.current) return;
    try {
      const parsed = normalizeDesign(JSON.parse(remoteDesignJson) as Partial<DesignPreferences>);
      const serialized = JSON.stringify(parsed);
      lastRemoteAppliedRef.current = serialized;
      try {
        localStorage.setItem(STORAGE_KEY, serialized);
      } catch {
        // ignore storage errors
      }
      setDesign((prev) => (JSON.stringify(prev) === serialized ? prev : parsed));
      if (parsed.syncedTheme && parsed.syncedTheme !== theme) {
        syncThemeRef.current?.(parsed.syncedTheme);
      }
    } catch {
      // ignore malformed remote json
    }
  }, [remoteDesignJson, theme]);

  const scheduleRemoteSave = useCallback((next: DesignPreferences) => {
    const serialized = JSON.stringify(next);
    if (serialized === lastRemoteAppliedRef.current) return;
    lastRemoteAppliedRef.current = serialized;
    if (remoteSaveTimerRef.current) {
      window.clearTimeout(remoteSaveTimerRef.current);
    }
    remoteSaveTimerRef.current = window.setTimeout(() => {
      remoteSaveTimerRef.current = null;
      saveRemoteRef.current?.(serialized);
    }, 450);
  }, []);

  useEffect(() => {
    return () => {
      if (remoteSaveTimerRef.current) {
        window.clearTimeout(remoteSaveTimerRef.current);
      }
    };
  }, []);

  const updateDesign = useCallback(
    (updater: (prev: DesignPreferences) => DesignPreferences) => {
      setDesign((prev) => {
        const next = updater({ ...prev, syncedTheme: theme });
        if (JSON.stringify(next) !== JSON.stringify(prev)) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          scheduleRemoteSave(next);
        }
        return next;
      });
    },
    [scheduleRemoteSave, theme]
  );

  const palette = useMemo(
    () => VINTAGE_PALETTES.find((p) => p.id === design.paletteId) || VINTAGE_PALETTES[0],
    [design.paletteId]
  );

  const tokens = theme === 'dark' ? palette.dark : palette.light;
  const activeBg = design.customBg || tokens.surfaceCanvas;
  const bgIsDark = isDarkColor(activeBg);

  const surfaceSidebar = design.customBg ? darkenHex(design.customBg, 0.22) : tokens.surfaceSidebar;
  const surfacePanel = design.customBg
    ? bgIsDark
      ? darkenHex(design.customBg, 0.08)
      : lightenHex(design.customBg, 0.35)
    : tokens.surfacePanel;
  const surfaceSubtle = design.customBg
    ? bgIsDark
      ? lightenHex(design.customBg, 0.1)
      : darkenHex(design.customBg, 0.06)
    : tokens.surfaceSubtle;
  const borderHairline = design.customBg
    ? bgIsDark
      ? lightenHex(design.customBg, 0.24)
      : darkenHex(design.customBg, 0.18)
    : tokens.borderHairline;

  const activeText = design.customText || (design.customBg ? (bgIsDark ? '#FFFFFF' : '#181818') : tokens.textPrimary);
  const textSecondary = design.customText
    ? hexToRgba(design.customText, 0.88)
    : design.customBg
    ? bgIsDark
      ? 'rgba(255,255,255,0.88)'
      : 'rgba(24,24,24,0.82)'
    : tokens.textSecondary;
  const textMuted = design.customText
    ? hexToRgba(design.customText, 0.72)
    : design.customBg
    ? bgIsDark
      ? 'rgba(255,255,255,0.72)'
      : 'rgba(24,24,24,0.62)'
    : tokens.textMuted;

  const activeAccent = design.customAccent || tokens.accent;
  const activeAccentHover = design.customAccent ? darkenHex(design.customAccent, 0.14) : tokens.accentHover;

  const activePaperBg = design.customPaper || surfacePanel;
  const paperIsDark = isDarkColor(activePaperBg);
  const activePaperInk = design.customPaper
    ? paperIsDark
      ? '#FFFFFF'
      : '#1E1B18'
    : activeText;
  const paperMuted = paperIsDark ? 'rgba(255,255,255,0.68)' : 'rgba(42,33,27,0.6)';
  const paperBorder = paperIsDark ? 'rgba(255,255,255,0.22)' : 'rgba(42,33,27,0.2)';

  const activeBoardBg =
    design.customBoardBg ||
    (design.customBg ? darkenHex(design.customBg, 0.14) : tokens.boardBg);
  const boardIsDark = isDarkColor(activeBoardBg);
  const activeBoardBorder = design.customBoardBg
    ? boardIsDark
      ? lightenHex(design.customBoardBg, 0.18)
      : darkenHex(design.customBoardBg, 0.2)
    : design.customBg
    ? darkenHex(design.customBg, 0.32)
    : tokens.boardBorder;
  const activeBoardInk = boardIsDark ? '#F1F5F9' : '#0F172A';
  const activeBoardCssStyle = useMemo(
    () =>
      buildBoardCssStyle(
        design.boardStyle || 'dots',
        activeBoardBg,
        activeBoardBorder,
        activeAccent,
        boardIsDark
      ),
    [activeAccent, activeBoardBg, activeBoardBorder, boardIsDark, design.boardStyle]
  );

  const wallpaperDef = useMemo(
    () => WALLPAPERS.find((w) => w.id === design.wallpaperId) || WALLPAPERS[0],
    [design.wallpaperId]
  );

  const fontDef = useMemo(
    () => FONT_OPTIONS.find((f) => f.id === design.fontId) || FONT_OPTIONS[0],
    [design.fontId]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--surface-canvas', activeBg);
    root.style.setProperty('--surface-sidebar', surfaceSidebar);
    root.style.setProperty('--surface-panel', surfacePanel);
    root.style.setProperty('--surface-subtle', surfaceSubtle);
    root.style.setProperty('--border-hairline', borderHairline);
    root.style.setProperty('--text-primary', activeText);
    root.style.setProperty('--text-secondary', textSecondary);
    root.style.setProperty('--text-muted', textMuted);
    root.style.setProperty('--accent', activeAccent);
    root.style.setProperty('--accent-hover', activeAccentHover);
    root.style.setProperty('--accent-fg', isDarkColor(activeAccent) ? '#FFFFFF' : '#1A1412');
    root.style.setProperty('--accent-soft', hexToRgba(activeAccent, bgIsDark ? 0.24 : 0.13));
    root.style.setProperty('--sage', tokens.sage);

    // Dynamic writing paper tokens (independent from desk background when customPaper is set)
    root.style.setProperty('--paper-bg', activePaperBg);
    root.style.setProperty('--paper-ink', activePaperInk);
    root.style.setProperty('--paper-muted', paperMuted);
    root.style.setProperty('--paper-border', paperBorder);

    // Dynamic theme-matched board surface tokens
    root.style.setProperty('--board-bg', activeBoardBg);
    root.style.setProperty('--board-border', activeBoardBorder);
    root.style.setProperty('--board-ink', activeBoardInk);

    // Adaptive ruling/grid/dot contrast matched to the writing paper color
    root.style.setProperty('--rule-color', paperIsDark ? 'rgba(255,255,255,0.22)' : 'rgba(90,76,60,0.24)');
    root.style.setProperty('--grid-color', paperIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(90,76,60,0.15)');
    root.style.setProperty('--dot-color', paperIsDark ? 'rgba(255,255,255,0.3)' : 'rgba(80,68,54,0.34)');

    // Apply selected typography cleanly across headings & body
    root.style.setProperty('--font-sans', fontDef.family);
    root.style.setProperty('--font-paper-serif', fontDef.family);
    root.style.setProperty('--font-display', fontDef.family);

    const wpBg = theme === 'dark' ? wallpaperDef.previewStyle.dark : wallpaperDef.previewStyle.light;
    root.style.setProperty('--app-wallpaper', wpBg);
    root.style.setProperty('--app-wallpaper-size', wallpaperDef.size || 'auto');
    root.setAttribute('data-palette', design.paletteId);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', surfaceSidebar);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
    } catch {
      // ignore storage errors
    }
  }, [
    activeAccent,
    activeAccentHover,
    activeBg,
    activeBoardBg,
    activeBoardBorder,
    activeBoardInk,
    activePaperBg,
    activePaperInk,
    activeText,
    bgIsDark,
    borderHairline,
    design,
    fontDef,
    paperBorder,
    paperIsDark,
    paperMuted,
    surfacePanel,
    surfaceSidebar,
    surfaceSubtle,
    textMuted,
    textSecondary,
    theme,
    tokens.sage,
    wallpaperDef,
  ]);

  const setPalette = useCallback((paletteId: VintagePaletteId) => {
    updateDesign((prev) => ({
      ...prev,
      paletteId,
      customAccent: null,
      customBg: null,
      customText: null,
      customBoardBg: null,
    }));
  }, [updateDesign]);

  const setCustomAccent = useCallback((customAccent: string | null) => {
    updateDesign((prev) => ({ ...prev, customAccent }));
  }, [updateDesign]);

  const setCustomBg = useCallback((customBg: string | null) => {
    updateDesign((prev) => ({ ...prev, customBg }));
  }, [updateDesign]);

  const setCustomText = useCallback((customText: string | null) => {
    updateDesign((prev) => ({ ...prev, customText }));
  }, [updateDesign]);

  const setCustomPaper = useCallback((customPaper: string | null) => {
    updateDesign((prev) => ({ ...prev, customPaper }));
  }, [updateDesign]);

  const setCustomBoardBg = useCallback((customBoardBg: string | null) => {
    updateDesign((prev) => ({ ...prev, customBoardBg }));
  }, [updateDesign]);

  const setBoardStyle = useCallback((boardStyle: BoardStyleId) => {
    updateDesign((prev) => ({ ...prev, boardStyle }));
  }, [updateDesign]);

  const setWallpaper = useCallback((wallpaperId: WallpaperId) => {
    updateDesign((prev) => ({ ...prev, wallpaperId }));
  }, [updateDesign]);

  const setBorderStyle = useCallback((borderStyle: BorderStyleId) => {
    updateDesign((prev) => ({ ...prev, borderStyle }));
  }, [updateDesign]);

  const setPaperFont = useCallback((paperFont: 'serif' | 'sans') => {
    updateDesign((prev) => ({ ...prev, paperFont }));
  }, [updateDesign]);

  const setFontId = useCallback((fontId: FontChoiceId) => {
    updateDesign((prev) => ({ ...prev, fontId }));
  }, [updateDesign]);

  const randomizeDesign = useCallback(() => {
    const p = VINTAGE_PALETTES[Math.floor(Math.random() * VINTAGE_PALETTES.length)];
    const wp = WALLPAPERS[Math.floor(Math.random() * WALLPAPERS.length)];
    const fonts = FONT_OPTIONS.map((f) => f.id);
    const f = fonts[Math.floor(Math.random() * fonts.length)];
    updateDesign((prev) => ({
      ...prev,
      paletteId: p.id,
      wallpaperId: wp.id,
      fontId: f,
      customAccent: null,
      customBg: null,
      customText: null,
      customBoardBg: null,
    }));
  }, [updateDesign]);

  const resetDesign = useCallback(() => {
    updateDesign(() => DEFAULT_DESIGN);
  }, [updateDesign]);

  const value = useMemo<DesignContextValue>(
    () => ({
      design,
      setPalette,
      setCustomAccent,
      setCustomBg,
      setCustomText,
      setCustomPaper,
      setCustomBoardBg,
      setBoardStyle,
      setWallpaper,
      setBorderStyle,
      setPaperFont,
      setFontId,
      randomizeDesign,
      resetDesign,
      activeAccent,
      activeBg,
      activeText,
      activePaperBg,
      activePaperInk,
      activeBoardBg,
      activeBoardBorder,
      activeBoardInk,
      activeBoardCssStyle,
    }),
    [
      activeAccent,
      activeBg,
      activeBoardBg,
      activeBoardBorder,
      activeBoardCssStyle,
      activeBoardInk,
      activePaperBg,
      activePaperInk,
      activeText,
      design,
      randomizeDesign,
      resetDesign,
      setBoardStyle,
      setBorderStyle,
      setCustomAccent,
      setCustomBg,
      setCustomBoardBg,
      setCustomPaper,
      setCustomText,
      setFontId,
      setPalette,
      setPaperFont,
      setWallpaper,
    ]
  );

  return <DesignContext.Provider value={value}>{children}</DesignContext.Provider>;
};

export function useDesign() {
  const ctx = useContext(DesignContext);
  if (!ctx) throw new Error('useDesign must be used within DesignProvider');
  return ctx;
}
