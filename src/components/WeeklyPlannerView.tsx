import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  FileText,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Type,
  Unlock,
} from 'lucide-react';
import { useAgenda, usePageStrokes } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { useSecurity } from '../context/SecurityContext';
import { getChileDayInfo } from '../lib/chileCalendar';
import { getDaySummary } from '../lib/dailyContent';
import {
  addDays,
  fromDateKey,
  getISOWeekNumber,
  getWeekDays,
  MONTHS_ES,
  todayKey,
  toDateKey,
  toWeekKey,
  WEEKDAYS_LONG_ES,
} from '../lib/dateUtils';
import { compressImageToDataUrl, normalizeUrl } from '../lib/imageUtils';
import { exportWeeklyToPdf } from '../lib/pdfExporter';
import { getTextFormatCss, usePageTextFormat } from '../lib/textFormat';
import { CanvasMode, Stroke } from '../types';
import { BlockLayer } from './BlockLayer';
import { DrawingCanvas } from './DrawingCanvas';
import { DrawingToolbar } from './DrawingToolbar';
import { PageFlipContainer } from './PageFlipContainer';
import { PageFrame } from './PageFrame';
import { PageLockOverlay, PageLockSetupModal } from './PageLockOverlay';

interface WeeklyPlannerViewProps {
  selectedDateKey: string;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onSelectDay: (dateKey: string) => void;
  onOpenDailyPage: (dateKey: string) => void;
}

export const WeeklyPlannerView: React.FC<WeeklyPlannerViewProps> = ({
  selectedDateKey,
  isFullscreen = false,
  onToggleFullscreen,
  onSelectDay,
  onOpenDailyPage,
}) => {
  const {
    theme,
    pages,
    reminders,
    blocks,
    ensurePage,
    updatePage,
    addReminder,
    updateReminder,
    saveStroke,
    deleteStroke,
    clearPageStrokes,
    addBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    clipboardBlock,
    setClipboardBlock,
    dayClipboard,
    copyDayToClipboard,
    pasteDayClipboard,
  } = useAgenda();
  const { design } = useDesign();
  const { hasPin, isPageLockedSetting, isPageCurrentlyLocked, lockPage, relockPage } = useSecurity();
  const [showLockSetup, setShowLockSetup] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const [anchorDateKey, setAnchorDateKey] = useState(selectedDateKey);
  const anchorDate = fromDateKey(anchorDateKey);
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDateKey]);
  const weekKey = toWeekKey(anchorDate);
  const weekNumber = getISOWeekNumber(anchorDate);
  const pageId = `week-${weekKey.replace('week-', '')}`;

  const weekPage = useMemo(() => pages.find((p) => p.id === pageId), [pages, pageId]);
  const strokes = usePageStrokes(pageId);
  const pageBlocks = useMemo(() => blocks.filter((b) => b.pageId === pageId), [blocks, pageId]);

  const [mode, setMode] = useState<CanvasMode>('text');
  const [color, setColor] = useState('auto');
  const [width, setWidth] = useState(1.8);
  const [opacity, setOpacity] = useState(1);
  const [pencilOnly, setPencilOnly] = useState(true);
  const [textFormat, setTextFormat] = usePageTextFormat(pageId);
  const [undoStack, setUndoStack] = useState<Stroke[]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[]>([]);
  const [inputs, setInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
  }, [pageId]);

  // Keyboard-editable weekly notes synced to Firestore
  const [weekNotesDraft, setWeekNotesDraft] = useState(weekPage?.contentText || '');
  const weekNotesRef = useRef(weekPage?.contentText || '');
  const weekDirtyRef = useRef(false);
  const notesTimerRef = useRef<number | null>(null);
  const lastWeekRef = useRef(pageId);
  const persistWeekRef = useRef<(id: string, text: string) => Promise<void>>(async () => {});

  const persistWeekNotes = async (text: string, targetPageId = pageId) => {
    weekDirtyRef.current = false;
    if (targetPageId === pageId && !weekPage) {
      await ensurePage({
        id: targetPageId,
        title: `Semana ${weekNumber}`,
        kind: 'weekly',
        dateKey: anchorDateKey,
        template: 'dots',
      });
    }
    await updatePage(targetPageId, { contentText: text.slice(0, 9500) });
  };
  persistWeekRef.current = (id, text) => persistWeekNotes(text, id);

  useEffect(() => {
    if (lastWeekRef.current !== pageId) {
      if (weekDirtyRef.current) {
        const prevId = lastWeekRef.current;
        const prevText = weekNotesRef.current;
        weekDirtyRef.current = false;
        if (notesTimerRef.current) {
          window.clearTimeout(notesTimerRef.current);
          notesTimerRef.current = null;
        }
        persistWeekRef.current(prevId, prevText);
      }
      lastWeekRef.current = pageId;
      const nextText = weekPage?.contentText || '';
      setWeekNotesDraft(nextText);
      weekNotesRef.current = nextText;
    } else if (weekPage?.contentText !== undefined && document.activeElement?.getAttribute('data-week-notes') !== pageId && !weekDirtyRef.current) {
      setWeekNotesDraft(weekPage.contentText);
      weekNotesRef.current = weekPage.contentText;
    }
  }, [pageId, weekPage?.contentText]);

  useEffect(() => {
    const flushPending = () => {
      if (notesTimerRef.current) {
        window.clearTimeout(notesTimerRef.current);
        notesTimerRef.current = null;
      }
      if (weekDirtyRef.current) {
        weekDirtyRef.current = false;
        persistWeekRef.current(lastWeekRef.current, weekNotesRef.current);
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
    setPdfNotice(msg);
    window.setTimeout(() => setPdfNotice(null), 2400);
  };

  // Universal Ctrl+V paste (images, links, checklists, notes) in Weekly planner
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
                dateKey: anchorDateKey,
                type: 'image',
                x: 12,
                y: 16,
                w: 28,
                h: 32,
                zIndex: pageBlocks.length + 10,
                rotation: 0,
                color: '#FFFFFF',
                title: 'Imagen pegada',
                content: dataUrl,
                meta: '',
              });
              setMode('pointer');
              notify('Imagen pegada');
            } catch {
              notify('No se pudo pegar la imagen');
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
          dateKey: anchorDateKey,
          type: 'link',
          x: 14,
          y: 18,
          w: 30,
          h: 11,
          zIndex: pageBlocks.length + 10,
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
        await addBlock({
          pageId,
          dateKey: anchorDateKey,
          type: isChecklist ? 'checklist' : 'note',
          x: 14,
          y: 18,
          w: 30,
          h: 28,
          zIndex: pageBlocks.length + 10,
          rotation: 0,
          color: isChecklist ? '#2DD4BF' : '#FFE047',
          title: isChecklist ? 'Lista pegada' : 'Nota pegada',
          content: isChecklist
            ? text.split('\n').map((l) => `[ ] ${l.trim().replace(/^([-*•]|\[\s?[x ]?\])\s+/, '')}`).join('\n')
            : text,
          meta: isChecklist ? 'shape:fold' : 'shape:tape',
        });
        setMode('pointer');
        notify(isChecklist ? 'Lista pegada' : 'Nota pegada');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addBlock, anchorDateKey, pageBlocks.length, pageId]);

  const today = todayKey();
  const firstMonth = MONTHS_ES[weekDays[0].getMonth()];
  const lastMonth = MONTHS_ES[weekDays[6].getMonth()];
  const headingRange =
    firstMonth === lastMonth
      ? `${weekDays[0].getDate()} – ${weekDays[6].getDate()} de ${firstMonth}`
      : `${weekDays[0].getDate()} ${firstMonth.slice(0, 3)} – ${weekDays[6].getDate()} ${lastMonth.slice(0, 3)}`;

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

  const handleAddTask = async (dayKey: string) => {
    const text = (inputs[dayKey] || '').trim();
    if (!text) return;
    await addReminder({
      title: text,
      notes: '',
      dueDate: dayKey,
      dueTime: '',
      priority: 'medium',
      category: 'general',
      repeat: 'none',
      completed: false,
      tags: [],
    });
    setInputs((prev) => ({ ...prev, [dayKey]: '' }));
  };

  const handleClearWholePage = async () => {
    if (notesTimerRef.current) {
      window.clearTimeout(notesTimerRef.current);
      notesTimerRef.current = null;
    }
    setWeekNotesDraft('');
    setUndoStack([]);
    setRedoStack([]);
    if (weekPage) await updatePage(pageId, { contentText: '' });
    if (strokes.length > 0) await clearPageStrokes(strokes);
    if (pageBlocks.length > 0) await Promise.all(pageBlocks.map((b) => deleteBlock(b.id)));
  };

  return (
    <div className="flex flex-col gap-2 h-full flex-1 min-h-0">
      {!headerHidden && (
      <div className="print-title flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-center justify-between lg:justify-start gap-2.5 min-w-0">
          <div className="min-w-0">
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
              Semana {weekNumber}
              {pdfNotice && <span className="ml-2 text-[var(--accent)] font-semibold">· {pdfNotice}</span>}
            </p>
            <h1 className="font-display landscape-compact-title text-xl sm:text-2xl xl:text-3xl font-bold text-[var(--text-primary)] leading-tight whitespace-nowrap truncate">
              {headingRange}
            </h1>
          </div>
          <div className="print-hide flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAnchorDateKey(addDays(anchorDateKey, -7))}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-primary)] cursor-pointer"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const t = todayKey();
                setAnchorDateKey(t);
                onSelectDay(t);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setAnchorDateKey(addDays(anchorDateKey, 7))}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-primary)] cursor-pointer"
              aria-label="Semana siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="print-hide flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setMode(mode === 'text' ? 'fineliner' : 'text')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              mode === 'text'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
            title="Alternar entre teclado y lápiz"
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{mode === 'text' ? 'Escribiendo' : 'Escribir'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (notesTimerRef.current) {
                window.clearTimeout(notesTimerRef.current);
                persistWeekNotes(weekNotesDraft);
              }
              try {
                exportWeeklyToPdf({
                  headingRange,
                  weekNumber,
                  days: weekDays.map((d, idx) => {
                    const key = toDateKey(d);
                    return {
                      label: WEEKDAYS_LONG_ES[idx],
                      dateNum: d.getDate(),
                      reminders: reminders.filter((r) => r.dueDate === key),
                    };
                  }),
                  notes: weekNotesDraft,
                  strokes,
                  fileName: `vela-semana-${weekNumber}`,
                });
                setPdfNotice('PDF descargado');
                window.setTimeout(() => setPdfNotice(null), 2200);
              } catch {
                setPdfNotice('No se pudo generar el PDF');
                window.setTimeout(() => setPdfNotice(null), 2600);
              }
            }}
            title="Descargar semana en PDF"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isPageLockedSetting(pageId)) {
                if (hasPin) lockPage(pageId);
                else setShowLockSetup(true);
              } else if (!isPageCurrentlyLocked(pageId)) {
                relockPage(pageId);
              }
            }}
            title="Bloquear semana con código o huella"
            aria-label="Bloquear semana"
            className={`p-2 rounded-lg border cursor-pointer ${
              isPageLockedSetting(pageId)
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            {isPageLockedSetting(pageId) ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
      )}

      {/* Top horizontal toolbar */}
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
        hasContentToClear={
          weekNotesDraft.trim().length > 0 || strokes.length > 0 || pageBlocks.length > 0
        }
        clearPageTitle="¿Limpiar toda esta semana?"
        clearPageDesc="Se borrarán las notas semanales, los trazos y los elementos fijados en esta hoja semanal."
        headerHidden={headerHidden}
        onToggleHeader={() => setHeaderHidden((v) => !v)}
        textFormat={textFormat}
        onChangeTextFormat={setTextFormat}
        showTextTool
        onAddNote={async () => {
          await addBlock({
            pageId,
            dateKey: anchorDateKey,
            type: 'note',
            x: 68,
            y: 55,
            w: 28,
            h: 32,
            zIndex: pageBlocks.length + 10,
            rotation: 0,
            color: '#FFE047',
            title: 'Notas semanales',
            content: '',
            meta: 'shape:tape',
          });
          setMode('text');
        }}
        onAddSticker={async (stickerId) => {
          await addBlock({
            pageId,
            dateKey: anchorDateKey,
            type: 'sticker',
            x: 42,
            y: 25,
            w: 14,
            h: 12,
            zIndex: Math.min(35, pageBlocks.length + 32),
            rotation: 0,
            color: 'transparent',
            title: stickerId,
            content: stickerId,
            meta: '',
          });
          setMode('pointer');
        }}
        hasClipboardBlock={!!clipboardBlock}
        onPasteBlock={() => {
          if (clipboardBlock) duplicateBlock(clipboardBlock, pageId, anchorDateKey);
        }}
      />

      {/* Full-width week sheet fitted inside viewport */}
      <div className={`flex-1 min-h-0 flex flex-col overflow-hidden ${mode !== 'pointer' && mode !== 'text' ? 'canvas-touch-none' : ''}`}>
        <PageFlipContainer
          pageKey={pageId}
          onPrev={() => setAnchorDateKey(addDays(anchorDateKey, -7))}
          onNext={() => setAnchorDateKey(addDays(anchorDateKey, 7))}
          prevLabel="Semana anterior"
          nextLabel="Semana siguiente"
          alwaysShowArrows
          disableMouseDrag={mode !== 'pointer'}
          disableTouchSwipe={mode !== 'pointer' && mode !== 'text'}
        >
          <div className={`print-sheet relative flex-1 h-full min-h-0 rounded-2xl bg-[var(--paper-bg)] text-[var(--paper-ink)] shadow-xl shadow-black/15 overflow-hidden ${mode !== 'pointer' && mode !== 'text' ? 'canvas-touch-none' : ''}`}>
            <PageFrame borderStyle={design.borderStyle} />

            <div className={`grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 auto-rows-fr h-full min-h-0 ${mode !== 'pointer' && mode !== 'text' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
              {weekDays.map((d, idx) => {
                const key = toDateKey(d);
                const isToday = key === today;
                const chileInfo = getChileDayInfo(key);
                const dayTasks = reminders.filter((r) => r.dueDate === key);
                const summary = getDaySummary(key, pages, blocks);

                return (
                  <div
                    key={key}
                    className={`p-2 sm:p-2.5 lg:p-3 border-r border-b border-[var(--paper-border)] flex flex-col min-h-[120px] ${
                      isToday
                        ? 'bg-[var(--accent-soft)]'
                        : chileInfo.isRedDay
                        ? 'bg-[#EF4444]/[0.055]'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between pb-1.5 border-b border-[var(--paper-border)] gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDay(key);
                          onOpenDailyPage(key);
                        }}
                        className="flex flex-col items-start text-left hover:opacity-80 cursor-pointer min-w-0"
                        title={`Abrir hoja diaria de ${WEEKDAYS_LONG_ES[idx]} ${d.getDate()}`}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`font-display text-lg font-semibold truncate ${
                              chileInfo.isRedDay ? 'text-[#C53030] dark:text-[#F87171]' : 'text-[var(--paper-ink)]'
                            }`}
                          >
                            {WEEKDAYS_LONG_ES[idx]}
                          </span>
                          <span
                            className={`text-xs tabular-nums shrink-0 ${
                              isToday
                                ? 'font-bold text-[var(--accent)]'
                                : chileInfo.isRedDay
                                ? 'font-bold text-[#C53030] dark:text-[#F87171]'
                                : 'text-[var(--paper-muted)]'
                            }`}
                          >
                            {d.getDate()}
                          </span>
                        </div>
                        {chileInfo.holiday && (
                          <span className="text-[9.5px] font-semibold text-[#C53030] dark:text-[#FCA5A5] truncate max-w-full">
                            {chileInfo.holiday.name}
                          </span>
                        )}
                        {!chileInfo.holiday && chileInfo.saint && (
                          <span className="text-[9.5px] text-[var(--paper-muted)] truncate max-w-full">
                            {chileInfo.saint}
                          </span>
                        )}
                      </button>
                      <div className="print-hide flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            copyDayToClipboard(key);
                            notify(`Copiado ${d.getDate()} ${WEEKDAYS_LONG_ES[idx].slice(0, 3)}`);
                          }}
                          title="Copiar todo el día"
                          className="p-1 rounded text-[var(--paper-muted)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {dayClipboard && (
                          <button
                            type="button"
                            onClick={async () => {
                              await pasteDayClipboard(key);
                              notify(`Pegado en ${d.getDate()} ${WEEKDAYS_LONG_ES[idx].slice(0, 3)}`);
                            }}
                            title={`Pegar aquí (${dayClipboard.sourceDateKey})`}
                            className="p-1 rounded text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer"
                          >
                            <ClipboardPaste className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto">
                      {/* Reminders */}
                      {dayTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => updateReminder(t.id, { completed: !t.completed })}
                          className="w-full flex items-start gap-2 text-left text-xs leading-snug text-[var(--paper-ink)] cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 w-3.5 h-3.5 rounded shrink-0 border flex items-center justify-center ${
                              t.completed
                                ? 'bg-[var(--sage)] border-[var(--sage)] text-white'
                                : 'border-[var(--paper-border)]'
                            }`}
                          >
                            {t.completed && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span className={t.completed ? 'line-through text-[var(--paper-muted)]' : ''}>
                            {t.dueTime ? `${t.dueTime} · ` : ''}{t.title}
                          </span>
                        </button>
                      ))}

                      {/* Integrated Daily Checklist progress */}
                      {summary.checklistTotal > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDay(key);
                            onOpenDailyPage(key);
                          }}
                          className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded-md bg-[var(--accent-soft)]/70 text-[10.5px] font-medium text-[var(--paper-ink)] hover:opacity-80 cursor-pointer"
                        >
                          <ListChecks className="w-3 h-3 text-[var(--accent)] shrink-0" />
                          <span className="truncate">
                            Lista del día: {summary.checklistDone}/{summary.checklistTotal}
                          </span>
                        </button>
                      )}

                      {/* Integrated Daily Written Snippet */}
                      {summary.writtenSnippet && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDay(key);
                            onOpenDailyPage(key);
                          }}
                          className="w-full flex items-start gap-1.5 px-1.5 py-1 rounded-md border border-[var(--paper-border)]/70 bg-black/[0.02] text-left text-[10.5px] leading-snug text-[var(--paper-ink)]/85 hover:border-[var(--accent)] cursor-pointer"
                        >
                          <FileText className="w-3 h-3 mt-0.5 text-[var(--accent)] shrink-0" />
                          <span className="line-clamp-2">{summary.writtenSnippet}</span>
                        </button>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddTask(key);
                      }}
                      className="print-hide mt-2 pt-1.5 border-t border-[var(--paper-border)] flex items-center gap-1"
                    >
                      <input
                        type="text"
                        value={inputs[key] || ''}
                        onChange={(e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder="Tarea del día..."
                        className="flex-1 min-w-0 bg-transparent text-xs text-[var(--paper-ink)] outline-none placeholder:text-[var(--paper-muted)]"
                      />
                      <button
                        type="submit"
                        aria-label="Añadir tarea"
                        className="p-1 text-[var(--paper-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                );
              })}

              {/* Editable keyboard notes panel for the week (aligned to dot pitch) */}
              <div className="p-3.5 bg-[var(--paper-bg)] flex flex-col justify-between min-h-[160px]">
                <div className="flex flex-col flex-1 min-h-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-base font-bold text-[var(--accent)]">
                      Notas de la semana
                    </p>
                    {weekNotesDraft.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setWeekNotesDraft('');
                          persistWeekNotes('');
                        }}
                        className="print-hide inline-flex items-center gap-1 text-[11px] text-[#A85858] hover:underline cursor-pointer"
                      >
                        <Eraser className="w-3 h-3" />
                        <span>Borrar</span>
                      </button>
                    )}
                  </div>
                  <textarea
                    data-week-notes={pageId}
                    value={weekNotesDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWeekNotesDraft(val);
                      weekNotesRef.current = val;
                      weekDirtyRef.current = true;
                      if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
                      notesTimerRef.current = window.setTimeout(() => persistWeekNotes(val), 650);
                    }}
                    onBlur={() => {
                      if (notesTimerRef.current) {
                        window.clearTimeout(notesTimerRef.current);
                        notesTimerRef.current = null;
                      }
                      if (weekDirtyRef.current || (weekPage?.contentText || '') !== weekNotesRef.current) {
                        persistWeekNotes(weekNotesRef.current);
                      }
                    }}
                    placeholder="Objetivos o apuntes semanales..."
                    className={`mt-1 flex-1 w-full bg-transparent resize-none outline-none editor-paper-dots-compact text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] ${
                      design.paperFont === 'serif' ? 'font-paper-serif' : 'font-sans'
                    }`}
                    style={getTextFormatCss(textFormat)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDailyPage(selectedDateKey)}
                  className="print-hide mt-2 self-start text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Abrir hoja diaria →
                </button>
              </div>
            </div>

            <BlockLayer
              blocks={pageBlocks}
              interactive={mode === 'pointer'}
              editable={mode === 'pointer' || mode === 'text'}
              onUpdate={updateBlock}
              onDelete={deleteBlock}
              onCopy={setClipboardBlock}
              onDuplicate={(b) => duplicateBlock(b, pageId, anchorDateKey)}
            />

            <div className={`absolute inset-0 z-30 ${mode !== 'pointer' && mode !== 'text' ? 'pointer-events-auto canvas-touch-none' : 'pointer-events-none'}`}>
              <DrawingCanvas
                key={pageId}
                pageId={pageId}
                strokes={strokes}
                mode={mode}
                color={color}
                width={width}
                strokeOpacity={opacity}
                pencilOnly={pencilOnly}
                forceTouchNone={mode !== 'pointer' && mode !== 'text'}
                darkMode={theme === 'dark'}
                onCommitStroke={handleCommitStroke}
                onEraseStroke={deleteStroke}
              />
            </div>

            {isPageCurrentlyLocked(pageId) && (
              <PageLockOverlay pageId={pageId} title={`Semana ${weekNumber}`} />
            )}
          </div>
        </PageFlipContainer>
      </div>

      {showLockSetup && (
        <PageLockSetupModal
          pageId={pageId}
          pageTitle={`Semana ${weekNumber}`}
          onClose={() => setShowLockSetup(false)}
        />
      )}
    </div>
  );
};
