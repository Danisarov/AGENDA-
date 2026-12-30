import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PageFlipContainerProps {
  /** Unique key representing the current page/week/month to trigger slide animation */
  pageKey: string;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  prevLabel?: string;
  nextLabel?: string;
  /** Disable horizontal drag-to-slide when user is actively drawing/typing with mouse */
  disableMouseDrag?: boolean;
  /** Disable touch swipe entirely (e.g., while drawing with finger on canvas) */
  disableTouchSwipe?: boolean;
  /** Show subtle translucent side chevrons persistently (great for touch tablets / month gallery) */
  alwaysShowArrows?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Clean horizontal photo-gallery swipe container (no 3D book flip).
 * - Uses Pointer Events with strict Apple Pencil / stylus rejection + palm-rejection cooldown.
 * - Single-finger horizontal swipe works smoothly over Hoy, Semana, Mes, and Notebook pages.
 * - Buttons tagged with `data-allow-swipe="true"` (such as calendar day cells) allow both
 *   normal tap selection AND horizontal swipe navigation without phantom clicks after sliding.
 * - Alt+ArrowLeft / Alt+ArrowRight keyboard shortcuts.
 */
export const PageFlipContainer: React.FC<PageFlipContainerProps> = ({
  pageKey,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  prevLabel = 'Página anterior',
  nextLabel = 'Página siguiente',
  disableMouseDrag = false,
  disableTouchSwipe = false,
  alwaysShowArrows = false,
  className = '',
  children,
}) => {
  const gestureRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    active: boolean;
    locked: 'h' | 'v' | null;
    source: 'touch' | 'mouse';
  } | null>(null);
  const activePenCountRef = useRef(0);
  const lastPenTimeRef = useRef(0);
  const suppressClickUntilRef = useRef(0);

  const [dragX, setDragX] = useState(0);
  const [slideAnim, setSlideAnim] = useState<'next' | 'prev' | null>(null);
  const animTimerRef = useRef<number | null>(null);

  const triggerNext = useCallback(() => {
    if (!onNext || !canNext) return;
    setSlideAnim('next');
    onNext();
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => setSlideAnim(null), 280);
  }, [canNext, onNext]);

  const triggerPrev = useCallback(() => {
    if (!onPrev || !canPrev) return;
    setSlideAnim('prev');
    onPrev();
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => setSlideAnim(null), 280);
  }, [canPrev, onPrev]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowRight' && onNext && canNext) {
        e.preventDefault();
        triggerNext();
      } else if (e.key === 'ArrowLeft' && onPrev && canPrev) {
        e.preventDefault();
        triggerPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canNext, canPrev, onNext, onPrev, triggerNext, triggerPrev]);

  const isPenRecentlyActive = () => {
    return activePenCountRef.current > 0 || Date.now() - lastPenTimeRef.current < 750;
  };

  const isBlockedControl = (target: EventTarget | null, source: 'touch' | 'mouse') => {
    const el = target as HTMLElement | null;
    if (!el) return false;
    if (el.closest('a, select, input, canvas')) return true;
    const btn = el.closest('button');
    if (btn && btn.getAttribute('data-allow-swipe') !== 'true') return true;
    if (source === 'mouse' && el.closest('textarea, [contenteditable="true"]')) return true;
    return false;
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handlePointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'pen') {
      activePenCountRef.current += 1;
      lastPenTimeRef.current = Date.now();
      gestureRef.current = null;
      setDragX(0);
    }
  };

  const handlePointerUpGlobal = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'pen') {
      activePenCountRef.current = Math.max(0, activePenCountRef.current - 1);
      lastPenTimeRef.current = Date.now();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'pen') {
      gestureRef.current = null;
      setDragX(0);
      return;
    }

    if (e.pointerType === 'touch') {
      if (disableTouchSwipe || isPenRecentlyActive()) {
        gestureRef.current = null;
        return;
      }
      if (!e.isPrimary) {
        gestureRef.current = null;
        setDragX(0);
        return;
      }
      if (isBlockedControl(e.target, 'touch')) {
        gestureRef.current = null;
        return;
      }
      gestureRef.current = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        active: true,
        locked: null,
        source: 'touch',
      };
      return;
    }

    if (disableMouseDrag || e.button !== 0 || isBlockedControl(e.target, 'mouse')) {
      gestureRef.current = null;
      return;
    }
    gestureRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      active: true,
      locked: null,
      source: 'mouse',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'pen') {
      lastPenTimeRef.current = Date.now();
      gestureRef.current = null;
      if (dragX !== 0) setDragX(0);
      return;
    }

    const st = gestureRef.current;
    if (!st || !st.active || st.pointerId !== e.pointerId) return;

    if (st.source === 'touch' && (disableTouchSwipe || isPenRecentlyActive())) {
      gestureRef.current = null;
      setDragX(0);
      return;
    }

    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;

    if (!st.locked) {
      const minDist = st.source === 'touch' ? 12 : 10;
      if (Math.abs(dx) < minDist && Math.abs(dy) < minDist) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        st.locked = 'h';
      } else {
        st.locked = 'v';
        gestureRef.current = null;
        return;
      }
    }

    if (st.locked === 'h') {
      if ((dx > 0 && (!onPrev || !canPrev)) || (dx < 0 && (!onNext || !canNext))) {
        setDragX(dx * 0.16);
      } else {
        setDragX(Math.max(-260, Math.min(260, dx)));
      }
    }
  };

  const finishGesture = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e) handlePointerUpGlobal(e);
    const st = gestureRef.current;
    if (e && st && st.pointerId !== e.pointerId) return;

    gestureRef.current = null;
    const dx = dragX;
    setDragX(0);

    if (!st || st.locked !== 'h') return;
    if (Math.abs(dx) > 18) {
      // Prevent phantom tap on day buttons right after sliding
      suppressClickUntilRef.current = Date.now() + 260;
    }
    if (dx <= -44 && onNext && canNext) {
      triggerNext();
    } else if (dx >= 44 && onPrev && canPrev) {
      triggerPrev();
    }
  };

  const dragOpacity = dragX !== 0 ? Math.max(0.7, 1 - Math.abs(dragX) / 560) : 1;
  const dragScale = dragX !== 0 ? Math.max(0.975, 1 - Math.abs(dragX) / 5000) : 1;

  return (
    <div
      className={`relative flex-1 flex flex-col min-h-0 overflow-hidden gallery-swipe-stage group/flip ${className}`}
      onClickCapture={handleClickCapture}
      onPointerDownCapture={handlePointerDownCapture}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishGesture}
      onPointerCancel={(e) => {
        handlePointerUpGlobal(e);
        gestureRef.current = null;
        setDragX(0);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && gestureRef.current?.source === 'mouse') {
          finishGesture(e);
        }
      }}
    >
      <div
        key={pageKey}
        className={`relative flex-1 flex flex-col min-h-0 will-change-transform ${
          slideAnim === 'next'
            ? 'animate-gallery-next'
            : slideAnim === 'prev'
            ? 'animate-gallery-prev'
            : ''
        }`}
        style={
          dragX !== 0
            ? {
                transform: `translate3d(${dragX * 0.62}px, 0, 0) scale(${dragScale})`,
                opacity: dragOpacity,
                transition: 'none',
              }
            : {
                transform: 'translate3d(0, 0, 0) scale(1)',
                opacity: 1,
                transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
              }
        }
      >
        {children}
      </div>

      {/* Subtle side gallery navigation arrows */}
      {onPrev && canPrev && (
        <button
          type="button"
          onClick={triggerPrev}
          title={`${prevLabel} (Alt+←)`}
          aria-label={prevLabel}
          className={`${
            alwaysShowArrows ? 'flex opacity-55 hover:opacity-100' : 'hidden sm:flex opacity-0 group-hover/flip:opacity-90 hover:opacity-100'
          } print:hidden items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-[42] w-8 h-10 rounded-full border border-[var(--border-hairline)] glass-surface text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] shadow-md transition-opacity cursor-pointer`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}
      {onNext && canNext && (
        <button
          type="button"
          onClick={triggerNext}
          title={`${nextLabel} (Alt+→)`}
          aria-label={nextLabel}
          className={`${
            alwaysShowArrows ? 'flex opacity-55 hover:opacity-100' : 'hidden sm:flex opacity-0 group-hover/flip:opacity-90 hover:opacity-100'
          } print:hidden items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-[42] w-8 h-10 rounded-full border border-[var(--border-hairline)] glass-surface text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] shadow-md transition-opacity cursor-pointer`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      {/* Sleek floating swipe indicator pill while sliding */}
      {Math.abs(dragX) > 30 && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed top-1/2 -translate-y-1/2 z-[60] print:hidden flex items-center gap-1 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] px-3.5 py-1.5 text-xs font-semibold shadow-xl ${
            dragX < 0 ? 'right-4' : 'left-4'
          }`}
        >
          {dragX < 0 ? (
            <>
              <span>{nextLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{prevLabel}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
