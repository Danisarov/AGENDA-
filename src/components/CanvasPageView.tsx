import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  CloudRain,
  Coffee,
  Copy,
  Download,
  Flame,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  Pin,
  Plus,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { useAgenda, usePageStrokes } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { useSecurity } from '../context/SecurityContext';
import { getChileDayInfo, getNextChileHoliday, isDailyRawTitle } from '../lib/chileCalendar';
import {
  INLINE_CHECKLIST_META,
  INLINE_PULSE_META,
  isInlineDailyBlock,
  parseChecklistItems,
  parseDailyPulse,
  serializeChecklistItems,
} from '../lib/dailyContent';
import { addDays, formatLongDateEs } from '../lib/dateUtils';
import { BorderStyleId, FONT_OPTIONS, isDarkColor } from '../lib/designThemes';
import { compressImageToDataUrl, isValidHttpUrl, normalizeUrl } from '../lib/imageUtils';
import { exportPageToPdf } from '../lib/pdfExporter';
import { getTextFormatCss, usePageTextFormat } from '../lib/textFormat';
import { CanvasMode, PaperTemplate, parseFolderStyle, Stroke } from '../types';
import { BlockLayer } from './BlockLayer';
import { DrawingCanvas } from './DrawingCanvas';
import { DrawingToolbar } from './DrawingToolbar';
import { PageFlipContainer } from './PageFlipContainer';
import { PageFrame } from './PageFrame';
import { PageLockOverlay, PageLockSetupModal } from './PageLockOverlay';
import { PAPER_TEMPLATES, PaperTemplateBg } from './PaperTemplateBg';

interface CanvasPageViewProps {
  pageId: string;
  dateKey: string;
  isDaily?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onChangeDay?: (newDateKey: string) => void;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  onAddContinuationPage?: () => void;
  pagePositionLabel?: string;
  canDeletePage?: boolean;
  onDeleted?: () => void;
}

const MOOD_OPTIONS = [
  { id: 'calma', label: 'Tranquila', icon: <Coffee className="w-3.5 h-3.5" /> },
  { id: 'enfoque', label: 'Enfocada', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'energia', label: 'Energética', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'feliz', label: 'Animada', icon: <Smile className="w-3.5 h-3.5" /> },
  { id: 'baja', label: 'Descansando', icon: <CloudRain className="w-3.5 h-3.5" /> },
];

export const CanvasPageView: React.FC<CanvasPageViewProps> = ({
  pageId,
  dateKey,
  isDaily = false,
  isFullscreen = false,
  onToggleFullscreen,
  onChangeDay,
  onPrevPage,
  onNextPage,
  onAddContinuationPage,
  pagePositionLabel,
  canDeletePage,
  onDeleted,
}) => {
  const {
    theme,
    pages,
    folders,
    blocks,
    customTemplates,
    updatePage,
    deletePage,
    addBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    clipboardBlock,
    setClipboardBlock,
    dayClipboard,
    copyDayToClipboard,
    pasteDayClipboard,
    saveStroke,
    deleteStroke,
    clearPageStrokes,
  } = useAgenda();
  const { design } = useDesign();
  const {
    hasPin,
    isPageLockedSetting,
    isPageCurrentlyLocked,
    lockPage,
    relockPage,
    removePageLock,
  } = useSecurity();

  const [showLockSetup, setShowLockSetup] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(true);
  const [pulseOpen, setPulseOpen] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [editingTaskIdx, setEditingTaskIdx] = useState<number | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [confirmClearInline, setConfirmClearInline] = useState(false);
  const pageLocked = isPageCurrentlyLocked(pageId);
  const pageLockEnabled = isPageLockedSetting(pageId);

  const page = useMemo(() => pages.find((p) => p.id === pageId), [pages, pageId]);
  const allPageBlocks = useMemo(() => blocks.filter((b) => b.pageId === pageId), [blocks, pageId]);

  // Separate inline daily blocks from floating sticky notes
  const floatingBlocks = useMemo(
    () => allPageBlocks.filter((b) => !isInlineDailyBlock(b)),
    [allPageBlocks]
  );
  const inlineChecklistBlock = useMemo(
    () => allPageBlocks.find((b) => b.meta === INLINE_CHECKLIST_META) || null,
    [allPageBlocks]
  );
  const inlinePulseBlock = useMemo(
    () => allPageBlocks.find((b) => b.meta === INLINE_PULSE_META) || null,
    [allPageBlocks]
  );
  const inlineTasks = useMemo(
    () => (inlineChecklistBlock ? parseChecklistItems(inlineChecklistBlock.content) : []),
    [inlineChecklistBlock]
  );
  const inlinePulse = useMemo(
    () => (inlinePulseBlock ? parseDailyPulse(inlinePulseBlock.content) : { priorities: ['', '', ''], mood: '' }),
    [inlinePulseBlock]
  );
  const [priorityDrafts, setPriorityDrafts] = useState<string[]>(['', '', '']);
  useEffect(() => {
    setPriorityDrafts(inlinePulse.priorities);
  }, [pageId, inlinePulseBlock?.content]);

  const strokes = usePageStrokes(pageId);

  // Per-notebook custom styling (only applied for notebook pages)
  const parentFolder = useMemo(
    () => (!isDaily ? folders.find((f) => f.id === page?.folderId) : undefined),
    [isDaily, folders, page?.folderId]
  );
  const folderStyle = useMemo(
    () => (!isDaily && parentFolder ? parseFolderStyle(parentFolder.styleJson) : {}),
    [isDaily, parentFolder]
  );
  const effectivePaperBg = folderStyle.paperBg || undefined;
  const effectivePaperIsDark = effectivePaperBg ? isDarkColor(effectivePaperBg) : false;
  const effectiveBorderStyle = (folderStyle.borderStyle as BorderStyleId) || design.borderStyle;
  const effectiveFontFamily = useMemo(() => {
    if (folderStyle.fontId) {
      const f = FONT_OPTIONS.find((opt) => opt.id === folderStyle.fontId);
      if (f) return f.family;
    }
    return undefined;
  }, [folderStyle.fontId]);

  // Chilean day info & next holiday countdown
  const chileDay = useMemo(() => getChileDayInfo(dateKey), [dateKey]);
  const nextHoliday = useMemo(() => getNextChileHoliday(dateKey), [dateKey]);

  const [mode, setMode] = useState<CanvasMode>('text');
  const [color, setColor] = useState('auto');
  const [width, setWidth] = useState(1.8);
  const [opacity, setOpacity] = useState(1);
  const [pencilOnly, setPencilOnly] = useState(true);
  const [textFormat, setTextFormat] = usePageTextFormat(pageId);
  const [undoStack, setUndoStack] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
  }, [pageId]);

  const [bodyDraft, setBodyDraft] = useState<string>(page?.contentText || '');
  const bodyDraftRef = useRef<string>(page?.contentText || '');
  const dirtyRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const lastPageIdRef = useRef<string>(pageId);
  const updatePageRef = useRef(updatePage);
  updatePageRef.current = updatePage;

  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);

  const [selectedCustomTplId, setSelectedCustomTplId] = useState<string>('');
  const activeCustomSections = useMemo(() => {
    const found = customTemplates.find((t) => t.id === selectedCustomTplId);
    return found ? found.sectionsText.split('\n').map((s) => s.trim()).filter(Boolean) : [];
  }, [customTemplates, selectedCustomTplId]);

  const activeTemplate: PaperTemplate =
    page?.template || (!isDaily && folderStyle.template ? folderStyle.template : isDaily ? 'ruled' : 'dots');

  // Fix: never show raw "day-2026-12-30" or "Day" in Today's title — show Spanish weekday!
  const activeTitle = useMemo(() => {
    if (isDaily) {
      if (isDailyRawTitle(page?.title)) {
        return chileDay.weekdayName;
      }
      return page!.title;
    }
    return page?.title || 'Página sin título';
  }, [isDaily, page?.title, chileDay.weekdayName]);

  useEffect(() => {
    if (lastPageIdRef.current !== pageId) {
      if (dirtyRef.current) {
        const prevId = lastPageIdRef.current;
        const prevDraft = bodyDraftRef.current;
        dirtyRef.current = false;
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        updatePageRef.current(prevId, { contentText: prevDraft.slice(0, 9500) });
      }
      lastPageIdRef.current = pageId;
      const nextText = page?.contentText || '';
      setBodyDraft(nextText);
      bodyDraftRef.current = nextText;
    } else if (
      page?.contentText !== undefined &&
      document.activeElement?.getAttribute('data-page-editor') !== pageId &&
      !dirtyRef.current
    ) {
      setBodyDraft(page.contentText);
      bodyDraftRef.current = page.contentText;
    }
  }, [page?.contentText, pageId]);

  useEffect(() => {
    const flushPending = () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dirtyRef.current) {
        dirtyRef.current = false;
        updatePageRef.current(lastPageIdRef.current, { contentText: bodyDraftRef.current.slice(0, 9500) });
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

  const notify = (msg: string) => {
    setPasteFeedback(msg);
    setTimeout(() => setPasteFeedback(null), 2600);
  };

  const handleBodyChange = (val: string) => {
    setBodyDraft(val);
    bodyDraftRef.current = val;
    dirtyRef.current = true;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      dirtyRef.current = false;
      updatePage(pageId, { contentText: val.slice(0, 9500) });
    }, 600);
  };

  const flushBodySave = () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyRef.current || (page?.contentText || '') !== bodyDraftRef.current) {
      dirtyRef.current = false;
      updatePage(pageId, { contentText: bodyDraftRef.current.slice(0, 9500) });
    }
  };

  // === Inline Daily Checklist persistence ===
  const saveInlineTasks = async (nextItems: { id: string; text: string; done: boolean }[]) => {
    const content = serializeChecklistItems(nextItems);
    if (inlineChecklistBlock) {
      await updateBlock(inlineChecklistBlock.id, { content });
    } else {
      await addBlock({
        pageId,
        dateKey,
        type: 'checklist',
        x: 4,
        y: 4,
        w: 30,
        h: 24,
        zIndex: 1,
        rotation: 0,
        color: '#FFFFFF',
        title: 'Lista del día',
        content,
        meta: INLINE_CHECKLIST_META,
      });
    }
  };

  const handleAddInlineTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = newTaskText.trim();
    if (!txt) return;
    setNewTaskText('');
    await saveInlineTasks([...inlineTasks, { id: `new-${Date.now()}`, text: txt, done: false }]);
  };

  const handleToggleInlineTask = async (idx: number) => {
    const next = inlineTasks.map((it, i) => (i === idx ? { ...it, done: !it.done } : it));
    await saveInlineTasks(next);
  };

  const handleDeleteInlineTask = async (idx: number) => {
    const next = inlineTasks.filter((_, i) => i !== idx);
    await saveInlineTasks(next);
  };

  const handleSaveEditedInlineTask = async (idx: number) => {
    const trimmed = editingTaskText.trim();
    setEditingTaskIdx(null);
    if (!trimmed) {
      await handleDeleteInlineTask(idx);
      return;
    }
    const next = inlineTasks.map((it, i) => (i === idx ? { ...it, text: trimmed } : it));
    await saveInlineTasks(next);
  };

  // === Inline Daily Pulse (Top 3 priorities + Mood) ===
  const saveDailyPulse = async (nextPriorities: string[], nextMood: string) => {
    const content = JSON.stringify({ priorities: nextPriorities.slice(0, 3), mood: nextMood });
    if (inlinePulseBlock) {
      await updateBlock(inlinePulseBlock.id, { content });
    } else {
      await addBlock({
        pageId,
        dateKey,
        type: 'note',
        x: 4,
        y: 4,
        w: 24,
        h: 12,
        zIndex: 1,
        rotation: 0,
        color: '#FFFFFF',
        title: 'Pulso del día',
        content,
        meta: INLINE_PULSE_META,
      });
    }
  };

  // === Universal Paste (images, links, checklists, text) ===
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            try {
              const dataUrl = await compressImageToDataUrl(blob);
              await addBlock({
                pageId,
                dateKey,
                type: 'image',
                x: 8 + Math.random() * 14,
                y: 8 + Math.random() * 14,
                w: 32,
                h: 34,
                zIndex: floatingBlocks.length + 10,
                rotation: 0,
                color: '#FFFFFF',
                title: 'Imagen pegada',
                content: dataUrl,
                meta: '',
              });
              setMode('pointer');
              notify('Imagen pegada');
            } catch {
              notify('No se pudo procesar la imagen');
            }
            return;
          }
        }
      }

      const text = e.clipboardData?.getData('text/plain')?.trim();
      if (!text) return;
      e.preventDefault();

      if (/^https?:\/\/\S+$/i.test(text)) {
        await addBlock({
          pageId,
          dateKey,
          type: 'link',
          x: 12,
          y: 14,
          w: 34,
          h: 11,
          zIndex: floatingBlocks.length + 10,
          rotation: 0,
          color: '#FFFFFF',
          title: '',
          content: normalizeUrl(text),
          meta: '',
        });
        setMode('pointer');
        notify('Enlace añadido');
      } else {
        const isChecklist = text.split('\n').some((l) => /^([-*•]|\[\s?[x ]?\])\s+/.test(l.trim()));
        const cleanContent = isChecklist
          ? text
              .split('\n')
              .map((l) => `[ ] ${l.trim().replace(/^([-*•]|\[\s?[x ]?\])\s+/, '')}`)
              .join('\n')
          : text;
        await addBlock({
          pageId,
          dateKey,
          type: isChecklist ? 'checklist' : 'note',
          x: 10,
          y: 12,
          w: 34,
          h: 28,
          zIndex: floatingBlocks.length + 10,
          rotation: 0,
          color: '#FFFFFF',
          title: isChecklist ? 'Lista pegada' : 'Nota pegada',
          content: cleanContent,
          meta: '',
        });
        setMode('pointer');
        notify(isChecklist ? 'Lista pegada' : 'Nota pegada');
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addBlock, dateKey, floatingBlocks.length, pageId]);

  const handleCommitStroke = async (stroke: Omit<Stroke, 'ownerId' | 'createdAt'>) => {
    setUndoStack((prev) => [...prev.slice(-29), { ...stroke, ownerId: 'self' }]);
    setRedoStack([]);
    await saveStroke(stroke);
  };

  const handleUndo = async () => {
    const target = undoStack[undoStack.length - 1] || strokes[strokes.length - 1];
    if (!target) return;
    setUndoStack((prev) => prev.filter((s) => s.id !== target.id));
    setRedoStack((prev) => [...prev, target]);
    await deleteStroke(target.id);
  };

  const handleRedo = async () => {
    const target = redoStack[redoStack.length - 1];
    if (!target) return;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, target]);
    await saveStroke({
      id: target.id,
      pageId: target.pageId,
      tool: target.tool,
      color: target.color,
      width: target.width,
      opacity: target.opacity,
      points: target.points,
    });
  };

  const handleClearWholePage = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setBodyDraft('');
    setUndoStack([]);
    setRedoStack([]);
    if (page) await updatePage(pageId, { contentText: '' });
    if (strokes.length > 0) await clearPageStrokes(strokes);
    if (allPageBlocks.length > 0) await Promise.all(allPageBlocks.map((b) => deleteBlock(b.id)));
    notify('Página limpiada');
  };

  const handleDeleteCurrentPage = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (strokes.length > 0) await clearPageStrokes(strokes);
    if (allPageBlocks.length > 0) await Promise.all(allPageBlocks.map((b) => deleteBlock(b.id)));
    if (page) await deletePage(pageId);
    onDeleted?.();
  };

  const handleAddImageFile = async (file: File) => {
    try {
      const dataUrl = await compressImageToDataUrl(file);
      await addBlock({
        pageId,
        dateKey,
        type: 'image',
        x: 10,
        y: 12,
        w: 32,
        h: 34,
        zIndex: floatingBlocks.length + 10,
        rotation: 0,
        color: '#FFFFFF',
        title: file.name.slice(0, 60),
        content: dataUrl,
        meta: '',
      });
      setMode('pointer');
      notify('Imagen añadida');
    } catch {
      notify('No se pudo cargar la imagen');
    }
  };

  const handlePrintPdf = () => {
    flushBodySave();
    try {
      const inlineLines = inlineTasks.map((t) => `${t.done ? '☑' : '☐'} ${t.text}`).join('\n');
      const combinedText = [bodyDraft.trim(), inlineLines ? `\nLISTA DEL DÍA:\n${inlineLines}` : '']
        .filter(Boolean)
        .join('\n');
      exportPageToPdf({
        title: isDaily ? `${chileDay.weekdayName} ${chileDay.dayNumber}` : activeTitle,
        subtitle: isDaily ? chileDay.longDateEs : dateKey,
        template: activeTemplate,
        text: combinedText,
        blocks: floatingBlocks,
        strokes,
        fileName: `vela-${activeTitle}-${dateKey}`,
      });
      notify('PDF descargado');
    } catch {
      notify('No se pudo generar el PDF');
    }
  };

  const isTypingMode = mode === 'text';
  const isDrawingMode = mode !== 'pointer' && mode !== 'text';
  const allowDelete = canDeletePage !== undefined ? canDeletePage : !isDaily && !!page;
  const hasContentToClear =
    bodyDraft.trim().length > 0 || strokes.length > 0 || allPageBlocks.length > 0;
  const doneCount = inlineTasks.filter((t) => t.done).length;
  const totalTasks = inlineTasks.length;

  // Paper style override object when inside a customized notebook
  const paperVarsStyle: React.CSSProperties = effectivePaperBg
    ? ({
        '--paper-bg': effectivePaperBg,
        '--paper-ink': effectivePaperIsDark ? '#FFFFFF' : '#1E1B18',
        '--paper-muted': effectivePaperIsDark ? 'rgba(255,255,255,0.68)' : 'rgba(42,33,27,0.6)',
        '--paper-border': effectivePaperIsDark ? 'rgba(255,255,255,0.22)' : 'rgba(42,33,27,0.2)',
        '--rule-color': effectivePaperIsDark ? 'rgba(255,255,255,0.22)' : 'rgba(90,76,60,0.24)',
        '--grid-color': effectivePaperIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(90,76,60,0.15)',
        '--dot-color': effectivePaperIsDark ? 'rgba(255,255,255,0.3)' : 'rgba(80,68,54,0.34)',
      } as React.CSSProperties)
    : {};

  return (
    <div className="flex flex-col gap-2 h-full flex-1 min-h-0">
      {/* Editorial Header — adapts cleanly to iPad portrait, landscape & desktop */}
      {!headerHidden && (
        <div className="print-title flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
          <div className="min-w-0 w-full xl:w-auto xl:flex-1 flex items-center gap-2">
            {((isDaily && onChangeDay) || (!isDaily && onPrevPage)) && (
              <button
                type="button"
                onClick={() => (isDaily && onChangeDay ? onChangeDay(addDays(dateKey, -1)) : onPrevPage?.())}
                className="print-hide p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                aria-label={isDaily ? 'Día anterior' : 'Página anterior'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[var(--text-muted)] leading-snug">
                {!isDaily && (
                  <select
                    value={page?.folderId || folders[0]?.id || ''}
                    onChange={(e) => updatePage(pageId, { folderId: e.target.value })}
                    className="bg-transparent text-[11px] sm:text-xs text-[var(--text-muted)] font-medium outline-none cursor-pointer print-hide"
                    aria-label="Cuaderno"
                  >
                    {folders.map((f) => (
                      <option key={f.id} value={f.id} className="bg-[var(--surface-panel)] text-[var(--text-primary)]">
                        {f.name}
                      </option>
                    ))}
                  </select>
                )}
                {isDaily && (
                  <>
                    <span
                      className={`whitespace-nowrap ${
                        chileDay.isRedDay ? 'text-[#C53030] dark:text-[#F87171] font-semibold' : ''
                      }`}
                    >
                      {chileDay.dayNumber} de {chileDay.monthName.toLowerCase()} de {chileDay.year}
                    </span>
                    {chileDay.saint && (
                      <span className="hidden sm:inline opacity-85 whitespace-nowrap">
                        · Santo: {chileDay.saint}
                      </span>
                    )}
                    {chileDay.holiday && (
                      <span className="px-1.5 py-0.5 rounded bg-[#C53030]/12 text-[#C53030] dark:text-[#FCA5A5] font-semibold text-[10px] whitespace-nowrap">
                        Feriado: {chileDay.holiday.name}
                        {chileDay.holiday.irrenunciable ? ' (Irren.)' : ''}
                      </span>
                    )}
                  </>
                )}
                {pagePositionLabel && (
                  <span className="tabular-nums text-[var(--accent)] font-semibold print-hide whitespace-nowrap">
                    · {pagePositionLabel}
                  </span>
                )}
                {pasteFeedback && (
                  <span className="text-[var(--sage)] font-medium print-hide whitespace-nowrap">
                    · {pasteFeedback}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 min-w-0">
                {isDaily ? (
                  <h1
                    className={`font-display landscape-compact-title text-xl sm:text-2xl xl:text-3xl font-bold leading-tight whitespace-nowrap truncate ${
                      chileDay.isRedDay
                        ? 'text-[#C53030] dark:text-[#F87171]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {activeTitle}
                  </h1>
                ) : (
                  <input
                    type="text"
                    key={pageId}
                    defaultValue={activeTitle}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== activeTitle) updatePage(pageId, { title: v });
                    }}
                    className="font-display landscape-compact-title text-xl sm:text-2xl xl:text-3xl font-semibold text-[var(--text-primary)] bg-transparent outline-none w-full min-w-0"
                  />
                )}
                {isDaily && nextHoliday && (
                  <span
                    className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[10.5px] font-medium text-[var(--text-secondary)] shrink-0 whitespace-nowrap"
                    title={`Próximo feriado oficial en Chile: ${nextHoliday.holiday.name}`}
                  >
                    <Sparkles className="w-3 h-3 text-[#C53030]" />
                    {nextHoliday.daysUntil === 0
                      ? `Hoy: ${nextHoliday.holiday.name}`
                      : nextHoliday.daysUntil === 1
                      ? `Mañana: ${nextHoliday.holiday.name}`
                      : `${nextHoliday.holiday.name} en ${nextHoliday.daysUntil}d`}
                  </span>
                )}
              </div>
            </div>
            {((isDaily && onChangeDay) || (!isDaily && onNextPage)) && (
              <button
                type="button"
                onClick={() => (isDaily && onChangeDay ? onChangeDay(addDays(dateKey, 1)) : onNextPage?.())}
                className="print-hide p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                aria-label={isDaily ? 'Día siguiente' : 'Página siguiente'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="print-hide flex items-center gap-1.5 flex-wrap w-full xl:w-auto xl:justify-end xl:shrink-0">
            {isDaily && onChangeDay && (
              <label
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
                title="Ir a cualquier fecha"
              >
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="date"
                  value={dateKey}
                  onChange={(e) => {
                    if (e.target.value) onChangeDay(e.target.value);
                  }}
                  className="bg-transparent text-xs outline-none cursor-pointer w-[108px] text-[var(--text-primary)]"
                />
              </label>
            )}

            {isDaily && (
              <button
                type="button"
                onClick={() => setPulseOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  pulseOpen
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
                title="Prioridades y ánimo del día"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Enfoque</span>
              </button>
            )}

            {/* Universal Copy & Paste */}
            <button
              type="button"
              onClick={() => {
                copyDayToClipboard(dateKey);
                notify('Contenido del día copiado');
              }}
              title="Copiar texto, lista, recordatorios y notas de este día"
              className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
              aria-label="Copiar día"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            {dayClipboard && (
              <button
                type="button"
                onClick={async () => {
                  await pasteDayClipboard(dateKey, pageId);
                  notify(`Pegado desde ${dayClipboard.sourceDateKey}`);
                }}
                title={`Pegar contenido copiado (${dayClipboard.sourceDateKey})`}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pegar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMode(isTypingMode ? 'fineliner' : 'text')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                isTypingMode
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
              }`}
              title="Cambiar entre escribir con teclado o dibujar con lápiz"
            >
              <Type className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isTypingMode ? 'Teclado' : 'Escribir'}</span>
            </button>

            {onAddContinuationPage && (
              <button
                type="button"
                onClick={onAddContinuationPage}
                title="Agregar una siguiente hoja para continuar escribiendo"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Nueva hoja</span>
              </button>
            )}

            <select
              value={selectedCustomTplId || activeTemplate}
              onChange={(e) => {
                const val = e.target.value;
                const isCustom = customTemplates.some((t) => t.id === val);
                if (isCustom) {
                  const tpl = customTemplates.find((t) => t.id === val)!;
                  setSelectedCustomTplId(tpl.id);
                  updatePage(pageId, { template: tpl.baseStyle });
                } else {
                  setSelectedCustomTplId('');
                  updatePage(pageId, { template: val as PaperTemplate });
                }
              }}
              aria-label="Plantilla de página"
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] px-2 py-1.5 text-xs font-medium outline-none cursor-pointer"
            >
              {PAPER_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id} className="bg-[var(--surface-panel)]">
                  {t.label}
                </option>
              ))}
              {customTemplates.length > 0 && (
                <optgroup label="Mis plantillas">
                  {customTemplates.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[var(--surface-panel)]">
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <button
              type="button"
              onClick={handlePrintPdf}
              title="Descargar página en PDF"
              aria-label="Descargar página en PDF"
              className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!pageLockEnabled) {
                  if (hasPin) lockPage(pageId);
                  else setShowLockSetup(true);
                } else if (!pageLocked) {
                  relockPage(pageId);
                }
              }}
              title={pageLockEnabled ? 'Volver a bloquear página' : 'Bloquear página con código o huella'}
              aria-label="Bloquear página"
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                pageLockEnabled
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
              }`}
            >
              {pageLockEnabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>

            {pageLockEnabled && !pageLocked && (
              <button
                type="button"
                onClick={() => removePageLock(pageId)}
                title="Quitar bloqueo permanentemente"
                className="hidden sm:inline-flex px-2 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[11px] font-medium text-[var(--text-muted)] hover:text-[#A85858] cursor-pointer"
              >
                Sin clave
              </button>
            )}

            <button
              type="button"
              onClick={() => updatePage(pageId, { pinned: !page?.pinned })}
              title={page?.pinned ? 'Quitar fijado' : 'Fijar en la pizarra'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                page?.pinned
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)]'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>

            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            )}

            {allowDelete && page && (
              <button
                type="button"
                onClick={handleDeleteCurrentPage}
                title="Eliminar página"
                className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[#A85858] hover:bg-[#A85858]/15 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Pulso del Día (Top 3 priorities + Mood + Progress) */}
      {!headerHidden && isDaily && pulseOpen && (
        <div className="print-hide rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3.5 py-2.5 flex flex-wrap items-center gap-3 shadow-xs">
          <div className="flex-1 min-w-[220px] grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/70 px-2.5 py-1.5">
                <span className="text-[10px] font-bold text-[var(--accent)] shrink-0">{i + 1}.</span>
                <input
                  type="text"
                  value={priorityDrafts[i] || ''}
                  placeholder={`Prioridad ${i + 1}`}
                  onChange={(e) => {
                    const next = [...priorityDrafts];
                    next[i] = e.target.value;
                    setPriorityDrafts(next);
                  }}
                  onBlur={() => saveDailyPulse(priorityDrafts, inlinePulse.mood)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                  className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
              Ánimo
            </span>
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => saveDailyPulse(priorityDrafts, inlinePulse.mood === m.id ? '' : m.id)}
                title={m.label}
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  inlinePulse.mood === m.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                {m.icon}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top Horizontal Tool Dock */}
      <DrawingToolbar
        mode={mode}
        setMode={setMode}
        color={color}
        setColor={setColor}
        width={width}
        setWidth={setWidth}
        opacity={opacity}
        setOpacity={setOpacity}
        pencilOnly={pencilOnly}
        setPencilOnly={setPencilOnly}
        canUndo={undoStack.length > 0 || strokes.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearStrokes={() => clearPageStrokes(strokes)}
        strokeCount={strokes.length}
        onClearPage={handleClearWholePage}
        hasContentToClear={hasContentToClear}
        onDeletePage={allowDelete && (page || isDaily) ? handleDeleteCurrentPage : undefined}
        deletePageTitle={activeTitle}
        headerHidden={headerHidden}
        onToggleHeader={() => setHeaderHidden((v) => !v)}
        textFormat={textFormat}
        onChangeTextFormat={setTextFormat}
        showTextTool
        onAddNote={async () => {
          await addBlock({
            pageId,
            dateKey,
            type: 'note',
            x: 8 + Math.random() * 14,
            y: 10 + Math.random() * 14,
            w: 32,
            h: 26,
            zIndex: floatingBlocks.length + 10,
            rotation: 0,
            color: '#FFE047',
            title: 'Nueva nota',
            content: '',
            meta: 'shape:tape',
          });
          setMode('text');
        }}
        onAddChecklist={async () => {
          await addBlock({
            pageId,
            dateKey,
            type: 'checklist',
            x: 44,
            y: 12,
            w: 32,
            h: 30,
            zIndex: floatingBlocks.length + 10,
            rotation: 0,
            color: '#2DD4BF',
            title: 'Pendientes',
            content: '[ ] Primera tarea',
            meta: '',
          });
          setMode('text');
        }}
        onAddImageFile={handleAddImageFile}
        onAddLink={() => setShowLinkModal(true)}
        onAddSticker={async (stickerId) => {
          await addBlock({
            pageId,
            dateKey,
            type: 'sticker',
            x: 34 + Math.random() * 18,
            y: 18 + Math.random() * 18,
            w: 16,
            h: 14,
            zIndex: Math.min(35, floatingBlocks.length + 32),
            rotation: 0,
            color: 'transparent',
            title: stickerId,
            content: stickerId,
            meta: '',
          });
          setMode('pointer');
          notify('Sticker añadido');
        }}
        hasClipboardBlock={!!clipboardBlock}
        onPasteBlock={() => {
          if (clipboardBlock) {
            duplicateBlock(clipboardBlock, pageId, dateKey);
            notify('Elemento pegado');
          }
        }}
      />

      {/* Full-width Sheet fitted inside viewport */}
      <div className={`flex-1 min-h-0 flex flex-col overflow-hidden ${isDrawingMode ? 'canvas-touch-none' : ''}`}>
        <PageFlipContainer
          pageKey={pageId}
          onPrev={isDaily && onChangeDay ? () => onChangeDay(addDays(dateKey, -1)) : onPrevPage}
          onNext={isDaily && onChangeDay ? () => onChangeDay(addDays(dateKey, 1)) : onNextPage}
          canPrev={isDaily ? !!onChangeDay : !!onPrevPage}
          canNext={isDaily ? !!onChangeDay : !!onNextPage}
          prevLabel={isDaily ? 'Día anterior' : 'Anterior'}
          nextLabel={isDaily ? 'Día siguiente' : 'Siguiente'}
          disableMouseDrag={isDrawingMode || isTypingMode}
          disableTouchSwipe={isDrawingMode}
        >
          <div
            style={paperVarsStyle}
            className={`print-sheet relative flex-1 h-full min-h-0 rounded-2xl bg-[var(--paper-bg)] text-[var(--paper-ink)] shadow-xl shadow-black/15 overflow-hidden flex flex-col ${
              isDrawingMode ? 'canvas-touch-none' : ''
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={async (e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file && file.type.startsWith('image/')) await handleAddImageFile(file);
            }}
          >
            <PageFrame borderStyle={effectiveBorderStyle} />

            {/* Embedded Daily Checklist directly INSIDE Today's paper (NOT a sticky note!) */}
            {isDaily && (
              <div className="relative z-[25] border-b border-[var(--paper-border)] bg-[var(--paper-bg)]/85 px-4 sm:px-6 pt-2.5 pb-2 shrink-0 print:block">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setChecklistOpen((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[var(--paper-ink)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <ListChecks className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Lista del día</span>
                    {totalTasks > 0 && (
                      <span className="tabular-nums text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                        {doneCount}/{totalTasks}
                      </span>
                    )}
                    {checklistOpen ? <ChevronUp className="w-3.5 h-3.5 opacity-60" /> : <ChevronDown className="w-3.5 h-3.5 opacity-60" />}
                  </button>

                  <div className="flex items-center gap-2 print-hide">
                    {totalTasks > 0 && (
                      <div className="hidden sm:flex items-center gap-1.5">
                        <div className="w-20 h-1.5 rounded-full bg-black/10 overflow-hidden">
                          <div
                            className="h-full bg-[var(--sage)] transition-all"
                            style={{ width: `${Math.round((doneCount / totalTasks) * 100)}%` }}
                          />
                        </div>
                        {confirmClearInline ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await saveInlineTasks([]);
                                setConfirmClearInline(false);
                              }}
                              className="px-1.5 py-0.5 rounded bg-[#A85858] text-white text-[10px] font-semibold cursor-pointer"
                            >
                              ¿Borrar lista?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmClearInline(false)}
                              className="text-[10px] text-[var(--paper-muted)] cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmClearInline(true)}
                            className="text-[10.5px] text-[var(--paper-muted)] hover:text-[#A85858] cursor-pointer"
                          >
                            Vaciar
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {checklistOpen && (
                  <div className="mt-2 space-y-1.5">
                    {inlineTasks.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 max-h-28 overflow-y-auto pr-1">
                        {inlineTasks.map((task, idx) => (
                          <div
                            key={`${task.id}-${idx}`}
                            className="flex items-center gap-1.5 text-xs group/dt"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleInlineTask(idx)}
                              aria-label={task.done ? 'Desmarcar' : 'Completar'}
                              className={`w-3.5 h-3.5 rounded border shrink-0 flex items-center justify-center cursor-pointer ${
                                task.done
                                  ? 'bg-[var(--sage)] border-[var(--sage)] text-white'
                                  : 'border-[var(--paper-border)]'
                              }`}
                            >
                              {task.done && <Check className="w-2.5 h-2.5" />}
                            </button>
                            {editingTaskIdx === idx ? (
                              <input
                                type="text"
                                autoFocus
                                value={editingTaskText}
                                onChange={(e) => setEditingTaskText(e.target.value)}
                                onBlur={() => handleSaveEditedInlineTask(idx)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSaveEditedInlineTask(idx);
                                  } else if (e.key === 'Escape') {
                                    setEditingTaskIdx(null);
                                  }
                                }}
                                className="flex-1 min-w-0 bg-black/5 rounded px-1 py-0.5 text-xs outline-none text-[var(--paper-ink)]"
                              />
                            ) : (
                              <span
                                onClick={() => {
                                  setEditingTaskIdx(idx);
                                  setEditingTaskText(task.text);
                                }}
                                title="Toca para editar"
                                className={`flex-1 min-w-0 truncate cursor-text ${
                                  task.done ? 'line-through text-[var(--paper-muted)]' : 'text-[var(--paper-ink)]'
                                }`}
                              >
                                {task.text}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteInlineTask(idx)}
                              aria-label="Eliminar tarea"
                              className="p-0.5 text-[var(--paper-muted)] hover:text-[#A85858] opacity-70 sm:opacity-0 sm:group-hover/dt:opacity-100 cursor-pointer shrink-0 print-hide"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAddInlineTask} className="print-hide flex items-center gap-1.5 max-w-md">
                      <Plus className="w-3.5 h-3.5 text-[var(--paper-muted)] shrink-0" />
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder="Agregar tarea directamente a la hoja de hoy..."
                        className="flex-1 min-w-0 bg-transparent text-xs text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] outline-none py-0.5 border-b border-dashed border-[var(--paper-border)] focus:border-[var(--accent)]"
                      />
                      {newTaskText.trim() && (
                        <button
                          type="submit"
                          className="text-[11px] font-semibold text-[var(--accent)] cursor-pointer px-1.5"
                        >
                          Añadir
                        </button>
                      )}
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* Main Paper Surface (textarea + template + floating blocks + Apple Pencil layer) */}
            <div className="relative flex-1 min-h-0 overflow-hidden">
              {activeTemplate !== 'dots' && activeTemplate !== 'ruled' && activeTemplate !== 'grid' && (
                <PaperTemplateBg template={activeTemplate} customSections={activeCustomSections} />
              )}

              <textarea
                data-page-editor={pageId}
                value={bodyDraft}
                onChange={(e) => handleBodyChange(e.target.value)}
                onBlur={flushBodySave}
                readOnly={!isTypingMode}
                placeholder={
                  isTypingMode
                    ? 'Empieza a escribir con tu teclado... (se guarda automáticamente)'
                    : ''
                }
                className={`absolute inset-0 z-[12] w-full h-full resize-none bg-transparent outline-none text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] ${
                  isDrawingMode ? 'overflow-hidden' : 'overflow-y-auto'
                } ${
                  design.paperFont === 'serif' ? 'font-paper-serif' : 'font-sans'
                } ${
                  activeTemplate === 'ruled'
                    ? 'editor-paper-ruled'
                    : activeTemplate === 'grid'
                    ? 'editor-paper-grid'
                    : activeTemplate === 'dots'
                    ? 'editor-paper-dots'
                    : activeTemplate === 'cornell'
                    ? 'text-[15px] leading-[32px] pt-[52px] pr-9 pb-10 pl-[27%]'
                    : activeTemplate === 'meeting'
                    ? 'text-[15px] leading-[32px] pt-[128px] px-9 pb-10'
                    : 'text-[15px] leading-[28px] p-6 sm:p-8'
                } ${
                  isTypingMode ? 'pointer-events-auto cursor-text' : 'pointer-events-none select-none'
                }`}
                aria-label="Texto de la página"
                style={{
                  ...(effectiveFontFamily ? { fontFamily: effectiveFontFamily } : {}),
                  ...getTextFormatCss(textFormat),
                }}
              />

              <BlockLayer
                blocks={floatingBlocks}
                interactive={mode === 'pointer'}
                editable={mode === 'pointer' || mode === 'text'}
                onUpdate={updateBlock}
                onDelete={deleteBlock}
                onCopy={(b) => {
                  setClipboardBlock(b);
                  notify('Elemento copiado');
                }}
                onDuplicate={(b) => duplicateBlock(b, pageId, dateKey)}
              />

              <div className={`absolute inset-0 z-30 ${isDrawingMode ? 'pointer-events-auto canvas-touch-none' : 'pointer-events-none'}`}>
                <DrawingCanvas
                  key={pageId}
                  pageId={pageId}
                  strokes={strokes}
                  mode={mode}
                  color={color}
                  width={width}
                  strokeOpacity={opacity}
                  pencilOnly={pencilOnly}
                  forceTouchNone={isDrawingMode}
                  darkMode={effectivePaperBg ? effectivePaperIsDark : theme === 'dark'}
                  onCommitStroke={handleCommitStroke}
                  onEraseStroke={deleteStroke}
                />
              </div>

              {!bodyDraft && strokes.length === 0 && floatingBlocks.length === 0 && !isTypingMode && !pageLocked && (
                <div className="print-hide absolute inset-0 pointer-events-none flex items-center justify-center p-8 z-[11]">
                  <p className="text-xs font-medium text-[var(--paper-muted)] text-center max-w-xs">
                    Elige «Teclado» para redactar o selecciona un lápiz arriba para escribir con Apple Pencil sin mover la hoja.
                  </p>
                </div>
              )}

              {onAddContinuationPage && (
                <button
                  type="button"
                  onClick={onAddContinuationPage}
                  className="print-hide absolute right-3 bottom-3 z-[35] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--paper-border)] bg-[var(--paper-bg)]/90 text-[11px] font-semibold text-[var(--paper-ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] shadow-sm cursor-pointer"
                  title="Crear una siguiente hoja para continuar"
                >
                  <Plus className="w-3 h-3" />
                  <span>Siguiente hoja</span>
                </button>
              )}
            </div>

            {pageLocked && <PageLockOverlay pageId={pageId} title={activeTitle} />}
          </div>
        </PageFlipContainer>
      </div>

      {/* Add Link Modal */}
      {showLinkModal && (
        <div
          className="print-hide fixed inset-0 z-[95] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShowLinkModal(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isValidHttpUrl(linkUrl)) return;
              await addBlock({
                pageId,
                dateKey,
                type: 'link',
                x: 16,
                y: 18,
                w: 36,
                h: 11,
                zIndex: floatingBlocks.length + 10,
                rotation: 0,
                color: '#FFFFFF',
                title: linkTitle.trim(),
                content: normalizeUrl(linkUrl),
                meta: '',
              });
              setLinkUrl('');
              setLinkTitle('');
              setShowLinkModal(false);
              setMode('pointer');
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Insertar enlace
              </h3>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)]">Dirección URL</label>
                <input
                  type="text"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://ejemplo.com"
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)]">Título (opcional)</label>
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Nombre del enlace"
                  className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
              >
                Añadir enlace
              </button>
            </div>
          </form>
        </div>
      )}

      {showLockSetup && (
        <PageLockSetupModal
          pageId={pageId}
          pageTitle={activeTitle}
          onClose={() => setShowLockSetup(false)}
        />
      )}
    </div>
  );
};
