import React, { useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Eraser,
  Feather,
  FileX2,
  Highlighter,
  ImagePlus,
  Link2,
  MousePointer2,
  Paintbrush,
  PanelTopClose,
  PanelTopOpen,
  PenLine,
  PenTool,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Strikethrough,
  Tablet,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { HIGHLIGHTER_PALETTE, TextFormatStyle } from '../lib/textFormat';
import { CanvasMode } from '../types';
import { StickerDrawer } from './StickerDrawer';

const OverlineIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="4" x2="19" y2="4" />
    <path d="M7 20l5-12 5 12" />
    <line x1="9" y1="16" x2="15" y2="16" />
  </svg>
);

export const INK_PALETTE = [
  { id: 'auto', label: 'Tinta adaptativa', swatch: '#F5EDE0' },
  { id: '#181818', label: 'Negro tinta', swatch: '#181818' },
  { id: '#FFFFFF', label: 'Blanco tiza', swatch: '#FFFFFF' },
  { id: '#C99B5E', label: 'Latón antiguo', swatch: '#C99B5E' },
  { id: '#A85858', label: 'Burdeos clásico', swatch: '#A85858' },
  { id: '#526B4F', label: 'Verde salvia', swatch: '#526B4F' },
  { id: '#395573', label: 'Azul prusiano', swatch: '#395573' },
  { id: '#B56E4B', label: 'Terracota', swatch: '#B56E4B' },
];

export const PEN_TYPES: { id: CanvasMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'fineliner', label: 'Pluma fina', desc: 'Trazo fino y nítido', icon: <PenLine className="w-4 h-4" /> },
  { id: 'pen', label: 'Bolígrafo', desc: 'Escritura diaria fluida', icon: <PenTool className="w-4 h-4" /> },
  { id: 'calligraphy', label: 'Caligrafía', desc: 'Responde a la presión', icon: <Feather className="w-4 h-4" /> },
  { id: 'brush', label: 'Pincel', desc: 'Suave para bocetos', icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'highlighter', label: 'Resaltador', desc: 'Subrayado translúcido', icon: <Highlighter className="w-4 h-4" /> },
];

interface DrawingToolbarProps {
  mode: CanvasMode;
  setMode: (m: CanvasMode) => void;
  color: string;
  setColor: (c: string) => void;
  width: number;
  setWidth: (w: number) => void;
  opacity?: number;
  setOpacity?: (o: number) => void;
  pencilOnly: boolean;
  setPencilOnly: (v: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearStrokes: () => void;
  strokeCount: number;
  showInsertTools?: boolean;
  showTextTool?: boolean;
  onAddNote?: () => void;
  onAddChecklist?: () => void;
  onAddImageFile?: (file: File) => void;
  onAddLink?: () => void;
  onAddSticker?: (stickerId: string) => void;
  hasClipboardBlock?: boolean;
  onPasteBlock?: () => void;
  headerHidden?: boolean;
  onToggleHeader?: () => void;
  onClearPage?: () => void;
  hasContentToClear?: boolean;
  clearPageTitle?: string;
  clearPageDesc?: string;
  onDeletePage?: () => void;
  deletePageTitle?: string;
  textFormat?: TextFormatStyle;
  onChangeTextFormat?: (next: TextFormatStyle) => void;
}

/**
 * Compact horizontal top toolbar so 100% of the viewport width is dedicated to the writing sheet.
 * Includes an expandable pen configuration panel (type, thickness, opacity, color, palm rejection).
 */
export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  mode,
  setMode,
  color,
  setColor,
  width,
  setWidth,
  opacity = 1,
  setOpacity,
  pencilOnly,
  setPencilOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearStrokes,
  strokeCount,
  showInsertTools = true,
  showTextTool = false,
  onAddNote,
  onAddChecklist,
  onAddImageFile,
  onAddLink,
  onAddSticker,
  hasClipboardBlock = false,
  onPasteBlock,
  headerHidden = false,
  onToggleHeader,
  onClearPage,
  hasContentToClear = false,
  clearPageTitle = '¿Limpiar toda la página?',
  clearPageDesc = 'Se borrará todo el texto escrito, los trazos dibujados y las notas o elementos añadidos en esta hoja.',
  onDeletePage,
  deletePageTitle = 'esta hoja',
  textFormat,
  onChangeTextFormat,
}) => {
  const [stickerOpen, setStickerOpen] = useState(false);
  const [penPanelOpen, setPenPanelOpen] = useState(false);
  const [textMenuOpen, setTextMenuOpen] = useState(false);
  const [barCollapsed, setBarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vela-toolbar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [confirmAction, setConfirmAction] = useState<'clear-page' | 'clear-strokes' | 'delete-page' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const toggleBarCollapsed = () => {
    setBarCollapsed((prev) => {
      const next = !prev;
      if (next) {
        setPenPanelOpen(false);
        setTextMenuOpen(false);
      }
      try {
        localStorage.setItem('vela-toolbar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const activePen = PEN_TYPES.find((p) => p.id === mode);
  const isInkTool = !!activePen;
  const isHighlighter = mode === 'highlighter';
  const activePalette = isHighlighter ? HIGHLIGHTER_PALETTE : INK_PALETTE;
  const displayOpacity = isHighlighter ? Math.max(0.25, Math.min(opacity, 0.65)) : opacity;
  const hasActiveTextFormat = !!(
    textFormat &&
    (textFormat.underline ||
      textFormat.overline ||
      textFormat.strikethrough ||
      textFormat.highlightColor)
  );
  const activeModeLabel =
    mode === 'text'
      ? 'Teclado'
      : mode === 'pointer'
      ? 'Mover'
      : mode === 'eraser'
      ? 'Borrador'
      : activePen?.label || 'Lápiz';

  const selectMode = (nextMode: CanvasMode) => {
    if (nextMode === 'highlighter' && mode === 'highlighter') {
      setTextMenuOpen(false);
      setPenPanelOpen((v) => !v);
      return;
    }
    setMode(nextMode);
    if (
      nextMode === 'highlighter' &&
      !HIGHLIGHTER_PALETTE.some((h) => h.id.toLowerCase() === color.toLowerCase())
    ) {
      setColor(HIGHLIGHTER_PALETTE[0].id);
    }
  };

  const togglePenPanel = () => {
    setTextMenuOpen(false);
    setPenPanelOpen((v) => !v);
  };

  const toggleTextMenu = () => {
    setPenPanelOpen(false);
    setTextMenuOpen((v) => !v);
  };

  const closePopovers = () => {
    setPenPanelOpen(false);
    setTextMenuOpen(false);
  };

  return (
    <>
      <div className="print-hide relative z-40 shrink-0">
        {(penPanelOpen || textMenuOpen) && (
          <div
            className="fixed inset-0 z-30"
            onClick={closePopovers}
            aria-hidden="true"
          />
        )}

        {barCollapsed ? (
          <div
            aria-label="Barra de herramientas contraída"
            className="relative z-40 inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-md px-2 py-1 shadow-sm"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={toggleBarCollapsed}
                title="Expandir barra de lápices y colores"
                aria-label="Expandir barra de herramientas"
                className="h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer shrink-0 transition-colors"
              >
                {activePen ? (
                  activePen.icon
                ) : mode === 'text' ? (
                  <Type className="w-3.5 h-3.5" />
                ) : mode === 'eraser' ? (
                  <Eraser className="w-3.5 h-3.5" />
                ) : (
                  <MousePointer2 className="w-3.5 h-3.5" />
                )}
                <span>Herramientas</span>
                <span className="hidden sm:inline text-[var(--text-muted)] font-normal">
                  · {activeModeLabel}
                </span>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                  style={{
                    background:
                      color === 'auto'
                        ? 'linear-gradient(135deg, #F5EDE0 50%, #2A211B 50%)'
                        : color,
                  }}
                />
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {textFormat && onChangeTextFormat && (
                <button
                  type="button"
                  onClick={toggleTextMenu}
                  title="Opciones de texto (subrayado, tachado, destacador)"
                  aria-label="Opciones de texto"
                  className={`relative w-7 h-7 rounded-lg inline-flex items-center justify-center border cursor-pointer shrink-0 transition-colors ${
                    textMenuOpen || hasActiveTextFormat
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <Underline className="w-3.5 h-3.5" />
                  {hasActiveTextFormat && (
                    <span
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: textFormat.highlightColor || 'var(--accent)',
                      }}
                    />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={togglePenPanel}
                title="Configurar tipo de lápiz y colores"
                aria-label="Colores y lápiz"
                className={`h-7 px-2 rounded-lg inline-flex items-center gap-1 border text-[11px] font-medium cursor-pointer shrink-0 transition-colors ${
                  penPanelOpen
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lápiz</span>
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Deshacer trazo"
                aria-label="Deshacer"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              {onClearPage && (
                <button
                  type="button"
                  disabled={!hasContentToClear && strokeCount === 0}
                  onClick={() => setConfirmAction('clear-page')}
                  title="Limpiar toda la página"
                  aria-label="Limpiar página completa"
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#A85858] hover:bg-[#A85858]/15 disabled:opacity-30 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {onToggleHeader && (
                <button
                  type="button"
                  onClick={onToggleHeader}
                  title={headerHidden ? 'Mostrar encabezado' : 'Ocultar encabezado'}
                  aria-label={headerHidden ? 'Mostrar encabezado' : 'Ocultar encabezado'}
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                    headerHidden
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {headerHidden ? <PanelTopOpen className="w-3.5 h-3.5" /> : <PanelTopClose className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            aria-label="Barra superior de lápiz y herramientas"
            className="relative z-40 flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-md px-1.5 py-1 shadow-sm overflow-x-auto"
          >
            {/* Core modes */}
            <div className="flex items-center gap-0.5 shrink-0">
              {showTextTool && (
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  title="Escribir con teclado"
                  aria-label="Teclado"
                  className={`h-8 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    mode === 'text'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Teclado</span>
                </button>
              )}
              {textFormat && onChangeTextFormat && (
                <button
                  type="button"
                  onClick={toggleTextMenu}
                  title="Formato de texto (subrayado inferior, superior, tachado y destacador)"
                  aria-label="Opciones de texto"
                  aria-expanded={textMenuOpen}
                  className={`relative h-8 w-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    textMenuOpen || hasActiveTextFormat
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Underline className="w-3.5 h-3.5" />
                  {hasActiveTextFormat && (
                    <span
                      className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: textFormat.highlightColor || 'var(--accent)',
                      }}
                    />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode('pointer')}
                title="Seleccionar y mover notas"
                aria-label="Mover"
                className={`h-8 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                  mode === 'pointer'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Mover</span>
              </button>

              <span className="h-4 w-px bg-[var(--border-hairline)]/70 mx-0.5 shrink-0" />

              {PEN_TYPES.map((t) => {
                const active = mode === t.id;
                const isHl = t.id === 'highlighter';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectMode(t.id)}
                    title={
                      isHl && active
                        ? 'Toca de nuevo para cambiar el color del destacador'
                        : `${t.label} — ${t.desc}`
                    }
                    aria-label={t.label}
                    className={`relative w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.icon}
                    {isHl && active && (
                      <span
                        className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-black/30"
                        style={{ backgroundColor: color === 'auto' ? HIGHLIGHTER_PALETTE[0].swatch : color }}
                      />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setMode('eraser')}
                title="Borrador de trazos"
                aria-label="Borrador"
                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  mode === 'eraser'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="h-4 w-px bg-[var(--border-hairline)]/70 mx-0.5 shrink-0" />

            {/* Pen configuration panel button */}
            <button
              type="button"
              onClick={togglePenPanel}
              title="Configuración de tipo de lápiz, grosor, opacidad y color"
              aria-label="Configurar lápiz"
              aria-expanded={penPanelOpen}
              className={`h-8 px-2 rounded-lg inline-flex items-center gap-1 border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                penPanelOpen
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{activePen ? activePen.label : 'Lápiz'}</span>
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                style={{
                  background:
                    color === 'auto'
                      ? 'linear-gradient(135deg, #F5EDE0 50%, #2A211B 50%)'
                      : color,
                }}
              />
              <ChevronDown className={`w-3 h-3 transition-transform ${penPanelOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Apple Pencil palm rejection toggle */}
            <button
              type="button"
              onClick={() => setPencilOnly(!pencilOnly)}
              title={
                pencilOnly
                  ? 'Solo Apple Pencil activo (la palma no raya)'
                  : 'Escribir con dedo y Apple Pencil'
              }
              aria-label={pencilOnly ? 'Solo Apple Pencil' : 'Pencil y dedo'}
              className={`h-8 px-2 rounded-lg inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                pencilOnly
                  ? 'bg-[var(--sage)]/20 text-[var(--sage)] border border-[var(--sage)]/40'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] border border-transparent'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{pencilOnly ? 'Solo lápiz' : 'Lápiz + dedo'}</span>
            </button>

            <span className="h-4 w-px bg-[var(--border-hairline)]/70 mx-0.5 shrink-0" />

            {/* Undo / Redo / Clear */}
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Deshacer trazo"
                aria-label="Deshacer"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title="Rehacer trazo"
                aria-label="Rehacer"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30 cursor-pointer shrink-0"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              {onClearPage ? (
                <button
                  type="button"
                  disabled={!hasContentToClear && strokeCount === 0}
                  onClick={() => setConfirmAction('clear-page')}
                  title="Limpiar toda la página (con confirmación)"
                  aria-label="Limpiar página completa"
                  className="h-7 px-1.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-semibold text-[#A85858] hover:bg-[#A85858]/15 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Limpiar</span>
                </button>
              ) : (
                strokeCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('clear-strokes')}
                    title="Borrar todos los trazos de esta hoja"
                    aria-label="Limpiar trazos"
                    className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#A85858] hover:bg-[#A85858]/15 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )
              )}
              {onDeletePage && (
                <button
                  type="button"
                  onClick={() => setConfirmAction('delete-page')}
                  title={`Eliminar ${deletePageTitle}`}
                  aria-label="Eliminar página"
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[#A85858] hover:bg-[#A85858]/15 cursor-pointer shrink-0"
                >
                  <FileX2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Insert elements */}
            {showInsertTools && (
              <>
                <span className="h-4 w-px bg-[var(--border-hairline)]/70 mx-0.5 shrink-0" />
                <div className="flex items-center gap-0.5 shrink-0 ml-auto">
                  {onAddNote && (
                    <button
                      type="button"
                      onClick={onAddNote}
                      title="Insertar nota adhesiva"
                      aria-label="Insertar nota"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onAddChecklist && (
                    <button
                      type="button"
                      onClick={onAddChecklist}
                      title="Insertar lista"
                      aria-label="Insertar lista"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--sage)] cursor-pointer shrink-0"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onAddImageFile && (
                    <>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onAddImageFile(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        title="Insertar imagen"
                        aria-label="Insertar imagen"
                        className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  {onAddLink && (
                    <button
                      type="button"
                      onClick={onAddLink}
                      title="Insertar enlace"
                      aria-label="Insertar enlace"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onAddSticker && (
                    <button
                      type="button"
                      onClick={() => setStickerOpen(true)}
                      title="Stickers y sellos"
                      aria-label="Stickers y sellos"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] shadow-xs cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {hasClipboardBlock && onPasteBlock && (
                    <button
                      type="button"
                      onClick={onPasteBlock}
                      title="Pegar elemento copiado"
                      aria-label="Pegar"
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--accent)] bg-[var(--accent-soft)] cursor-pointer shrink-0"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </>
            )}

            <span className="h-4 w-px bg-[var(--border-hairline)]/70 mx-0.5 shrink-0" />

            <div className={`flex items-center gap-0.5 shrink-0 ${!showInsertTools ? 'ml-auto' : ''}`}>
              {onToggleHeader && (
                <button
                  type="button"
                  onClick={onToggleHeader}
                  title={headerHidden ? 'Mostrar encabezado' : 'Ocultar encabezado y ver papel completo'}
                  aria-label={headerHidden ? 'Mostrar encabezado' : 'Ocultar encabezado'}
                  className={`h-7 px-1.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                    headerHidden
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {headerHidden ? <PanelTopOpen className="w-3.5 h-3.5" /> : <PanelTopClose className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={toggleBarCollapsed}
                title="Contraer barra de lápices y colores"
                aria-label="Contraer barra"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Floating Text Format Popover ("globo") — never pushes the sheet down */}
        {textMenuOpen && textFormat && onChangeTextFormat && (
          <div
            role="dialog"
            aria-label="Opciones de formato de texto"
            className="absolute left-0 sm:left-16 top-full mt-1.5 z-50 w-[290px] max-w-[92vw] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/98 backdrop-blur-md shadow-2xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Opciones de texto
              </span>
              <button
                type="button"
                onClick={() => setTextMenuOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                aria-label="Cerrar opciones de texto"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeTextFormat({ ...textFormat, underline: !textFormat.underline })}
                title="Subrayado inferior"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  textFormat.underline
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
                <span>Inferior</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTextFormat({ ...textFormat, overline: !textFormat.overline })}
                title="Subrayado superior"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  textFormat.overline
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <OverlineIcon className="w-3.5 h-3.5" />
                <span>Superior</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeTextFormat({ ...textFormat, strikethrough: !textFormat.strikethrough })
                }
                title="Tachado"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  textFormat.strikethrough
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <Strikethrough className="w-3.5 h-3.5" />
                <span>Tachado</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--border-hairline)]/60 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                  <Highlighter className="w-3 h-3" />
                  Destacar texto
                </span>
                {textFormat.highlightColor && (
                  <button
                    type="button"
                    onClick={() => onChangeTextFormat({ ...textFormat, highlightColor: '' })}
                    className="text-[11px] font-medium text-[#A85858] hover:underline cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {HIGHLIGHTER_PALETTE.map((hl) => {
                  const active = textFormat.highlightColor.toLowerCase() === hl.id.toLowerCase();
                  return (
                    <button
                      key={hl.id}
                      type="button"
                      onClick={() =>
                        onChangeTextFormat({
                          ...textFormat,
                          highlightColor: active ? '' : hl.id,
                        })
                      }
                      title={`Destacar texto con ${hl.label}`}
                      aria-label={`Destacar con ${hl.label}`}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        active ? 'scale-115 ring-2 ring-[var(--accent)] border-white' : 'border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hl.swatch }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Floating Pen Settings Popover — never pushes or shrinks the writing sheet */}
        {penPanelOpen && (
          <div
            role="dialog"
            aria-label="Configuración de lápiz y colores"
            className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/98 backdrop-blur-md shadow-2xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center"
          >
            <div className="md:col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Tipo de lápiz
                </p>
                <button
                  type="button"
                  onClick={() => setPenPanelOpen(false)}
                  className="md:hidden p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  aria-label="Cerrar panel de lápiz"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PEN_TYPES.map((t) => {
                  const active = mode === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setMode(t.id);
                        if (
                          t.id === 'highlighter' &&
                          !HIGHLIGHTER_PALETTE.some((h) => h.id.toLowerCase() === color.toLowerCase())
                        ) {
                          setColor(HIGHLIGHTER_PALETTE[0].id);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/50 text-[var(--text-primary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-4 space-y-2">
              <div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span className="font-medium">Grosor del trazo</span>
                  <span className="tabular-nums font-semibold">{width.toFixed(1)} px</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="10"
                  step="0.2"
                  value={width}
                  onChange={(e) => {
                    setWidth(parseFloat(e.target.value));
                    if (!isInkTool) setMode('fineliner');
                  }}
                  className="mt-1 w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              {setOpacity && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="font-medium">Opacidad</span>
                    <span className="tabular-nums font-semibold">{Math.round(displayOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    value={opacity}
                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                    className="mt-1 w-full accent-[var(--accent)] cursor-pointer"
                  />
                </div>
              )}

              <div className="h-7 rounded-lg border border-[var(--border-hairline)]/70 bg-[var(--paper-bg)] flex items-center justify-center px-3 overflow-hidden">
                <svg viewBox="0 0 220 32" className="w-full h-full">
                  <path
                    d="M 10 20 Q 55 4, 110 18 T 210 14"
                    fill="none"
                    stroke={color === 'auto' ? 'var(--paper-ink)' : color}
                    strokeWidth={Math.min(14, mode === 'highlighter' ? width * 2.1 : width * 1.15)}
                    strokeLinecap={mode === 'highlighter' ? 'butt' : 'round'}
                    strokeOpacity={displayOpacity}
                  />
                </svg>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {isHighlighter ? 'Color de destacador' : 'Color de tinta'}
                </p>
                <button
                  type="button"
                  onClick={() => setPenPanelOpen(false)}
                  className="hidden md:inline-flex p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  aria-label="Cerrar panel de lápiz"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {activePalette.map((ink) => {
                  const active = color.toLowerCase() === ink.id.toLowerCase();
                  return (
                    <button
                      key={ink.id}
                      type="button"
                      onClick={() => {
                        setColor(ink.id);
                        if (!isInkTool) setMode('fineliner');
                      }}
                      title={ink.label}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        active ? 'scale-115 ring-2 ring-[var(--accent)] border-white' : 'border-black/25 hover:scale-105'
                      }`}
                      style={{
                        background:
                          ink.id === 'auto'
                            ? 'linear-gradient(135deg, #F5EDE0 50%, #2A211B 50%)'
                            : ink.swatch,
                      }}
                    />
                  );
                })}
                <label className="inline-flex items-center cursor-pointer" title="Color personalizado">
                  <input
                    type="color"
                    value={color === 'auto' ? '#181818' : color}
                    onChange={(e) => {
                      setColor(e.target.value);
                      if (!isInkTool) setMode('fineliner');
                    }}
                    className="w-6 h-6 rounded border border-[var(--border-hairline)] bg-transparent p-0 cursor-pointer"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => setPencilOnly(!pencilOnly)}
                className={`w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                  pencilOnly
                    ? 'border-[var(--sage)] bg-[var(--sage)]/15 text-[var(--sage)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-secondary)]'
                }`}
              >
                {pencilOnly ? 'Solo Apple Pencil (sin interferencia)' : 'Permitir escribir con dedo'}
              </button>
            </div>
          </div>
        )}
      </div>

      {stickerOpen && onAddSticker && (
        <StickerDrawer
          onSelect={(id) => {
            onAddSticker(id);
            setStickerOpen(false);
          }}
          onClose={() => setStickerOpen(false)}
        />
      )}

      {confirmAction && (
        <div
          className="print-hide fixed inset-0 z-[110] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setConfirmAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {confirmAction === 'delete-page'
                  ? `¿Eliminar ${deletePageTitle}?`
                  : confirmAction === 'clear-page'
                  ? clearPageTitle
                  : '¿Borrar todos los trazos?'}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {confirmAction === 'delete-page'
                  ? 'Se eliminará esta página adicional junto con todo su contenido. Esta acción no se puede deshacer.'
                  : confirmAction === 'clear-page'
                  ? `${clearPageDesc} ¿Estás de acuerdo en continuar?`
                  : 'Se borrarán todos los trazos dibujados en esta hoja. ¿Estás de acuerdo en continuar?'}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action === 'delete-page') onDeletePage?.();
                  else if (action === 'clear-page') onClearPage?.();
                  else onClearStrokes();
                }}
                className="px-4 py-2 rounded-lg bg-[#A85858] hover:bg-[#8E4646] text-white text-xs font-semibold cursor-pointer"
              >
                {confirmAction === 'delete-page' ? 'Eliminar hoja' : 'Sí, limpiar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
