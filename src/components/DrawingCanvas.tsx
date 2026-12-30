import React, { useCallback, useEffect, useRef } from 'react';
import {
  CanvasMode,
  decodeStrokeData,
  encodeStrokePoints,
  LIMITS,
  makeSafeId,
  Stroke,
  StrokePoint,
  StrokeTool,
} from '../types';

interface DrawingCanvasProps {
  pageId: string;
  strokes: Stroke[];
  mode: CanvasMode;
  color: string;
  width: number;
  pencilOnly: boolean;
  darkMode: boolean;
  onCommitStroke: (stroke: Omit<Stroke, 'ownerId' | 'createdAt'>) => void;
  onEraseStroke: (strokeId: string) => void;
  strokeOpacity?: number;
  forceTouchNone?: boolean;
  className?: string;
}

function resolveStrokeColor(color: string, darkMode: boolean): string {
  if (color === 'auto') {
    if (typeof document !== 'undefined') {
      const rootStyle = getComputedStyle(document.documentElement);
      const paperInk = rootStyle.getPropertyValue('--paper-ink').trim();
      if (paperInk) return paperInk;
      const cssInk = rootStyle.getPropertyValue('--text-primary').trim();
      if (cssInk) return cssInk;
    }
    return darkMode ? '#FFFFFF' : '#2A211B';
  }
  return color;
}

/**
 * Uniform aspect-ratio-preserving projection ("contain" centered).
 * Guarantees handwriting drawn on portrait/4:3 iPad never stretches on 16:9 PC.
 */
function getStrokeProjection(
  srcAspect: number | null,
  canvasW: number,
  canvasH: number
): { drawW: number; drawH: number; offX: number; offY: number } {
  if (!srcAspect || canvasW <= 0 || canvasH <= 0) {
    return { drawW: canvasW, drawH: canvasH, offX: 0, offY: 0 };
  }
  const dstAspect = canvasW / canvasH;
  if (Math.abs(dstAspect - srcAspect) < 0.01) {
    return { drawW: canvasW, drawH: canvasH, offX: 0, offY: 0 };
  }
  if (dstAspect > srcAspect) {
    // Target screen is wider (e.g., PC viewing iPad stroke): preserve height, center horizontally
    const drawH = canvasH;
    const drawW = drawH * srcAspect;
    return { drawW, drawH, offX: (canvasW - drawW) / 2, offY: 0 };
  }
  // Target screen is taller (e.g., portrait iPad viewing PC stroke): preserve width, center vertically
  const drawW = canvasW;
  const drawH = drawW / srcAspect;
  return { drawW, drawH, offX: 0, offY: (canvasH - drawH) / 2 };
}

/**
 * High-precision stroke renderer tailored for Apple Pencil & Windows stylus.
 * Supports sub-pixel crisp fineliner, smooth rollerball pen, pressure-tapered
 * calligraphy, soft brush, and flat translucent highlighter.
 */
function drawStrokeOnCtx(
  ctx: CanvasRenderingContext2D,
  pts: StrokePoint[],
  srcAspect: number | null,
  tool: StrokeTool,
  color: string,
  baseWidth: number,
  opacity: number,
  canvasW: number,
  canvasH: number,
  darkMode: boolean
) {
  if (pts.length === 0) return;

  const { drawW, drawH, offX, offY } = getStrokeProjection(srcAspect, canvasW, canvasH);
  const px = (nx: number) => offX + nx * drawW;
  const py = (ny: number) => offY + ny * drawH;

  ctx.save();
  ctx.lineCap = tool === 'highlighter' ? 'butt' : 'round';
  ctx.lineJoin = 'round';
  ctx.imageSmoothingEnabled = true;

  const resolvedColor = resolveStrokeColor(color, darkMode);
  ctx.strokeStyle = resolvedColor;
  ctx.fillStyle = resolvedColor;

  if (tool === 'highlighter') {
    const hlAlpha = Math.max(0.22, Math.min(0.6, opacity * (darkMode ? 0.48 : 0.42)));
    ctx.globalAlpha = hlAlpha;
    ctx.globalCompositeOperation = darkMode ? 'screen' : 'multiply';
  } else if (tool === 'brush') {
    ctx.globalAlpha = Math.min(opacity, 0.85);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Keep line thickness visually proportional across iPad Retina & Windows monitors
  const scaleFactor = Math.max(0.8, Math.min(1.25, drawW / 1050));
  const scaledWidth =
    tool === 'fineliner'
      ? Math.max(0.9, baseWidth * 0.58 * scaleFactor)
      : tool === 'highlighter'
      ? baseWidth * 5.2 * scaleFactor
      : tool === 'brush'
      ? baseWidth * 2.1 * scaleFactor
      : baseWidth * scaleFactor;

  if (pts.length === 1) {
    const p = pts[0];
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), Math.max(0.7, (scaledWidth * p.p) / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (tool === 'calligraphy' || tool === 'brush') {
    const dynamicBoost = tool === 'calligraphy' ? 1.55 : 1.15;
    const minFactor = tool === 'calligraphy' ? 0.22 : 0.5;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const avgP = (p0.p + p1.p) * 0.5;
      ctx.beginPath();
      ctx.lineWidth = Math.max(0.7, scaledWidth * (minFactor + avgP * dynamicBoost));
      ctx.moveTo(px(p0.x), py(p0.y));
      if (i < pts.length - 1) {
        const p2 = pts[i + 1];
        const mx = px((p1.x + p2.x) * 0.5);
        const my = py((p1.y + p2.y) * 0.5);
        ctx.quadraticCurveTo(px(p1.x), py(p1.y), mx, my);
      } else {
        ctx.lineTo(px(p1.x), py(p1.y));
      }
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = scaledWidth;
    ctx.beginPath();
    ctx.moveTo(px(pts[0].x), py(pts[0].y));
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = px((pts[i].x + pts[i + 1].x) * 0.5);
      const my = py((pts[i].y + pts[i + 1].y) * 0.5);
      ctx.quadraticCurveTo(px(pts[i].x), py(pts[i].y), mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(px(last.x), py(last.y));
    ctx.stroke();
  }

  ctx.restore();
}

function pointNearStroke(
  pointerPxX: number,
  pointerPxY: number,
  canvasW: number,
  canvasH: number,
  stroke: Stroke,
  thresholdPx = 16
): boolean {
  const { points: pts, aspect } = decodeStrokeData(stroke.points);
  const { drawW, drawH, offX, offY } = getStrokeProjection(aspect, canvasW, canvasH);
  const t2 = thresholdPx * thresholdPx;
  for (let i = 0; i < pts.length; i++) {
    const sx = offX + pts[i].x * drawW;
    const sy = offY + pts[i].y * drawH;
    const dx = sx - pointerPxX;
    const dy = sy - pointerPxY;
    if (dx * dx + dy * dy <= t2) {
      return true;
    }
  }
  return false;
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  pageId,
  strokes,
  mode,
  color,
  width,
  pencilOnly,
  darkMode,
  onCommitStroke,
  onEraseStroke,
  strokeOpacity,
  forceTouchNone = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointsRef = useRef<StrokePoint[]>([]);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const erasedIdsRef = useRef<Set<string>>(new Set());
  const pendingStrokesRef = useRef<Stroke[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastPageIdRef = useRef<string>(pageId);

  useEffect(() => {
    if (lastPageIdRef.current !== pageId) {
      lastPageIdRef.current = pageId;
      pendingStrokesRef.current = pendingStrokesRef.current.filter((p) => p.pageId === pageId);
      erasedIdsRef.current.clear();
      activePointsRef.current = [];
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
    }
  }, [pageId]);

  const renderAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.max(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const strokeIds = new Set(strokes.map((s) => s.id));
    pendingStrokesRef.current = pendingStrokesRef.current.filter(
      (p) => p.pageId === pageId && !strokeIds.has(p.id)
    );

    for (const s of strokes) {
      if (s.pageId !== pageId || erasedIdsRef.current.has(s.id)) continue;
      const { points, aspect } = decodeStrokeData(s.points);
      drawStrokeOnCtx(ctx, points, aspect, s.tool, s.color, s.width, s.opacity, rect.width, rect.height, darkMode);
    }

    for (const s of pendingStrokesRef.current) {
      if (s.pageId !== pageId || erasedIdsRef.current.has(s.id)) continue;
      const { points, aspect } = decodeStrokeData(s.points);
      drawStrokeOnCtx(ctx, points, aspect, s.tool, s.color, s.width, s.opacity, rect.width, rect.height, darkMode);
    }

    if (isDrawingRef.current && activePointsRef.current.length > 0 && mode !== 'pointer' && mode !== 'text' && mode !== 'eraser') {
      const opacity = mode === 'highlighter' ? (strokeOpacity ?? 0.28) : (strokeOpacity ?? 1);
      drawStrokeOnCtx(ctx, activePointsRef.current, null, mode, color, width, opacity, rect.width, rect.height, darkMode);
    }
  }, [strokes, darkMode, mode, color, width, pageId, strokeOpacity]);

  const scheduleRender = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      renderAll();
    });
  }, [renderAll]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const existing = new Set(strokes.map((s) => s.id));
    erasedIdsRef.current.forEach((id) => {
      if (!existing.has(id)) erasedIdsRef.current.delete(id);
    });
  }, [strokes]);

  useEffect(() => {
    renderAll();
  }, [renderAll]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obs = new ResizeObserver(() => scheduleRender());
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [scheduleRender]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): { pt: StrokePoint; pxX: number; pxY: number; rect: DOMRect } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const pxX = e.clientX - rect.left;
    const pxY = e.clientY - rect.top;
    const x = Math.min(1, Math.max(0, pxX / rect.width));
    const y = Math.min(1, Math.max(0, pxY / rect.height));
    const rawPressure = e.pointerType === 'pen' ? e.pressure : 0.5;
    const p = Number.isFinite(rawPressure) && rawPressure > 0 ? Math.min(1, Math.max(0.12, rawPressure)) : 0.5;
    return { pt: { x, y, p }, pxX, pxY, rect };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'pointer' || mode === 'text') return;
    if (pencilOnly && e.pointerType === 'touch') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const hitData = getNormalizedPoint(e);
    if (!hitData) return;

    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;

    if (mode === 'eraser') {
      const hit = strokes.find(
        (s) =>
          !erasedIdsRef.current.has(s.id) &&
          pointNearStroke(hitData.pxX, hitData.pxY, hitData.rect.width, hitData.rect.height, s)
      );
      if (hit) {
        erasedIdsRef.current.add(hit.id);
        onEraseStroke(hit.id);
        scheduleRender();
      }
      return;
    }

    activePointsRef.current = [hitData.pt];
    scheduleRender();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    if (mode === 'pointer' || mode === 'text') return;
    if (pencilOnly && e.pointerType === 'touch') return;

    e.preventDefault();

    const native = e.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
    const events = typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [native];

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    for (const ev of events) {
      const pxX = ev.clientX - rect.left;
      const pxY = ev.clientY - rect.top;
      const x = Math.min(1, Math.max(0, pxX / rect.width));
      const y = Math.min(1, Math.max(0, pxY / rect.height));
      const p =
        ev.pointerType === 'pen' && Number.isFinite(ev.pressure) && ev.pressure > 0
          ? Math.min(1, Math.max(0.12, ev.pressure))
          : 0.5;

      if (mode === 'eraser') {
        const hit = strokes.find(
          (s) =>
            !erasedIdsRef.current.has(s.id) &&
            pointNearStroke(pxX, pxY, rect.width, rect.height, s)
        );
        if (hit) {
          erasedIdsRef.current.add(hit.id);
          onEraseStroke(hit.id);
        }
      } else {
        const prev = activePointsRef.current[activePointsRef.current.length - 1];
        if (!prev || Math.hypot(x - prev.x, y - prev.y) >= 0.00055) {
          activePointsRef.current.push({ x, y, p });
        }
      }
    }

    scheduleRender();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    isDrawingRef.current = false;
    activePointerIdRef.current = null;

    if (mode !== 'pointer' && mode !== 'text' && mode !== 'eraser' && activePointsRef.current.length > 0) {
      const canvas = canvasRef.current;
      const rect = canvas?.getBoundingClientRect();
      const aspect = rect && rect.width > 0 && rect.height > 0 ? rect.width / rect.height : undefined;

      let pts = activePointsRef.current;
      let encoded = encodeStrokePoints(pts, aspect);
      while (encoded.length > LIMITS.strokePointsMax - 120 && pts.length > 10) {
        pts = pts.filter((_, idx) => idx % 2 === 0 || idx === pts.length - 1);
        encoded = encodeStrokePoints(pts, aspect);
      }

      const id = makeSafeId('stk');
      const opacity = mode === 'highlighter' ? (strokeOpacity ?? 0.28) : (strokeOpacity ?? 1);
      const strokePayload = {
        id,
        pageId,
        tool: mode,
        color,
        width,
        opacity,
        points: encoded,
      };

      pendingStrokesRef.current.push({ ...strokePayload, ownerId: 'local' });
      onCommitStroke(strokePayload);
    }

    activePointsRef.current = [];
    scheduleRender();
  };

  const isInteractive = mode !== 'pointer' && mode !== 'text';

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isInteractive) return;
    const t = e.touches[0] as (React.Touch & { touchType?: string }) | undefined;
    const isStylus = t?.touchType === 'stylus';
    if (isStylus || !pencilOnly || isDrawingRef.current || forceTouchNone) {
      e.stopPropagation();
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isInteractive) return;
    const t = e.touches[0] as (React.Touch & { touchType?: string }) | undefined;
    const isStylus = t?.touchType === 'stylus';
    if (isStylus || !pencilOnly || isDrawingRef.current || forceTouchNone) {
      e.stopPropagation();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      className={`w-full h-full ${
        isInteractive ? 'pointer-events-auto cursor-crosshair canvas-touch-none' : 'pointer-events-none'
      } ${className}`}
      aria-label="Lienzo de alta precisión para Apple Pencil"
    />
  );
};
