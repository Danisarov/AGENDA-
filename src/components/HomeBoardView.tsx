import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarHeart,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  FileText,
  Hand,
  Heart,
  Highlighter,
  Lightbulb,
  ListChecks,
  Lock,
  Paperclip,
  PenLine,
  Pin,
  Plus,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  StickyNote,
  Strikethrough,
  Target,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlock,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAgenda, usePageStrokes } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { useSecurity } from '../context/SecurityContext';
import { getChileDayInfo } from '../lib/chileCalendar';
import { formatLongDateEs, formatShortDateEs, todayKey } from '../lib/dateUtils';
import { isDarkColor } from '../lib/designThemes';
import { exportPageToPdf } from '../lib/pdfExporter';
import { HIGHLIGHTER_PALETTE, usePageTextFormat } from '../lib/textFormat';
import { CanvasMode, Folder, Stroke, parseFolderStyle } from '../types';
import { BlockLayer, PIN_STYLES, PinIconId } from './BlockLayer';
import { DrawingCanvas } from './DrawingCanvas';
import { INK_PALETTE, PEN_TYPES } from './DrawingToolbar';
import { NotebookIcon } from './NotebookIcon';
import { NotebookSettingsModal } from './NotebookSettingsModal';
import { PageFrame } from './PageFrame';
import { PageLockOverlay, PageLockSetupModal } from './PageLockOverlay';
import { SettingsTab } from './SettingsModal';

const OverlineIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="4" x2="19" y2="4" />
    <path d="M7 20l5-12 5 12" />
    <line x1="9" y1="16" x2="15" y2="16" />
  </svg>
);

interface HomeBoardViewProps {
  onOpenDaily?: (dateKey: string) => void;
  onOpenWeekly?: () => void;
  onOpenMonthly?: () => void;
  onOpenNote: (pageId: string) => void;
  onOpenReminders: () => void;
  onOpenSettings: (tab?: SettingsTab) => void;
}

const CORK_PAGE_ID = 'home-corkboard';

export const HomeBoardView: React.FC<HomeBoardViewProps> = ({
  onOpenNote,
  onOpenReminders,
  onOpenSettings,
}) => {
  const {
    theme,
    folders,
    pages,
    reminders,
    blocks,
    createFolder,
    updateFolder,
    deleteFolder,
    createNotePage,
    ensurePage,
    updatePage,
    addBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    setClipboardBlock,
    addReminder,
    updateReminder,
    saveStroke,
    deleteStroke,
    clearPageStrokes,
  } = useAgenda();
  const { design, activeBoardBg, activeBoardInk, activeBoardCssStyle } = useDesign();
  const {
    hasPin,
    isPageLockedSetting,
    isPageCurrentlyLocked,
    lockPage,
    relockPage,
    removePageLock,
  } = useSecurity();

  const [notebookModal, setNotebookModal] = useState<{
    mode: 'create' | 'edit';
    folder?: Folder;
  } | null>(null);
  const [quickRemTitle, setQuickRemTitle] = useState('');
  const [showLockSetup, setShowLockSetup] = useState(false);
  const [showClearMenu, setShowClearMenu] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  // Full-page corkboard mode & strict Apple Pencil vs finger control
  const [corkMode, setCorkMode] = useState<CanvasMode>('fineliner');
  const [lastPenMode, setLastPenMode] = useState<CanvasMode>('fineliner');
  const [pencilOnly, setPencilOnly] = useState(true);
  const [customInk, setCustomInk] = useState<string | null>(null);
  const [corkPenWidth, setCorkPenWidth] = useState(2.2);
  const [corkPenOpacity, setCorkPenOpacity] = useState(1);
  const [showPenPanel, setShowPenPanel] = useState(false);
  const [showTextPopover, setShowTextPopover] = useState(false);
  const [showQuickNoteMenu, setShowQuickNoteMenu] = useState(false);
  const [newPinIcon, setNewPinIcon] = useState<PinIconId>('red');
  const [newNoteColor, setNewNoteColor] = useState<string>('');
  const [toolbarCollapsed, setToolbarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vela-cork-toolbar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [undoStack, setUndoStack] = useState<Stroke[]>([]);
  const [corkTextFormat, setCorkTextFormat] = usePageTextFormat(CORK_PAGE_ID);

  const toggleToolbarCollapsed = () => {
    setToolbarCollapsed((prev) => {
      const next = !prev;
      if (next) {
        setShowPenPanel(false);
        setShowTextPopover(false);
      }
      try {
        localStorage.setItem('vela-cork-toolbar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Today's date & Chilean metadata
  const today = todayKey();
  const todayChile = useMemo(() => getChileDayInfo(today), [today]);
  const dailyMetaKey = `vela-daily-meta-${today}`;

  const corkPage = useMemo(() => pages.find((p) => p.id === CORK_PAGE_ID), [pages]);
  const corkBlocks = useMemo(() => blocks.filter((b) => b.pageId === CORK_PAGE_ID), [blocks]);
  const corkStrokes = usePageStrokes(CORK_PAGE_ID);

  const [corkTextDraft, setCorkTextDraft] = useState(corkPage?.contentText || '');
  const corkDraftRef = useRef(corkPage?.contentText || '');
  const corkDirtyRef = useRef(false);
  const corkTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);

  const corkLocked = isPageCurrentlyLocked(CORK_PAGE_ID);
  const corkLockEnabled = isPageLockedSetting(CORK_PAGE_ID);

  useEffect(() => {
    if (corkPage && !hydratedRef.current) {
      hydratedRef.current = true;
      setCorkTextDraft(corkPage.contentText || '');
      corkDraftRef.current = corkPage.contentText || '';
    } else if (
      corkPage?.contentText !== undefined &&
      document.activeElement?.getAttribute('data-cork-editor') !== CORK_PAGE_ID &&
      !corkDirtyRef.current
    ) {
      setCorkTextDraft(corkPage.contentText);
      corkDraftRef.current = corkPage.contentText;
    }
  }, [corkPage]);

  const persistCorkText = async (text: string) => {
    corkDirtyRef.current = false;
    if (!corkPage) {
      await ensurePage({
        id: CORK_PAGE_ID,
        title: 'Pizarra de corcho',
        kind: 'note',
        dateKey: todayKey(),
        folderId: folders[0]?.id || 'folder-personal',
        template: 'blank',
      });
    }
    await updatePage(CORK_PAGE_ID, { contentText: text.slice(0, 9500) });
  };

  const persistCorkRef = useRef(persistCorkText);
  persistCorkRef.current = persistCorkText;

  useEffect(() => {
    const flushPending = () => {
      if (corkTimerRef.current) {
        window.clearTimeout(corkTimerRef.current);
        corkTimerRef.current = null;
      }
      if (corkDirtyRef.current) {
        corkDirtyRef.current = false;
        persistCorkRef.current(corkDraftRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushPending);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushPending);
      flushPending();
    };
  }, []);

  const notePages = useMemo(
    () => pages.filter((p) => p.kind === 'note' && p.id !== CORK_PAGE_ID),
    [pages]
  );
  const todayReminders = useMemo(
    () => reminders.filter((r) => !r.completed && r.dueDate <= today).slice(0, 6),
    [reminders, today]
  );

  const showToast = (msg: string) => {
    setPdfNotice(msg);
    window.setTimeout(() => setPdfNotice(null), 2400);
  };

  // Notebook creation & editing handled by NotebookSettingsModal

  // One-time migration: turn the old fixed quick-note card into a movable/deletable daily-pin block
  const migratedPinRef = useRef(false);
  useEffect(() => {
    if (migratedPinRef.current) return;
    const hasDailyPin = corkBlocks.some((b) => (b.meta || '').split('|').includes('kind:daily-pin'));
    if (hasDailyPin) {
      migratedPinRef.current = true;
      try {
        localStorage.setItem('vela-cork-daily-pin-migrated-v1', 'true');
      } catch {
        // ignore
      }
      return;
    }
    let alreadyMigrated = false;
    try {
      alreadyMigrated = localStorage.getItem('vela-cork-daily-pin-migrated-v1') === 'true';
    } catch {
      // ignore
    }
    if (alreadyMigrated) {
      migratedPinRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      if (migratedPinRef.current) return;
      migratedPinRef.current = true;
      try {
        localStorage.setItem('vela-cork-daily-pin-migrated-v1', 'true');
      } catch {
        // ignore
      }
      let prevIntention = '';
      let prevMood = '';
      try {
        const parsed = JSON.parse(localStorage.getItem(dailyMetaKey) || '{}');
        prevIntention = parsed.intention || '';
        prevMood = parsed.mood || '';
      } catch {
        // ignore
      }
      const existingText = corkPage?.contentText || '';
      if (existingText.trim() || prevIntention.trim() || prevMood) {
        void addBlock({
          pageId: CORK_PAGE_ID,
          dateKey: today,
          type: 'note',
          x: 3,
          y: 5,
          w: 32,
          h: 54,
          zIndex: corkBlocks.length + 12,
          rotation: -0.6,
          color: '#FFFFFF',
          title: 'APUNTES RÁPIDOS EN PIZARRA',
          content: JSON.stringify({
            text: existingText,
            intention: prevIntention,
            mood: prevMood,
          }),
          meta: 'kind:daily-pin|pin:red|shape:classic',
        });
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [addBlock, corkBlocks, corkPage?.contentText, dailyMetaKey, today]);

  const QUICK_NOTE_COLORS = [
    { id: '', label: 'Según tipo' },
    { id: '#FFFFFF', label: 'Blanco' },
    { id: '#FFE047', label: 'Amarillo' },
    { id: '#FF9F43', label: 'Mandarina' },
    { id: '#FF6B6B', label: 'Coral' },
    { id: '#F45B9D', label: 'Fucsia' },
    { id: '#A855F7', label: 'Violeta' },
    { id: '#38BDF8', label: 'Celeste' },
    { id: '#2DD4BF', label: 'Turquesa' },
    { id: '#A3E635', label: 'Lima' },
    { id: '#1E293B', label: 'Grafito' },
  ];

  const QUICK_NOTE_PRESETS: {
    id: string;
    label: string;
    description: string;
    type: 'note' | 'checklist';
    color: string;
    shape: string;
    extraMeta?: string;
    defaultPin?: PinIconId;
    title: string;
    content: string;
    w: number;
    h: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'chinche',
      label: 'Apunte con chinche',
      description: 'Rayado + intención + ánimo (movible)',
      type: 'note',
      color: '#FFFFFF',
      shape: 'classic',
      extraMeta: 'kind:daily-pin',
      defaultPin: 'red',
      title: 'APUNTES RÁPIDOS EN PIZARRA',
      content: JSON.stringify({ text: '', intention: '', mood: '' }),
      w: 32,
      h: 54,
      icon: <Pin className="w-4 h-4 text-[#DC4A4A]" />,
    },
    {
      id: 'rayado',
      label: 'Apunte libre',
      description: 'Nota adhesiva clásica para ideas',
      type: 'note',
      color: '#FFE047',
      shape: 'tape',
      title: 'Apunte rápido',
      content: '',
      w: 28,
      h: 30,
      icon: <StickyNote className="w-4 h-4 text-[#D97706]" />,
    },
    {
      id: 'top3',
      label: 'Prioridades Top 3',
      description: 'Tus 3 objetivos clave del día',
      type: 'checklist',
      color: '#FF6B6B',
      shape: 'tab',
      title: 'Prioridades Top 3',
      content: '[ ] 1. Foco principal\n[ ] 2. Tarea clave\n[ ] 3. Cierre importante',
      w: 29,
      h: 31,
      icon: <Target className="w-4 h-4 text-[#E11D48]" />,
    },
    {
      id: 'lista',
      label: 'Lista rápida',
      description: 'Checklist interactiva con casillas',
      type: 'checklist',
      color: '#2DD4BF',
      shape: 'fold',
      title: 'Lista rápida',
      content: '[ ] Primer pendiente\n[ ] Segundo pendiente\n[ ] Tercero',
      w: 28,
      h: 32,
      icon: <ListChecks className="w-4 h-4 text-[#0D9488]" />,
    },
    {
      id: 'minuta',
      label: 'Mini minuta',
      description: 'Reunión, acuerdos y próximo paso',
      type: 'note',
      color: '#6366F1',
      shape: 'ticket',
      title: 'Mini minuta',
      content: 'Tema:\nAsistentes:\nAcuerdos:\nPróximo paso:',
      w: 31,
      h: 35,
      icon: <Users className="w-4 h-4 text-[#4F46E5]" />,
    },
    {
      id: 'habitos',
      label: 'Hábitos de hoy',
      description: 'Agua, pausa activa, movimiento y más',
      type: 'checklist',
      color: '#A3E635',
      shape: 'capsule',
      title: 'Hábitos de hoy',
      content: '[ ] 2L de agua\n[ ] Pausa activa\n[ ] Caminar / ejercicio\n[ ] Lectura 15 min\n[ ] Dormir temprano',
      w: 29,
      h: 36,
      icon: <Sparkles className="w-4 h-4 text-[#65A30D]" />,
    },
    {
      id: 'fecha',
      label: 'Fecha clave',
      description: 'Evento o recordatorio destacado',
      type: 'note',
      color: '#F45B9D',
      shape: 'ribbon',
      title: 'Fecha clave',
      content: 'Evento:\nFecha / Hora:\nDetalles:',
      w: 27,
      h: 30,
      icon: <CalendarHeart className="w-4 h-4 text-[#DB2777]" />,
    },
    {
      id: 'contacto',
      label: 'Idea / Contacto',
      description: 'Dato importante, teléfono o frase',
      type: 'note',
      color: '#38BDF8',
      shape: 'polaroid',
      title: 'Dato / Contacto',
      content: 'Nombre / Idea:\nTeléfono / Correo:\nNota:',
      w: 28,
      h: 32,
      icon: <Lightbulb className="w-4 h-4 text-[#0284C7]" />,
    },
  ];

  const handleAddCorkPreset = async (presetId: string) => {
    const preset = QUICK_NOTE_PRESETS.find((p) => p.id === presetId) || QUICK_NOTE_PRESETS[0];
    const offset = (corkBlocks.length % 5) * 4;
    const metaParts = [`shape:${preset.shape}`];
    if (preset.extraMeta) metaParts.unshift(preset.extraMeta);
    const pinToUse = preset.id === 'chinche' ? newPinIcon : newPinIcon !== 'none' ? newPinIcon : (preset.defaultPin || 'none');
    metaParts.push(`pin:${pinToUse}`);
    const chosenColor = newNoteColor || preset.color;
    await addBlock({
      pageId: CORK_PAGE_ID,
      dateKey: today,
      type: preset.type,
      x: preset.id === 'chinche' ? 4 + offset : 34 + offset,
      y: 6 + offset * 1.4,
      w: preset.w,
      h: preset.h,
      zIndex: corkBlocks.length + 15,
      rotation: corkBlocks.length % 2 === 0 ? -0.8 : 0.8,
      color: chosenColor,
      title: preset.title,
      content: preset.content,
      meta: metaParts.join('|'),
    });
    setShowQuickNoteMenu(false);
    setCorkMode('text');
    showToast(`«${preset.label}» añadido`);
  };

  const handleAddCorkNote = async (type: 'note' | 'checklist') => {
    await handleAddCorkPreset(type === 'note' ? 'rayado' : 'lista');
  };

  const handleQuickReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRemTitle.trim()) return;
    await addReminder({
      title: quickRemTitle.trim(),
      notes: '',
      dueDate: today,
      dueTime: '',
      priority: 'medium',
      category: 'general',
      repeat: 'none',
      completed: false,
      tags: [],
    });
    setQuickRemTitle('');
  };

  const handleCommitCorkStroke = async (stroke: Omit<Stroke, 'ownerId' | 'createdAt'>) => {
    setUndoStack((prev) => [...prev.slice(-29), { ...stroke, ownerId: 'self' }]);
    await saveStroke(stroke);
  };

  const handleUndoCorkStroke = async () => {
    const target = undoStack[undoStack.length - 1] || corkStrokes[corkStrokes.length - 1];
    if (!target) return;
    setUndoStack((prev) => prev.filter((s) => s.id !== target.id));
    await deleteStroke(target.id);
  };

  const handleClearCorkText = async () => {
    if (corkTimerRef.current) window.clearTimeout(corkTimerRef.current);
    setCorkTextDraft('');
    await persistCorkText('');
    setShowClearMenu(false);
  };

  const handleClearCorkStrokes = async () => {
    setUndoStack([]);
    await clearPageStrokes(corkStrokes);
    setShowClearMenu(false);
  };

  const handleClearAllCork = async () => {
    if (corkTimerRef.current) window.clearTimeout(corkTimerRef.current);
    setCorkTextDraft('');
    setUndoStack([]);
    await persistCorkText('');
    await clearPageStrokes(corkStrokes);
    await Promise.all(corkBlocks.map((b) => deleteBlock(b.id)));
    setShowClearMenu(false);
  };

  const handleToggleCorkLock = () => {
    if (!corkLockEnabled) {
      if (hasPin) lockPage(CORK_PAGE_ID);
      else setShowLockSetup(true);
    } else if (!corkLocked) {
      relockPage(CORK_PAGE_ID);
    }
  };

  const handleExportPdf = () => {
    try {
      exportPageToPdf({
        title: 'Pizarra de corcho',
        subtitle: formatLongDateEs(today),
        template: 'blank',
        text: corkTextDraft,
        blocks: corkBlocks,
        strokes: corkStrokes,
        isCorkboard: true,
        boardBgColor: activeBoardBg,
        fileName: `vela-pizarra-${today}`,
      });
      showToast('PDF descargado');
    } catch {
      showToast('No se pudo generar el PDF');
    }
  };

  const hasAnythingOnCork =
    corkTextDraft.trim().length > 0 || corkStrokes.length > 0 || corkBlocks.length > 0;
  const isPenTool =
    corkMode === 'fineliner' ||
    corkMode === 'pen' ||
    corkMode === 'calligraphy' ||
    corkMode === 'brush' ||
    corkMode === 'highlighter';
  const isDrawingMode = isPenTool || corkMode === 'eraser';
  const activePenDef = PEN_TYPES.find((p) => p.id === (isPenTool ? corkMode : lastPenMode));
  const displayCorkOpacity =
    corkMode === 'highlighter' ? Math.min(corkPenOpacity, 0.55) : corkPenOpacity;

  const hasActiveCorkTextFormat = !!(
    corkTextFormat.underline ||
    corkTextFormat.overline ||
    corkTextFormat.strikethrough ||
    corkTextFormat.highlightColor
  );
  const corkModeLabel =
    corkMode === 'text'
      ? 'Teclado'
      : corkMode === 'pointer'
      ? 'Mover'
      : corkMode === 'eraser'
      ? 'Borrador'
      : activePenDef?.label || 'Lápiz';

  const closeCorkPopovers = () => {
    setShowPenPanel(false);
    setShowTextPopover(false);
    setShowQuickNoteMenu(false);
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* Compact full-board toolbar header */}
      <div className="relative z-40 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3 py-1.5 sm:px-4 sm:py-2 flex flex-col gap-1.5">
        {(showPenPanel || showTextPopover || showQuickNoteMenu) && (
          <div
            className="fixed inset-0 z-30"
            onClick={closeCorkPopovers}
            aria-hidden="true"
          />
        )}

        <div className="relative z-40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Pin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <h1
                className={`font-display text-sm sm:text-base xl:text-lg font-bold leading-tight tabular-nums whitespace-nowrap truncate ${
                  todayChile.isRedDay ? 'text-[#C62828] dark:text-[#F87171]' : 'text-[var(--text-primary)]'
                }`}
              >
                {formatLongDateEs(today)}
              </h1>
              {todayChile.holiday && (
                <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md bg-[#C62828]/12 text-[#C62828] dark:text-[#FCA5A5] whitespace-nowrap">
                  {todayChile.holiday.name}
                </span>
              )}
              {todayChile.saint && (
                <span className="hidden sm:inline text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                  · Santo: {todayChile.saint}
                </span>
              )}
              {pdfNotice && (
                <span className="text-[11px] text-[var(--accent)] font-semibold whitespace-nowrap">
                  · {pdfNotice}
                </span>
              )}
            </div>
          </div>

          {toolbarCollapsed ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleToolbarCollapsed}
                title="Expandir barra de lápices y colores"
                aria-label="Expandir barra de herramientas"
                className="h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer transition-colors"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span>Herramientas</span>
                <span className="hidden sm:inline text-[var(--text-muted)] font-normal">
                  · {corkModeLabel}
                </span>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                  style={{ backgroundColor: customInk || activeBoardInk }}
                />
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPenPanel(false);
                  setShowTextPopover((v) => !v);
                }}
                title="Opciones de texto (subrayado, tachado, destacador)"
                aria-label="Opciones de texto"
                className={`relative w-7 h-7 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                  showTextPopover || hasActiveCorkTextFormat
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
                {hasActiveCorkTextFormat && (
                  <span
                    className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: corkTextFormat.highlightColor || 'var(--accent)' }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenSettings('design')}
                className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                title="Configuración y estilos"
                aria-label="Configuración"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            /* Corkboard tools: compact row, zero inline expansion */
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setCorkMode('text')}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  corkMode === 'text'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
                title="Escribir con teclado en la nota de la pizarra"
              >
                <Type className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Teclado</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPenPanel(false);
                  setShowTextPopover((v) => !v);
                }}
                title="Opciones de texto (subrayado inferior, superior, tachado y destacador)"
                aria-label="Opciones de texto"
                aria-expanded={showTextPopover}
                className={`relative h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                  showTextPopover || hasActiveCorkTextFormat
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
                {hasActiveCorkTextFormat && (
                  <span
                    className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: corkTextFormat.highlightColor || 'var(--accent)' }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setCorkMode('pointer')}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  corkMode === 'pointer'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
                title="Mover y editar notas fijadas"
              >
                <Hand className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mover</span>
              </button>

              <button
                type="button"
                onClick={() => setCorkMode(lastPenMode)}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  isPenTool
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
                title="Escribir con Apple Pencil / lápiz digital"
              >
                <PenLine className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lápiz</span>
              </button>

              <button
                type="button"
                onClick={() => setCorkMode('eraser')}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  corkMode === 'eraser'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
                title="Borrar trazos rayados"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Borrador</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowTextPopover(false);
                  setShowPenPanel((v) => !v);
                }}
                aria-expanded={showPenPanel}
                className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  showPenPanel
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
                title="Configurar tipo de lápiz, grosor, opacidad y color"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{activePenDef ? activePenDef.label : 'Tipo de lápiz'}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                  style={{ backgroundColor: customInk || activeBoardInk }}
                />
                <ChevronDown className={`w-3 h-3 transition-transform ${showPenPanel ? 'rotate-180' : ''}`} />
              </button>

              {isDrawingMode && (
                <button
                  type="button"
                  onClick={() => setPencilOnly((v) => !v)}
                  className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                    pencilOnly
                      ? 'border-[var(--sage)] bg-[var(--sage)]/15 text-[var(--sage)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-secondary)]'
                  }`}
                  title="Activa «Solo lápiz» para que tu palma o dedo no interfieran al escribir"
                >
                  <span>{pencilOnly ? 'Solo lápiz' : 'Lápiz + dedo'}</span>
                </button>
              )}

              {(undoStack.length > 0 || corkStrokes.length > 0) && (
                <button
                  type="button"
                  onClick={handleUndoCorkStroke}
                  className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
                  title="Deshacer último trazo"
                  aria-label="Deshacer trazo"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowPenPanel(false);
                    setShowTextPopover(false);
                    setShowQuickNoteMenu((v) => !v);
                  }}
                  aria-expanded={showQuickNoteMenu}
                  className={`h-8 inline-flex items-center gap-1 px-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    showQuickNoteMenu
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                  title="Elegir tipo de apunte rápido para fijar en la pizarra"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="hidden sm:inline">+ Apunte</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${showQuickNoteMenu ? 'rotate-180' : ''}`} />
                </button>
                {showQuickNoteMenu && (
                  <div
                    role="menu"
                    aria-label="Tipos de apuntes rápidos"
                    className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 z-50 w-72 max-w-[92vw] max-h-[75vh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/98 backdrop-blur-md shadow-2xl p-2.5 space-y-2"
                  >
                    {/* Pre-select Color */}
                    <div className="px-1.5 pt-0.5 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Color del apunte
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {QUICK_NOTE_COLORS.map((c) => {
                          const active = newNoteColor === c.id;
                          return (
                            <button
                              key={c.id || 'auto'}
                              type="button"
                              onClick={() => setNewNoteColor(c.id)}
                              title={c.label}
                              className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                                active ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--surface-panel)] border-white' : 'border-black/25'
                              }`}
                              style={{
                                background: c.id || 'conic-gradient(#FFE047, #FF6B6B, #6366F1, #2DD4BF, #A3E635, #FFE047)',
                              }}
                            />
                          );
                        })}
                        <label
                          title="Color libre"
                          className="w-5 h-5 rounded-full border border-dashed border-[var(--border-hairline)] flex items-center justify-center cursor-pointer overflow-hidden"
                        >
                          <input
                            type="color"
                            value={newNoteColor || '#FFFFFF'}
                            onChange={(e) => setNewNoteColor(e.target.value)}
                            className="w-7 h-7 border-0 bg-transparent cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Pre-select Chinche / Pin icon */}
                    <div className="px-1.5 pt-1.5 border-t border-[var(--border-hairline)]/60 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Icono de chinche
                      </p>
                      <div className="grid grid-cols-6 gap-1">
                        {PIN_STYLES.map((ps) => {
                          const active = newPinIcon === ps.id;
                          return (
                            <button
                              key={ps.id}
                              type="button"
                              onClick={() => setNewPinIcon(ps.id)}
                              title={ps.label}
                              className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                  : 'border-[var(--border-hairline)] hover:border-[var(--accent)]'
                              }`}
                            >
                              {ps.kind === 'tack' ? (
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-white/80 flex items-center justify-center"
                                  style={{ backgroundColor: ps.color }}
                                >
                                  <span className="w-1 h-1 rounded-full bg-white/70 -translate-x-[0.5px] -translate-y-[0.5px]" />
                                </span>
                              ) : ps.kind === 'icon' ? (
                                <span
                                  className="w-4 h-4 rounded-full text-white flex items-center justify-center"
                                  style={{ backgroundColor: ps.color }}
                                >
                                  {ps.id === 'clip' ? (
                                    <Paperclip className="w-2.5 h-2.5" />
                                  ) : ps.id === 'star' ? (
                                    <Star className="w-2.5 h-2.5 fill-current" />
                                  ) : ps.id === 'heart' ? (
                                    <Heart className="w-2.5 h-2.5 fill-current" />
                                  ) : (
                                    <Zap className="w-2.5 h-2.5 fill-current" />
                                  )}
                                </span>
                              ) : (
                                <X className="w-3 h-3 text-[var(--text-muted)]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-[var(--border-hairline)]/60 space-y-0.5">
                      <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Elige el tipo de apunte
                      </p>
                      {QUICK_NOTE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleAddCorkPreset(preset.id)}
                          className="w-full flex items-start gap-2.5 px-2 py-1.5 rounded-xl text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                        >
                          <span
                            className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-black/10"
                            style={{ backgroundColor: `${newNoteColor || preset.color}30` }}
                          >
                            {preset.icon}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-[var(--text-primary)] leading-tight">
                              {preset.label}
                            </span>
                            <span className="block text-[10.5px] text-[var(--text-muted)] leading-snug mt-0.5">
                              {preset.description}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleAddCorkNote('checklist')}
                className="h-8 inline-flex items-center gap-1 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                title="Añadir lista rápida con casillas"
              >
                <CheckSquare className="w-3.5 h-3.5 text-[var(--sage)]" />
                <span className="hidden md:inline">+ Lista</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                title="Descargar pizarra en PDF"
                className="h-8 inline-flex items-center gap-1 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">PDF</span>
              </button>

              {hasAnythingOnCork && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowClearMenu((v) => !v)}
                    className="h-8 inline-flex items-center gap-1 px-2 rounded-lg border border-[#A85858]/40 bg-[var(--surface-canvas)] text-xs font-medium text-[#A85858] hover:bg-[#A85858]/10 cursor-pointer"
                    title="Borrar texto o trazos"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Borrar</span>
                  </button>
                  {showClearMenu && (
                    <div
                      className="absolute right-0 top-full mt-1.5 z-50 w-52 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-1.5 shadow-xl space-y-0.5"
                      onMouseLeave={() => setShowClearMenu(false)}
                    >
                      {corkTextDraft.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCorkText}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Borrar texto escrito
                        </button>
                      )}
                      {corkStrokes.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCorkStrokes}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Borrar trazos ({corkStrokes.length})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowClearMenu(false);
                          setConfirmClearAll(true);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#A85858] hover:bg-[#A85858]/10 cursor-pointer"
                      >
                        Limpiar toda la pizarra
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleToggleCorkLock}
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                title={corkLockEnabled ? 'Volver a bloquear pizarra' : 'Bloquear pizarra'}
                aria-label="Bloquear pizarra"
              >
                {corkLockEnabled ? <Lock className="w-3.5 h-3.5 text-[var(--accent)]" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
              {corkLockEnabled && !corkLocked && (
                <button
                  type="button"
                  onClick={() => removePageLock(CORK_PAGE_ID)}
                  className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[#A85858] cursor-pointer"
                  title="Quitar bloqueo"
                  aria-label="Quitar bloqueo"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenSettings('design')}
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                title="Configuración y estilos"
                aria-label="Configuración"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleToolbarCollapsed}
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                title="Contraer barra de lápices y colores"
                aria-label="Contraer barra"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Floating Text Format Popover ("globo") on Corkboard */}
        {showTextPopover && (
          <div
            role="dialog"
            aria-label="Opciones de formato de texto"
            className="absolute right-0 sm:left-auto sm:right-24 top-full mt-1.5 z-50 w-[290px] max-w-[92vw] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)]/98 backdrop-blur-md shadow-2xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Opciones de texto
              </span>
              <button
                type="button"
                onClick={() => setShowTextPopover(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                aria-label="Cerrar opciones de texto"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setCorkTextFormat((f) => ({ ...f, underline: !f.underline }))}
                title="Subrayado inferior"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  corkTextFormat.underline
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
                <span>Inferior</span>
              </button>
              <button
                type="button"
                onClick={() => setCorkTextFormat((f) => ({ ...f, overline: !f.overline }))}
                title="Subrayado superior"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  corkTextFormat.overline
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <OverlineIcon className="w-3.5 h-3.5" />
                <span>Superior</span>
              </button>
              <button
                type="button"
                onClick={() => setCorkTextFormat((f) => ({ ...f, strikethrough: !f.strikethrough }))}
                title="Tachado"
                className={`h-8 px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  corkTextFormat.strikethrough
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
                {corkTextFormat.highlightColor && (
                  <button
                    type="button"
                    onClick={() => setCorkTextFormat((f) => ({ ...f, highlightColor: '' }))}
                    className="text-[11px] font-medium text-[#A85858] hover:underline cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {HIGHLIGHTER_PALETTE.map((hl) => {
                  const active = corkTextFormat.highlightColor.toLowerCase() === hl.id.toLowerCase();
                  return (
                    <button
                      key={hl.id}
                      type="button"
                      onClick={() =>
                        setCorkTextFormat((f) => ({
                          ...f,
                          highlightColor: active ? '' : hl.id,
                        }))
                      }
                      title={`Destacar texto con ${hl.label}`}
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

        {/* Floating Pen Settings Popover on Corkboard — never pushes or shrinks the board */}
        {showPenPanel && (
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
                  onClick={() => setShowPenPanel(false)}
                  className="md:hidden p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  aria-label="Cerrar panel de lápiz"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PEN_TYPES.map((t) => {
                  const active = corkMode === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setCorkMode(t.id);
                        setLastPenMode(t.id);
                        if (
                          t.id === 'highlighter' &&
                          !HIGHLIGHTER_PALETTE.some(
                            (h) => h.id.toLowerCase() === (customInk || '').toLowerCase()
                          )
                        ) {
                          setCustomInk(HIGHLIGHTER_PALETTE[0].id);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent)]'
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
                  <span className="tabular-nums font-semibold">{corkPenWidth.toFixed(1)} px</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="10"
                  step="0.2"
                  value={corkPenWidth}
                  onChange={(e) => {
                    setCorkPenWidth(parseFloat(e.target.value));
                    if (!isPenTool) setCorkMode(lastPenMode);
                  }}
                  className="mt-1 w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span className="font-medium">Opacidad</span>
                  <span className="tabular-nums font-semibold">{Math.round(displayCorkOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="1"
                  step="0.05"
                  value={corkPenOpacity}
                  onChange={(e) => setCorkPenOpacity(parseFloat(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              <div
                className="h-7 rounded-lg border border-[var(--border-hairline)]/70 flex items-center justify-center px-3 overflow-hidden"
                style={{ backgroundColor: activeBoardBg }}
              >
                <svg viewBox="0 0 220 32" className="w-full h-full">
                  <path
                    d="M 10 20 Q 55 4, 110 18 T 210 14"
                    fill="none"
                    stroke={customInk || activeBoardInk}
                    strokeWidth={Math.min(14, corkMode === 'highlighter' ? corkPenWidth * 2.1 : corkPenWidth * 1.15)}
                    strokeLinecap={corkMode === 'highlighter' ? 'butt' : 'round'}
                    strokeOpacity={displayCorkOpacity}
                  />
                </svg>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {corkMode === 'highlighter' ? 'Color de destacador' : 'Color de tinta'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPenPanel(false)}
                  className="hidden md:inline-flex p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  aria-label="Cerrar panel de lápiz"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(corkMode === 'highlighter' ? HIGHLIGHTER_PALETTE : INK_PALETTE).map((ink) => {
                  const isAuto = ink.id === 'auto';
                  const active = isAuto
                    ? customInk === null
                    : customInk?.toLowerCase() === ink.id.toLowerCase();
                  return (
                    <button
                      key={ink.id}
                      type="button"
                      onClick={() => {
                        setCustomInk(isAuto ? null : ink.id);
                        if (!isPenTool) setCorkMode(lastPenMode);
                      }}
                      title={ink.label}
                      className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                        active ? 'scale-115 ring-2 ring-[var(--accent)] border-white' : 'border-black/25 hover:scale-105'
                      }`}
                      style={{
                        background: isAuto
                          ? `linear-gradient(135deg, ${activeBoardInk} 50%, ${activeBoardBg} 50%)`
                          : ink.swatch,
                      }}
                    />
                  );
                })}
                <label className="inline-flex items-center cursor-pointer" title="Color personalizado">
                  <input
                    type="color"
                    value={customInk || activeBoardInk}
                    onChange={(e) => {
                      setCustomInk(e.target.value);
                      if (!isPenTool) setCorkMode(lastPenMode);
                    }}
                    className="w-6 h-6 rounded border border-[var(--border-hairline)] bg-transparent p-0 cursor-pointer"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => setPencilOnly((v) => !v)}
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

      {/* FULL-PAGE SPATIAL BOARD — synced identically across iPad & PC */}
      <div
        style={activeBoardCssStyle}
        className={`corkboard-surface relative rounded-2xl ${
          toolbarCollapsed
            ? 'h-[calc(100dvh-118px)] sm:h-[calc(100dvh-106px)] lg:h-[calc(100dvh-76px)]'
            : 'h-[calc(100dvh-152px)] sm:h-[calc(100dvh-132px)] lg:h-[calc(100dvh-98px)]'
        } min-h-[380px] overflow-hidden p-3 sm:p-5 ${
          isDrawingMode ? 'canvas-touch-none' : ''
        }`}
      >
        <PageFrame borderStyle={design.borderStyle === 'none' ? 'none' : 'thin'} className="opacity-35" />

        {/* Empty-board helper hint (only when no cards or strokes exist yet) */}
        {corkBlocks.length === 0 && corkStrokes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="text-center max-w-xs opacity-60">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Tu pizarra está libre
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Usa <span className="font-semibold">+ Apunte</span> para fijar notas con chinche, listas, minutas o escribe directo con tu Apple Pencil.
              </p>
            </div>
          </div>
        )}

        {/* Draggable sticky notes & checklists (keyboard-editable in Teclado and Mover modes) */}
        <BlockLayer
          blocks={corkBlocks}
          interactive={corkMode === 'pointer'}
          editable={corkMode === 'pointer' || corkMode === 'text'}
          onUpdate={updateBlock}
          onDelete={deleteBlock}
          onCopy={setClipboardBlock}
          onDuplicate={(b) => duplicateBlock(b, CORK_PAGE_ID, today)}
        />

        {/* Full-bleed precision Apple Pencil overlay */}
        <div
          className={`absolute inset-0 z-30 ${
            isDrawingMode ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <DrawingCanvas
            key={CORK_PAGE_ID}
            pageId={CORK_PAGE_ID}
            strokes={corkStrokes}
            mode={corkMode}
            color={customInk || activeBoardInk}
            width={corkPenWidth}
            strokeOpacity={corkPenOpacity}
            pencilOnly={pencilOnly}
            forceTouchNone={isDrawingMode}
            darkMode={theme === 'dark'}
            onCommitStroke={handleCommitCorkStroke}
            onEraseStroke={deleteStroke}
          />
        </div>

        <p className="pointer-events-none absolute right-5 bottom-4 z-10 text-[11px] font-medium px-2.5 py-1 rounded-full bg-black/35 text-white/90">
          {isDrawingMode
            ? pencilOnly
              ? 'Modo solo lápiz activo — la palma no interfiere'
              : 'Lápiz y dedo activos'
            : corkMode === 'text'
            ? 'Modo teclado activo — toca cualquier nota fijada para escribir'
            : 'Modo mover activo — arrastra o edita tus notas fijadas'}
        </p>

        {corkLocked && <PageLockOverlay pageId={CORK_PAGE_ID} title="Pizarra protegida" />}
      </div>

      {/* Notebooks & Today reminders neatly placed below the full-page corkboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
        <section className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Mis cuadernos
            </h2>
            <button
              type="button"
              onClick={() => setNotebookModal({ mode: 'create' })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo cuaderno</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {folders.map((folder) => {
              const fPages = notePages.filter((p) => p.folderId === folder.id);
              const style = parseFolderStyle(folder.styleJson);
              const darkCard = style.coverBg ? isDarkColor(style.coverBg) : false;
              const titleColor = style.coverBg
                ? darkCard
                  ? '#F8F6F2'
                  : '#221E1B'
                : 'var(--text-primary)';
              const subColor = style.coverBg
                ? darkCard
                  ? 'rgba(248,246,242,0.72)'
                  : 'rgba(34,30,27,0.62)'
                : 'var(--text-muted)';
              return (
                <div
                  key={folder.id}
                  className="group relative rounded-xl border border-[var(--border-hairline)] hover:border-[var(--accent)] overflow-hidden flex flex-col transition-colors"
                  style={{ backgroundColor: style.coverBg || 'var(--surface-panel)' }}
                >
                  <div className="h-2 w-full" style={{ backgroundColor: folder.color }} />
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${folder.color}22`, color: folder.color }}
                        >
                          <NotebookIcon iconId={style.icon} className="w-4 h-4" />
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-6 h-5 rounded border border-black/15 flex flex-col justify-evenly px-1 shrink-0"
                            style={{ backgroundColor: style.paperBg || 'var(--paper-bg)' }}
                            title={`Hoja: ${style.template || 'ruled'}`}
                          >
                            {style.template === 'grid' || style.template === 'dots' ? (
                              <span className="flex justify-between">
                                <span className="w-0.5 h-0.5 rounded-full bg-black/30" />
                                <span className="w-0.5 h-0.5 rounded-full bg-black/30" />
                              </span>
                            ) : (
                              <>
                                <span className="h-[1px] w-full bg-black/25" />
                                <span className="h-[1px] w-3/4 bg-black/25" />
                              </>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => setNotebookModal({ mode: 'edit', folder })}
                            title="Personalizar cuaderno"
                            className="p-1 rounded-md opacity-70 hover:opacity-100 hover:bg-black/10 cursor-pointer"
                            style={{ color: subColor }}
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3
                        className="mt-2 font-display text-base font-semibold truncate"
                        style={{ color: titleColor }}
                      >
                        {folder.name}
                      </h3>
                      <p
                        className="text-[11px] truncate tabular-nums"
                        style={{ color: subColor }}
                      >
                        {style.description
                          ? `${style.description} · ${fPages.length} ${fPages.length === 1 ? 'pág.' : 'págs.'}`
                          : `${fPages.length} ${fPages.length === 1 ? 'página' : 'páginas'}`}
                      </p>
                    </div>
                    <div
                      className="flex items-center justify-between pt-2 border-t"
                      style={{
                        borderColor: style.coverBg
                          ? darkCard
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(0,0,0,0.08)'
                          : 'color-mix(in srgb, var(--border-hairline) 50%, transparent)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          if (fPages.length > 0) onOpenNote(fPages[0].id);
                          else {
                            const p = await createNotePage(
                              `Página · ${folder.name}`,
                              folder.id,
                              style.template || 'ruled'
                            );
                            if (p) onOpenNote(p.id);
                          }
                        }}
                        className="text-xs font-semibold hover:underline cursor-pointer"
                        style={{ color: titleColor }}
                      >
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const p = await createNotePage(
                            'Nueva página',
                            folder.id,
                            style.template || 'ruled'
                          );
                          if (p) onOpenNote(p.id);
                        }}
                        title="Agregar página"
                        className="p-1 rounded-md hover:bg-black/10 cursor-pointer"
                        style={{ color: subColor }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Pendientes de hoy
            </h2>
            <button
              type="button"
              onClick={onOpenReminders}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Ver todos
            </button>
          </div>

          <form onSubmit={handleQuickReminder} className="flex items-center gap-1.5">
            <input
              type="text"
              value={quickRemTitle}
              onChange={(e) => setQuickRemTitle(e.target.value)}
              placeholder="Escribir pendiente..."
              className="flex-1 min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              aria-label="Añadir pendiente"
              className="p-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>

          {todayReminders.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-2">Sin pendientes para hoy.</p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]/45">
              {todayReminders.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => updateReminder(r.id, { completed: !r.completed })}
                  className="w-full py-2 flex items-start gap-2.5 text-left cursor-pointer"
                >
                  <span className="mt-0.5 w-4 h-4 rounded border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                    {r.completed && <Check className="w-3 h-3 text-[var(--sage)]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {r.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {r.dueTime || formatShortDateEs(r.dueDate)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create / Customize Notebook Modal */}
      {notebookModal && (
        <NotebookSettingsModal
          mode={notebookModal.mode}
          folder={notebookModal.folder}
          onClose={() => setNotebookModal(null)}
          onSave={async ({ name, color, styleJson }) => {
            if (notebookModal.mode === 'create') {
              const created = await createFolder(name, color, 'custom', styleJson);
              if (created) {
                const parsed = parseFolderStyle(styleJson);
                const firstPage = await createNotePage(
                  `Inicio · ${created.name}`,
                  created.id,
                  parsed.template || 'ruled'
                );
                if (firstPage) onOpenNote(firstPage.id);
              }
            } else if (notebookModal.folder) {
              await updateFolder(notebookModal.folder.id, { name, color, styleJson });
            }
          }}
          onDelete={async (folderId) => {
            await deleteFolder(folderId);
          }}
        />
      )}

      {showLockSetup && (
        <PageLockSetupModal
          pageId={CORK_PAGE_ID}
          pageTitle="Pizarra de corcho"
          onClose={() => setShowLockSetup(false)}
        />
      )}

      {confirmClearAll && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setConfirmClearAll(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                ¿Limpiar toda la pizarra?
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Se borrarán el texto escrito, los trazos dibujados y todas las notas o listas fijadas en la pizarra. ¿Estás de acuerdo en continuar?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmClearAll(false);
                  await handleClearAllCork();
                  showToast('Pizarra limpiada');
                }}
                className="px-4 py-2 rounded-lg bg-[#A85858] hover:bg-[#8E4646] text-white text-xs font-semibold cursor-pointer"
              >
                Sí, limpiar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
