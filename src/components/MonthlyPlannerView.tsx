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
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { useAgenda, usePageStrokes } from '../context/AgendaContext';
import { useDesign } from '../context/DesignContext';
import { useSecurity } from '../context/SecurityContext';
import { getChileDayInfo } from '../lib/chileCalendar';
import { getDaySummary, serializeChecklistItems } from '../lib/dailyContent';
import {
  formatLongDateEs,
  getMonthGrid,
  MONTHS_ES,
  todayKey,
  toDateKey,
  toMonthKey,
  WEEKDAYS_SHORT_ES,
} from '../lib/dateUtils';
import { compressImageToDataUrl, normalizeUrl } from '../lib/imageUtils';
import { exportMonthlyToPdf } from '../lib/pdfExporter';
import { getTextFormatCss, usePageTextFormat } from '../lib/textFormat';
import { CanvasMode, Stroke } from '../types';
import { BlockLayer } from './BlockLayer';
import { DrawingCanvas } from './DrawingCanvas';
import { DrawingToolbar } from './DrawingToolbar';
import { PageFlipContainer } from './PageFlipContainer';
import { PageFrame } from './PageFrame';
import { PageLockOverlay, PageLockSetupModal } from './PageLockOverlay';

interface MonthlyPlannerViewProps {
  selectedDateKey: string;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onSelectDay: (dateKey: string) => void;
  onOpenDailyPage: (dateKey: string) => void;
}

export const MonthlyPlannerView: React.FC<MonthlyPlannerViewProps> = ({
  selectedDateKey,
  isFullscreen = false,
  onToggleFullscreen,
  onSelectDay,
  onOpenDailyPage,
}) => {
  const {
    theme,
    reminders,
    pages,
    blocks,
    ensurePage,
    updatePage,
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
    addReminder,
    deleteReminder,
    clearDayData,
  } = useAgenda();
  const { design } = useDesign();
  const { hasPin, isPageLockedSetting, isPageCurrentlyLocked, lockPage, relockPage } = useSecurity();
  const [showLockSetup, setShowLockSetup] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [confirmClearDay, setConfirmClearDay] = useState(false);
  const [clearDayIncludeRems, setClearDayIncludeRems] = useState(false);
  const [clearingDay, setClearingDay] = useState(false);

  const initialDate = useMemo(() => {
    const [y, m] = selectedDateKey.split('-').map((n) => parseInt(n, 10));
    return new Date(y || new Date().getFullYear(), (m || new Date().getMonth() + 1) - 1, 1);
  }, [selectedDateKey]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [showDayPanel, setShowDayPanel] = useState(false);

  const monthKey = toMonthKey(new Date(viewYear, viewMonth, 1));
  const pageId = `month-${monthKey}`;
  const monthPage = useMemo(() => pages.find((p) => p.id === pageId), [pages, pageId]);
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
  const [quickTitle, setQuickTitle] = useState('');

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
  }, [pageId]);

  // Editable monthly notes synced to Firestore
  const [monthNotesDraft, setMonthNotesDraft] = useState(monthPage?.contentText || '');
  const monthNotesRef = useRef(monthPage?.contentText || '');
  const monthDirtyRef = useRef(false);
  const notesTimerRef = useRef<number | null>(null);
  const lastMonthRef = useRef(pageId);
  const persistMonthRef = useRef<(id: string, text: string) => Promise<void>>(async () => {});

  const persistMonthNotes = async (text: string, targetPageId = pageId) => {
    monthDirtyRef.current = false;
    if (targetPageId === pageId && !monthPage) {
      await ensurePage({
        id: targetPageId,
        title: `${MONTHS_ES[viewMonth]} ${viewYear}`,
        kind: 'monthly',
        dateKey: `${monthKey}-01`,
        template: 'ruled',
      });
    }
    await updatePage(targetPageId, { contentText: text.slice(0, 9500) });
  };
  persistMonthRef.current = (id, text) => persistMonthNotes(text, id);

  useEffect(() => {
    if (lastMonthRef.current !== pageId) {
      if (monthDirtyRef.current) {
        const prevId = lastMonthRef.current;
        const prevText = monthNotesRef.current;
        monthDirtyRef.current = false;
        if (notesTimerRef.current) {
          window.clearTimeout(notesTimerRef.current);
          notesTimerRef.current = null;
        }
        persistMonthRef.current(prevId, prevText);
      }
      lastMonthRef.current = pageId;
      const nextText = monthPage?.contentText || '';
      setMonthNotesDraft(nextText);
      monthNotesRef.current = nextText;
    } else if (
      monthPage?.contentText !== undefined &&
      document.activeElement?.getAttribute('data-month-notes') !== pageId &&
      !monthDirtyRef.current
    ) {
      setMonthNotesDraft(monthPage.contentText);
      monthNotesRef.current = monthPage.contentText;
    }
  }, [pageId, monthPage?.contentText]);

  useEffect(() => {
    const flushPending = () => {
      if (notesTimerRef.current) {
        window.clearTimeout(notesTimerRef.current);
        notesTimerRef.current = null;
      }
      if (monthDirtyRef.current) {
        monthDirtyRef.current = false;
        persistMonthRef.current(lastMonthRef.current, monthNotesRef.current);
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

  // Universal Ctrl+V paste in Monthly planner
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
                dateKey: monthKey,
                type: 'image',
                x: 16,
                y: 20,
                w: 28,
                h: 30,
                zIndex: pageBlocks.length + 10,
                rotation: 0,
                color: '#FFFFFF',
                title: 'Imagen pegada',
                content: dataUrl,
                meta: '',
              });
              setMode('pointer');
              setPdfNotice('Imagen pegada');
              window.setTimeout(() => setPdfNotice(null), 2200);
            } catch {
              setPdfNotice('No se pudo pegar la imagen');
              window.setTimeout(() => setPdfNotice(null), 2400);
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
          dateKey: monthKey,
          type: 'link',
          x: 16,
          y: 20,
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
        setPdfNotice('Enlace añadido');
      } else {
        const isChecklist = text.split('\n').some((l) => /^([-*•]|\[\s?[x ]?\])\s+/.test(l.trim()));
        await addBlock({
          pageId,
          dateKey: monthKey,
          type: isChecklist ? 'checklist' : 'note',
          x: 16,
          y: 20,
          w: 28,
          h: 26,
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
        setPdfNotice(isChecklist ? 'Lista pegada' : 'Nota pegada');
      }
      window.setTimeout(() => setPdfNotice(null), 2200);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addBlock, monthKey, pageBlocks.length, pageId]);

  const grid = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const today = todayKey();

  const remindersByDay = useMemo(() => {
    const map: Record<string, typeof reminders> = {};
    reminders.forEach((r) => {
      if (!r.dueDate) return;
      if (!map[r.dueDate]) map[r.dueDate] = [];
      map[r.dueDate].push(r);
    });
    return map;
  }, [reminders]);

  const pagesByDay = useMemo(() => {
    const map: Record<string, typeof pages> = {};
    pages.forEach((p) => {
      if (!p.dateKey) return;
      if (!map[p.dateKey]) map[p.dateKey] = [];
      map[p.dateKey].push(p);
    });
    return map;
  }, [pages]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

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

  const selectedDayReminders = remindersByDay[selectedDateKey] || [];
  const selectedDayChile = useMemo(() => getChileDayInfo(selectedDateKey), [selectedDateKey]);
  const selectedDaySummary = useMemo(
    () => getDaySummary(selectedDateKey, pages, blocks),
    [selectedDateKey, pages, blocks]
  );
  const selectedDayHasText = selectedDaySummary.writtenText.length > 0;
  const selectedDayBlockCount = selectedDaySummary.floatingBlocks.length;
  const isDrawingMode = mode !== 'pointer' && mode !== 'text';

  const handleClearWholePage = async () => {
    if (notesTimerRef.current) {
      window.clearTimeout(notesTimerRef.current);
      notesTimerRef.current = null;
    }
    setMonthNotesDraft('');
    setUndoStack([]);
    setRedoStack([]);
    if (monthPage) await updatePage(pageId, { contentText: '' });
    if (strokes.length > 0) await clearPageStrokes(strokes);
    if (pageBlocks.length > 0) await Promise.all(pageBlocks.map((b) => deleteBlock(b.id)));
  };

  return (
    <div className="flex flex-col gap-2 h-full flex-1 min-h-0">
      {/* Header */}
      {!headerHidden && (
      <div className="print-title flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-center justify-between lg:justify-start gap-2.5 min-w-0">
          <div className="min-w-0">
            {pdfNotice && (
              <p className="print-hide text-[11px] text-[var(--accent)] font-semibold whitespace-nowrap">
                {pdfNotice}
              </p>
            )}
            <h1 className="font-display landscape-compact-title text-xl sm:text-2xl xl:text-3xl font-bold text-[var(--text-primary)] tabular-nums leading-tight whitespace-nowrap truncate">
              {MONTHS_ES[viewMonth]} {viewYear}
            </h1>
          </div>
          <div className="print-hide flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-primary)] cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                onSelectDay(toDateKey(now));
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] text-[var(--text-primary)] cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="print-hide flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setMode(mode === 'text' ? 'fineliner' : 'text')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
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
                persistMonthNotes(monthNotesDraft);
              }
              try {
                exportMonthlyToPdf({
                  monthLabel: `${MONTHS_ES[viewMonth]} ${viewYear}`,
                  weekdays: WEEKDAYS_SHORT_ES,
                  cells: grid.map((cell) => {
                    const key = toDateKey(cell.date);
                    return {
                      dateNum: cell.date.getDate(),
                      inMonth: cell.inCurrentMonth,
                      reminders: remindersByDay[key] || [],
                    };
                  }),
                  notes: monthNotesDraft,
                  strokes,
                  fileName: `vela-${MONTHS_ES[viewMonth]}-${viewYear}`,
                });
                setPdfNotice('PDF descargado');
                window.setTimeout(() => setPdfNotice(null), 2200);
              } catch {
                setPdfNotice('No se pudo generar el PDF');
                window.setTimeout(() => setPdfNotice(null), 2600);
              }
            }}
            title="Descargar mes en PDF"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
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
            title="Bloquear mes con código o huella"
            aria-label="Bloquear mes"
            className={`p-2 rounded-lg border cursor-pointer ${
              isPageLockedSetting(pageId)
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            {isPageLockedSetting(pageId) ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowDayPanel((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            {showDayPanel ? 'Ocultar día' : 'Ver día'}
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

      {/* Top Horizontal Toolbar */}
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
          monthNotesDraft.trim().length > 0 || strokes.length > 0 || pageBlocks.length > 0
        }
        clearPageTitle="¿Limpiar todo este mes?"
        clearPageDesc="Se borrarán las notas mensuales, los trazos y los elementos fijados en esta hoja mensual."
        headerHidden={headerHidden}
        onToggleHeader={() => setHeaderHidden((v) => !v)}
        textFormat={textFormat}
        onChangeTextFormat={setTextFormat}
        showTextTool
        onAddNote={async () => {
          await addBlock({
            pageId,
            dateKey: monthKey,
            type: 'note',
            x: 16,
            y: 22,
            w: 28,
            h: 26,
            zIndex: pageBlocks.length + 10,
            rotation: 0,
            color: '#FFE047',
            title: 'Nota del mes',
            content: '',
            meta: 'shape:tape',
          });
          setMode('text');
        }}
        onAddSticker={async (stickerId) => {
          await addBlock({
            pageId,
            dateKey: monthKey,
            type: 'sticker',
            x: 40,
            y: 35,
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
          if (clipboardBlock) duplicateBlock(clipboardBlock, pageId, monthKey);
        }}
      />

      {/* Full-width Monthly Sheet fitted to screen */}
      <div className={`flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden ${isDrawingMode ? 'canvas-touch-none' : ''}`}>
        <div className="flex-1 flex flex-col lg:flex-row gap-3 min-w-0 min-h-0">
          <PageFlipContainer
            pageKey={pageId}
            onPrev={handlePrevMonth}
            onNext={handleNextMonth}
            prevLabel="Mes anterior"
            nextLabel="Mes siguiente"
            alwaysShowArrows
            disableMouseDrag={isDrawingMode}
            disableTouchSwipe={isDrawingMode}
          >
            <div className={`print-sheet relative flex-1 h-full min-h-0 rounded-2xl bg-[var(--paper-bg)] text-[var(--paper-ink)] shadow-xl shadow-black/15 overflow-hidden flex flex-col ${isDrawingMode ? 'canvas-touch-none' : ''}`}>
              <PageFrame borderStyle={design.borderStyle} />

              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                <div className="w-full flex-1 min-h-0 flex flex-col">
              <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--surface-sidebar)]/80 shrink-0">
                {WEEKDAYS_SHORT_ES.map((wd, idx) => (
                  <div
                    key={wd}
                    className={`py-1.5 px-1 sm:px-2 text-center text-[10.5px] sm:text-xs font-semibold truncate ${
                      idx === 6 ? 'text-[#F87171]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="hidden sm:inline">{wd}</span>
                    <span className="sm:hidden">{wd.slice(0, 2)}</span>
                  </div>
                ))}
              </div>

              <div className="relative flex-1 min-h-0 grid grid-cols-7 auto-rows-fr touch-pan-y">
                {grid.map(({ date, inCurrentMonth }) => {
                  const key = toDateKey(date);
                  const isToday = key === today;
                  const isSelected = key === selectedDateKey;
                  const chileInfo = getChileDayInfo(key);
                  const dayRems = remindersByDay[key] || [];
                  const daySummary = getDaySummary(key, pages, blocks);

                  return (
                    <button
                      key={key}
                      type="button"
                      data-allow-swipe="true"
                      onClick={() => {
                        onSelectDay(key);
                        setShowDayPanel(true);
                      }}
                      onDoubleClick={() => onOpenDailyPage(key)}
                      className={`relative border-r border-b border-[var(--paper-border)] p-1 sm:p-1.5 text-left flex flex-col justify-start transition-colors min-h-0 cursor-pointer overflow-hidden ${
                        !inCurrentMonth
                          ? 'opacity-40 text-[var(--paper-muted)]'
                          : isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : chileInfo.isRedDay
                          ? 'bg-[#EF4444]/[0.06] hover:bg-[#EF4444]/[0.12]'
                          : 'hover:bg-[var(--accent-soft)]/50'
                      }`}
                    >
                      <div className="flex items-start justify-between w-full gap-0.5">
                        <span
                          className={`text-[11px] sm:text-xs font-bold tabular-nums w-5 h-5 sm:w-6 sm:h-6 rounded-full inline-flex items-center justify-center shrink-0 ${
                            isToday
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : chileInfo.isRedDay
                              ? 'text-[#EF4444] dark:text-[#F87171]'
                              : isSelected
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--paper-ink)]'
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        {daySummary.checklistTotal > 0 && (
                          <span className="text-[9px] font-semibold text-[var(--accent)] tabular-nums shrink-0 mt-0.5">
                            {daySummary.checklistDone}/{daySummary.checklistTotal}✓
                          </span>
                        )}
                      </div>

                      {/* Chilean Holiday Badge */}
                      {chileInfo.holiday && (
                        <div
                          title={`${chileInfo.holiday.name}${chileInfo.holiday.irrenunciable ? ' (Irrenunciable)' : ''}`}
                          className="mt-0.5 px-1 py-0.2 rounded bg-[#C53030]/12 text-[#C53030] dark:text-[#FCA5A5] text-[9px] font-semibold leading-tight truncate w-full"
                        >
                          {chileInfo.holiday.name}
                        </div>
                      )}

                      {/* Santoral (subtle, shown when cell has space) */}
                      {chileInfo.saint && (
                        <div className="text-[8.5px] leading-tight text-[var(--paper-muted)] truncate w-full">
                          {chileInfo.saint}
                        </div>
                      )}

                      {/* Reminders + Daily written notes integrated */}
                      <div className="mt-0.5 space-y-0.5 w-full overflow-hidden">
                        {dayRems.slice(0, 2).map((r) => (
                          <div
                            key={r.id}
                            className={`text-[9.5px] leading-tight truncate ${
                              r.completed
                                ? 'line-through text-[var(--paper-muted)]'
                                : r.priority === 'high'
                                ? 'text-[#A85858] font-medium'
                                : 'text-[var(--paper-ink)]/90'
                            }`}
                          >
                            {r.dueTime ? `${r.dueTime} ` : ''}{r.title}
                          </div>
                        ))}
                        {daySummary.writtenSnippet && dayRems.length < 2 && (
                          <div className="text-[9px] leading-tight text-[var(--accent)] truncate">
                            ✎ {daySummary.writtenSnippet}
                          </div>
                        )}
                        {dayRems.length > 2 && (
                          <div className="text-[9px] text-[var(--paper-muted)] tabular-nums">
                            +{dayRems.length - 2} más
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}

                <BlockLayer
                  blocks={pageBlocks}
                  interactive={mode === 'pointer'}
                  editable={mode === 'pointer' || mode === 'text'}
                  onUpdate={updateBlock}
                  onDelete={deleteBlock}
                  onCopy={setClipboardBlock}
                  onDuplicate={(b) => duplicateBlock(b, pageId, monthKey)}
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
                    darkMode={theme === 'dark'}
                    onCommitStroke={handleCommitStroke}
                    onEraseStroke={deleteStroke}
                  />
                </div>
              </div>
                </div>
              </div>

              {/* Monthly Keyboard Notes Area (compact & adaptive) */}
              <div className="border-t border-[var(--paper-border)] bg-[var(--paper-bg)] px-3 sm:px-5 py-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--paper-muted)]">
                    Notas del mes
                  </p>
                  {monthNotesDraft.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMonthNotesDraft('');
                        persistMonthNotes('');
                      }}
                      className="print-hide inline-flex items-center gap-1 text-[11px] text-[#A85858] hover:underline cursor-pointer"
                    >
                      <Eraser className="w-3 h-3" />
                      <span>Borrar notas</span>
                    </button>
                  )}
                </div>
                <textarea
                  data-month-notes={pageId}
                  value={monthNotesDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMonthNotesDraft(val);
                    monthNotesRef.current = val;
                    monthDirtyRef.current = true;
                    if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
                    notesTimerRef.current = window.setTimeout(() => persistMonthNotes(val), 650);
                  }}
                  onBlur={() => {
                    if (notesTimerRef.current) {
                      window.clearTimeout(notesTimerRef.current);
                      notesTimerRef.current = null;
                    }
                    if (monthDirtyRef.current || (monthPage?.contentText || '') !== monthNotesRef.current) {
                      persistMonthNotes(monthNotesRef.current);
                    }
                  }}
                  rows={2}
                  placeholder="Anota objetivos, fechas clave o recordatorios del mes..."
                  className={`mt-1 w-full bg-transparent resize-none outline-none text-[var(--paper-ink)] placeholder:text-[var(--paper-muted)] ${
                    design.paperFont === 'serif' ? 'font-paper-serif' : 'font-sans'
                  }`}
                  style={{
                    fontSize: '14px',
                    lineHeight: '28px',
                    backgroundImage:
                      'linear-gradient(to bottom, transparent 27px, var(--rule-color) 27px, var(--rule-color) 28px)',
                    backgroundSize: '100% 28px',
                    backgroundAttachment: 'local',
                    paddingTop: '4px',
                    ...getTextFormatCss(textFormat),
                  }}
                />
              </div>

              {isPageCurrentlyLocked(pageId) && (
                <PageLockOverlay pageId={pageId} title={`${MONTHS_ES[viewMonth]} ${viewYear}`} />
              )}
            </div>
          </PageFlipContainer>

          {/* Collapsible Day Summary Drawer with Chile Holiday, Santoral, Written Notes & Inline Checklist */}
          {showDayPanel && (
            <aside className="print-hide lg:w-76 shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-4 flex flex-col gap-3 overflow-y-auto">
              <div>
                <p
                  className={`text-[11px] font-semibold capitalize ${
                    selectedDayChile.isRedDay ? 'text-[#C53030] dark:text-[#F87171]' : 'text-[var(--accent)]'
                  }`}
                >
                  {selectedDayChile.longDateEs}
                </p>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Resumen del día
                </h2>
                {selectedDayChile.holiday && (
                  <p className="mt-1 inline-block px-2 py-0.5 rounded bg-[#C53030]/12 text-[#C53030] dark:text-[#FCA5A5] text-[11px] font-semibold">
                    Feriado: {selectedDayChile.holiday.name}
                    {selectedDayChile.holiday.irrenunciable ? ' (Irrenunciable)' : ''}
                  </p>
                )}
                {selectedDayChile.saint && (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Santo del día: <span className="font-medium text-[var(--text-secondary)]">{selectedDayChile.saint}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenDailyPage(selectedDateKey)}
                  className="w-full py-2 px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-medium cursor-pointer"
                >
                  Abrir hoja diaria (teclado/lápiz)
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      copyDayToClipboard(selectedDateKey);
                      setPdfNotice('Día copiado');
                      window.setTimeout(() => setPdfNotice(null), 2000);
                    }}
                    className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </button>
                  <button
                    type="button"
                    disabled={!dayClipboard}
                    onClick={async () => {
                      if (!dayClipboard) return;
                      await pasteDayClipboard(selectedDateKey);
                      setPdfNotice(`Pegado desde ${dayClipboard.sourceDateKey}`);
                      window.setTimeout(() => setPdfNotice(null), 2200);
                    }}
                    className="py-1.5 px-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ClipboardPaste className="w-3 h-3" />
                    <span>Pegar</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClearDayIncludeRems(false);
                    setConfirmClearDay(true);
                  }}
                  className="w-full py-1.5 px-3 rounded-lg border border-[#A85858]/40 text-[#A85858] hover:bg-[#A85858]/10 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Borrar lo escrito de este día</span>
                </button>
              </div>

              {/* Integrated Daily Written Text */}
              {(selectedDayHasText || selectedDayBlockCount > 0) && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-2.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    <FileText className="w-3 h-3" />
                    <span>Lo escrito hoy</span>
                  </div>
                  {selectedDayHasText ? (
                    <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap line-clamp-5">
                      {selectedDaySummary.writtenText}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {selectedDayBlockCount} elemento(s) fijado(s) en la hoja diaria.
                    </p>
                  )}
                </div>
              )}

              {/* Integrated Daily Inline Checklist */}
              {selectedDaySummary.checklistTotal > 0 && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="w-3 h-3" />
                      Lista del día
                    </span>
                    <span className="tabular-nums">
                      {selectedDaySummary.checklistDone}/{selectedDaySummary.checklistTotal}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {selectedDaySummary.checklistItems.map((it, idx) => (
                      <button
                        key={`${it.id}-${idx}`}
                        type="button"
                        onClick={async () => {
                          if (!selectedDaySummary.checklistBlock) return;
                          const next = selectedDaySummary.checklistItems.map((x, i) =>
                            i === idx ? { ...x, done: !x.done } : x
                          );
                          await updateBlock(selectedDaySummary.checklistBlock.id, {
                            content: serializeChecklistItems(next),
                          });
                        }}
                        className="w-full flex items-start gap-1.5 text-left text-xs cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-3.5 h-3.5 rounded shrink-0 border flex items-center justify-center ${
                            it.done ? 'bg-[var(--sage)] border-[var(--sage)] text-white' : 'border-[var(--border-hairline)]'
                          }`}
                        >
                          {it.done && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className={it.done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                          {it.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!quickTitle.trim()) return;
                  await addReminder({
                    title: quickTitle.trim(),
                    notes: '',
                    dueDate: selectedDateKey,
                    dueTime: '',
                    priority: 'medium',
                    category: 'general',
                    repeat: 'none',
                    completed: false,
                    tags: [],
                  });
                  setQuickTitle('');
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Añadir recordatorio..."
                  className="flex-1 min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] cursor-pointer"
                  aria-label="Añadir recordatorio"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="space-y-1.5 border-t border-[var(--border-hairline)]/60 pt-2 overflow-y-auto flex-1">
                {selectedDayReminders.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">Sin recordatorios.</p>
                ) : (
                  selectedDayReminders.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 text-xs py-1 px-1.5 rounded-lg hover:bg-[var(--surface-subtle)]/60 group"
                    >
                      <p className={`min-w-0 flex-1 ${r.completed ? 'line-through text-[var(--text-muted)]' : 'font-medium text-[var(--text-primary)]'}`}>
                        {r.dueTime ? `${r.dueTime} · ` : ''}{r.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => deleteReminder(r.id)}
                        title="Eliminar este pendiente"
                        aria-label="Eliminar pendiente"
                        className="p-1 rounded text-[var(--text-muted)] hover:text-[#A85858] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {confirmClearDay && (
        <div
          className="print-hide fixed inset-0 z-[110] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setConfirmClearDay(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                ¿Borrar lo escrito este día?
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Se borrará el texto, los trazos con lápiz y las notas o stickers de la hoja diaria del{' '}
                <strong>{formatLongDateEs(selectedDateKey)}</strong>.
              </p>
            </div>

            {selectedDayReminders.length > 0 && (
              <label className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 px-3 py-2.5 text-xs text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearDayIncludeRems}
                  onChange={(e) => setClearDayIncludeRems(e.target.checked)}
                  className="w-4 h-4 accent-[#A85858]"
                />
                <span>
                  También borrar los recordatorios de este día ({selectedDayReminders.length})
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={clearingDay}
                onClick={() => setConfirmClearDay(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={clearingDay}
                onClick={async () => {
                  setClearingDay(true);
                  try {
                    await clearDayData(selectedDateKey, clearDayIncludeRems);
                    setConfirmClearDay(false);
                    setPdfNotice('Contenido del día eliminado');
                    window.setTimeout(() => setPdfNotice(null), 2400);
                  } finally {
                    setClearingDay(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#A85858] hover:bg-[#8E4646] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {clearingDay ? 'Borrando...' : 'Sí, borrar día'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showLockSetup && (
        <PageLockSetupModal
          pageId={pageId}
          pageTitle={`${MONTHS_ES[viewMonth]} ${viewYear}`}
          onClose={() => setShowLockSetup(false)}
        />
      )}
    </div>
  );
};
