import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudRain,
  Coffee,
  Copy,
  Eraser,
  ExternalLink,
  Flame,
  GripHorizontal,
  Heart,
  Minus,
  Palette,
  Paperclip,
  Pin,
  Plus,
  RotateCw,
  Shapes,
  Smile,
  Star,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { isDarkColor } from '../lib/designThemes';
import { extractDomain, normalizeUrl } from '../lib/imageUtils';
import { renderStickerById } from '../lib/stickers';
import { CanvasBlock } from '../types';

interface BlockLayerProps {
  blocks: CanvasBlock[];
  interactive: boolean;
  editable?: boolean;
  onUpdate: (id: string, patch: Partial<CanvasBlock>) => void;
  onDelete: (id: string) => void;
  onCopy: (block: CanvasBlock) => void;
  onDuplicate: (block: CanvasBlock) => void;
}

/** High-contrast, vivid standout post-it colors */
const NOTE_SWATCHES = [
  { id: '#FFE047', label: 'Amarillo solar' },
  { id: '#FF9F43', label: 'Mandarina viva' },
  { id: '#FF6B6B', label: 'Coral eléctrico' },
  { id: '#F45B9D', label: 'Fucsia brillante' },
  { id: '#A855F7', label: 'Violeta intenso' },
  { id: '#6366F1', label: 'Índigo vibrante' },
  { id: '#38BDF8', label: 'Celeste neón' },
  { id: '#2DD4BF', label: 'Turquesa vivo' },
  { id: '#A3E635', label: 'Lima intensa' },
  { id: '#1E293B', label: 'Grafito oscuro' },
  { id: '#FFFFFF', label: 'Blanco puro' },
];

export type NoteShapeId =
  | 'classic'
  | 'tape'
  | 'fold'
  | 'tab'
  | 'ticket'
  | 'polaroid'
  | 'ribbon'
  | 'capsule';

const NOTE_SHAPES: { id: NoteShapeId; label: string }[] = [
  { id: 'classic', label: 'Clásico' },
  { id: 'tape', label: 'Con cinta' },
  { id: 'fold', label: 'Origami' },
  { id: 'tab', label: 'Carpeta' },
  { id: 'ticket', label: 'Ticket' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'ribbon', label: 'Bandera' },
  { id: 'capsule', label: 'Cápsula' },
];

export type PinIconId =
  | 'red'
  | 'gold'
  | 'cyan'
  | 'emerald'
  | 'pink'
  | 'violet'
  | 'obsidian'
  | 'clip'
  | 'star'
  | 'heart'
  | 'zap'
  | 'none';

export const PIN_STYLES: { id: PinIconId; label: string; color: string; kind: 'tack' | 'icon' | 'none' }[] = [
  { id: 'red', label: 'Chinche roja', color: '#DC4A4A', kind: 'tack' },
  { id: 'gold', label: 'Chinche dorada', color: '#EAB308', kind: 'tack' },
  { id: 'cyan', label: 'Chinche cian', color: '#06B6D4', kind: 'tack' },
  { id: 'emerald', label: 'Chinche verde', color: '#10B981', kind: 'tack' },
  { id: 'pink', label: 'Chinche fucsia', color: '#EC4899', kind: 'tack' },
  { id: 'violet', label: 'Chinche violeta', color: '#8B5CF6', kind: 'tack' },
  { id: 'obsidian', label: 'Chinche negra', color: '#1E293B', kind: 'tack' },
  { id: 'clip', label: 'Clip metálico', color: '#64748B', kind: 'icon' },
  { id: 'star', label: 'Estrella', color: '#F59E0B', kind: 'icon' },
  { id: 'heart', label: 'Corazón', color: '#F43F5E', kind: 'icon' },
  { id: 'zap', label: 'Rayo', color: '#38BDF8', kind: 'icon' },
  { id: 'none', label: 'Sin chinche', color: 'transparent', kind: 'none' },
];

function getBlockShape(meta?: string): NoteShapeId {
  if (!meta) return 'classic';
  const m = meta.match(/(?:^|\|)shape:([a-z]+)/);
  if (!m) return 'classic';
  const found = NOTE_SHAPES.find((s) => s.id === m[1]);
  return found ? found.id : 'classic';
}

function getBlockPin(meta?: string, defaultPin: PinIconId = 'none'): PinIconId {
  if (!meta) return defaultPin;
  const m = meta.match(/(?:^|\|)pin:([a-z]+)/);
  if (!m) return defaultPin;
  const found = PIN_STYLES.find((p) => p.id === m[1]);
  return found ? found.id : defaultPin;
}

function isDailyPinBlock(meta?: string): boolean {
  return !!meta && meta.split('|').includes('kind:daily-pin');
}

function setMetaToken(meta: string | undefined, key: string, value: string): string {
  const prefix = `${key}:`;
  const parts = (meta || '')
    .split('|')
    .filter((p) => p && !p.startsWith(prefix));
  parts.push(`${prefix}${value}`);
  return parts.join('|');
}

function setBlockShapeMeta(meta: string | undefined, shape: NoteShapeId): string {
  return setMetaToken(meta, 'shape', shape);
}

interface DailyPinPayload {
  text: string;
  intention: string;
  mood: string;
}

function parseDailyPinContent(raw: string): DailyPinPayload {
  if (!raw) return { text: '', intention: '', mood: '' };
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Partial<DailyPinPayload>;
      return {
        text: typeof obj.text === 'string' ? obj.text : '',
        intention: typeof obj.intention === 'string' ? obj.intention : '',
        mood: typeof obj.mood === 'string' ? obj.mood : '',
      };
    } catch {
      // fallback to plain text
    }
  }
  return { text: raw, intention: '', mood: '' };
}

function serializeDailyPinContent(payload: DailyPinPayload): string {
  return JSON.stringify(payload);
}

const DAILY_MOOD_OPTIONS = [
  { id: 'calma', label: 'Tranquila', icon: <Coffee className="w-3.5 h-3.5" /> },
  { id: 'enfoque', label: 'Enfocada', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'energia', label: 'Energética', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'feliz', label: 'Animada', icon: <Smile className="w-3.5 h-3.5" /> },
  { id: 'baja', label: 'Descansando', icon: <CloudRain className="w-3.5 h-3.5" /> },
];

const PinDecorator: React.FC<{ pinId: PinIconId; onPointerDown?: (e: React.PointerEvent) => void }> = ({
  pinId,
  onPointerDown,
}) => {
  if (pinId === 'none') return null;
  const def = PIN_STYLES.find((p) => p.id === pinId) || PIN_STYLES[0];
  const interactiveCls = onPointerDown
    ? 'pointer-events-auto cursor-grab active:cursor-grabbing'
    : 'pointer-events-none';

  if (def.kind === 'tack') {
    return (
      <span
        aria-hidden="true"
        onPointerDown={onPointerDown}
        style={{ backgroundColor: def.color }}
        className={`${interactiveCls} absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full shadow-md shadow-black/35 border-2 border-white/75 flex items-center justify-center z-20 transition-transform hover:scale-110`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-white/65 -translate-x-[1px] -translate-y-[1px]" />
      </span>
    );
  }

  const IconEl =
    pinId === 'clip' ? (
      <Paperclip className="w-3.5 h-3.5" />
    ) : pinId === 'star' ? (
      <Star className="w-3.5 h-3.5 fill-current" />
    ) : pinId === 'heart' ? (
      <Heart className="w-3.5 h-3.5 fill-current" />
    ) : (
      <Zap className="w-3.5 h-3.5 fill-current" />
    );

  return (
    <span
      aria-hidden="true"
      onPointerDown={onPointerDown}
      style={{ color: pinId === 'clip' ? '#FFFFFF' : '#FFFFFF', backgroundColor: def.color }}
      className={`${interactiveCls} absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full shadow-md shadow-black/35 border-2 border-white/80 flex items-center justify-center z-20 transition-transform hover:scale-110`}
    >
      {IconEl}
    </span>
  );
};

const ShapePreview: React.FC<{ shape: NoteShapeId; color: string }> = ({ shape, color }) => {
  const fill = color && color !== 'transparent' ? color : '#FFE047';
  return (
    <svg viewBox="0 0 36 30" className="w-7 h-6 shrink-0" aria-hidden="true">
      {shape === 'classic' && (
        <rect x="3" y="3" width="30" height="24" rx="4" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
      )}
      {shape === 'tape' && (
        <>
          <rect x="3" y="6" width="30" height="21" rx="3" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
          <rect x="11" y="2" width="14" height="6" rx="1.2" fill="rgba(255,255,255,0.72)" stroke="rgba(0,0,0,0.18)" strokeWidth="0.9" />
        </>
      )}
      {shape === 'fold' && (
        <>
          <path d="M3 6a3 3 0 013-3h24a3 3 0 013 3v13l-8 8H6a3 3 0 01-3-3V6z" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
          <path d="M25 27v-6a2 2 0 012-2h6l-8 8z" fill="rgba(0,0,0,0.2)" />
        </>
      )}
      {shape === 'tab' && (
        <>
          <path d="M3 7a3 3 0 013-3h10l3 3h11a3 3 0 013 3v14a3 3 0 01-3 3H6a3 3 0 01-3-3V7z" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
        </>
      )}
      {shape === 'ticket' && (
        <>
          <path d="M4 3h28v9a3 3 0 000 6v9H4v-9a3 3 0 000-6V3z" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
          <line x1="7" y1="15" x2="29" y2="15" stroke="rgba(0,0,0,0.28)" strokeDasharray="2 2" strokeWidth="1" />
        </>
      )}
      {shape === 'polaroid' && (
        <>
          <rect x="3" y="2" width="30" height="26" rx="2.5" fill="#FFFFFF" stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" />
          <rect x="6" y="5" width="24" height="16" rx="1" fill={fill} />
        </>
      )}
      {shape === 'ribbon' && (
        <path d="M4 3h28v24l-14-6-14 6V3z" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
      )}
      {shape === 'capsule' && (
        <rect x="2" y="4" width="32" height="22" rx="11" fill={fill} stroke="rgba(0,0,0,0.22)" strokeWidth="1.2" />
      )}
    </svg>
  );
};

export const BlockLayer: React.FC<BlockLayerProps> = ({
  blocks,
  interactive,
  editable,
  onUpdate,
  onDelete,
  onCopy,
  onDuplicate,
}) => {
  const canEditText = editable ?? interactive;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [colorPopoverId, setColorPopoverId] = useState<string | null>(null);
  const [shapePopoverId, setShapePopoverId] = useState<string | null>(null);
  const [pinPopoverId, setPinPopoverId] = useState<string | null>(null);
  const [confirmClearId, setConfirmClearId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Partial<CanvasBlock>>>({});
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [newItemMap, setNewItemMap] = useState<Record<string, string>>({});
  const [editingLine, setEditingLine] = useState<{ blockId: string; lineIdx: number; text: string } | null>(null);
  const textTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = textTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const dragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const clearSelect = () => {
      setSelectedId(null);
      setColorPopoverId(null);
      setShapePopoverId(null);
      setPinPopoverId(null);
      setConfirmClearId(null);
    };
    window.addEventListener('luma-deselect-blocks', clearSelect);
    return () => window.removeEventListener('luma-deselect-blocks', clearSelect);
  }, []);

  const getMerged = (b: CanvasBlock): CanvasBlock => {
    return drafts[b.id] ? { ...b, ...drafts[b.id] } : b;
  };

  const handleDragStart = (
    e: React.PointerEvent,
    block: CanvasBlock,
    mode: 'move' | 'resize'
  ) => {
    if (!interactive && mode === 'move') return;
    if (!interactive && !canEditText) return;
    e.stopPropagation();
    setSelectedId(block.id);
    const merged = getMerged(block);
    dragRef.current = {
      id: block.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: merged.x,
      origY: merged.y,
      origW: merged.w,
      origH: merged.h,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const container = containerRef.current;
    if (!d || !container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - d.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - d.startY) / rect.height) * 100;

    if (d.mode === 'move') {
      setDrafts((prev) => ({
        ...prev,
        [d.id]: {
          ...(prev[d.id] || {}),
          x: Math.min(92, Math.max(0, d.origX + dxPct)),
          y: Math.min(92, Math.max(0, d.origY + dyPct)),
        },
      }));
    } else {
      setDrafts((prev) => ({
        ...prev,
        [d.id]: {
          ...(prev[d.id] || {}),
          w: Math.min(96, Math.max(12, d.origW + dxPct)),
          h: Math.min(92, Math.max(10, d.origH + dyPct)),
        },
      }));
    }
  };

  const handleDragEnd = () => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    const patch = drafts[d.id];
    if (patch) {
      onUpdate(d.id, patch);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[d.id];
        return next;
      });
    }
  };

  const scheduleTextSave = (block: CanvasBlock, field: 'title' | 'content' | 'meta', val: string) => {
    setDrafts((prev) => ({
      ...prev,
      [block.id]: {
        ...(prev[block.id] || {}),
        [field]: val,
      },
    }));
    const timerKey = `${block.id}:${field}`;
    if (textTimersRef.current[timerKey]) {
      window.clearTimeout(textTimersRef.current[timerKey]);
    }
    textTimersRef.current[timerKey] = window.setTimeout(() => {
      delete textTimersRef.current[timerKey];
      onUpdate(block.id, { [field]: val });
    }, 500);
  };

  const commitTextField = (block: CanvasBlock, field: 'title' | 'content' | 'meta', val: string) => {
    const timerKey = `${block.id}:${field}`;
    if (textTimersRef.current[timerKey]) {
      window.clearTimeout(textTimersRef.current[timerKey]);
      delete textTimersRef.current[timerKey];
    }
    setDrafts((prev) => {
      if (!prev[block.id]) return prev;
      const nextBlock = { ...prev[block.id] };
      delete nextBlock[field];
      const next = { ...prev };
      if (Object.keys(nextBlock).length === 0) delete next[block.id];
      else next[block.id] = nextBlock;
      return next;
    });
    if (block[field] !== val) {
      onUpdate(block.id, { [field]: val });
    }
  };

  const resizeStep = (block: CanvasBlock, deltaW: number, deltaH: number) => {
    const merged = getMerged(block);
    const nextW = Math.min(96, Math.max(12, Math.round(merged.w + deltaW)));
    const nextH = Math.min(92, Math.max(10, Math.round(merged.h + deltaH)));
    onUpdate(block.id, { w: nextW, h: nextH });
  };

  const getChecklistLines = (content: string) =>
    content
      .split('\n')
      .map((rawLine, originalIdx) => ({ rawLine, originalIdx }))
      .filter(({ rawLine }) => rawLine.trim().length > 0);

  const toggleChecklistLine = (block: CanvasBlock, originalIdx: number) => {
    const lines = block.content.split('\n');
    const line = lines[originalIdx] || '';
    if (/^\[x\]\s*/i.test(line)) {
      lines[originalIdx] = `[ ] ${line.replace(/^\[x\]\s*/i, '')}`;
    } else if (/^\[ \]\s*/.test(line)) {
      lines[originalIdx] = `[x] ${line.replace(/^\[ \]\s*/, '')}`;
    } else {
      lines[originalIdx] = `[x] ${line}`;
    }
    onUpdate(block.id, { content: lines.join('\n') });
  };

  const deleteChecklistLine = (block: CanvasBlock, originalIdx: number) => {
    const lines = block.content.split('\n');
    lines.splice(originalIdx, 1);
    onUpdate(block.id, { content: lines.filter((l) => l.trim().length > 0).join('\n') });
  };

  const saveEditedChecklistLine = (block: CanvasBlock, originalIdx: number, nextText: string) => {
    const lines = block.content.split('\n');
    const current = lines[originalIdx] || '';
    const isDone = /^\[x\]\s*/i.test(current);
    const trimmed = nextText.trim();
    if (!trimmed) {
      lines.splice(originalIdx, 1);
    } else {
      lines[originalIdx] = `${isDone ? '[x]' : '[ ]'} ${trimmed}`;
    }
    onUpdate(block.id, { content: lines.filter((l) => l.trim().length > 0).join('\n') });
    setEditingLine(null);
  };

  const addChecklistLine = (block: CanvasBlock) => {
    const txt = (newItemMap[block.id] || '').trim();
    if (!txt) return;
    const next = block.content.trim() ? `${block.content.trim()}\n[ ] ${txt}` : `[ ] ${txt}`;
    onUpdate(block.id, { content: next });
    setNewItemMap((prev) => ({ ...prev, [block.id]: '' }));
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
      className={`absolute inset-0 overflow-hidden z-[20] ${interactive ? 'pointer-events-auto' : 'pointer-events-none'}`}
      onClick={() => {
        setSelectedId(null);
        setColorPopoverId(null);
        setShapePopoverId(null);
        setPinPopoverId(null);
        setConfirmClearId(null);
      }}
    >
      {blocks.map((raw) => {
        const b = getMerged(raw);
        const allowSelect = interactive || (canEditText && (b.type === 'note' || b.type === 'checklist'));
        const isSelected = selectedId === b.id && allowSelect;
        const isSticker = b.type === 'sticker';
        const isNoteOrList = b.type === 'note' || b.type === 'checklist';
        const isDailyPin = b.type === 'note' && isDailyPinBlock(b.meta);
        const shape = isNoteOrList ? getBlockShape(b.meta) : 'classic';
        const pinId = isNoteOrList ? getBlockPin(b.meta, isDailyPin ? 'red' : 'none') : 'none';

        const cardBg = b.color && b.color !== 'transparent' ? b.color : undefined;
        const bgIsDark = cardBg ? isDarkColor(cardBg) : false;
        const textClass = !cardBg
          ? 'bg-[var(--surface-panel)] text-[var(--text-primary)]'
          : bgIsDark
          ? 'text-[#F8FAFC]'
          : 'text-[#0F172A]';

        // Shape-driven styling (kept crisp so resize handles & action toolbar stay accessible outside clipPath)
        const radiusClass =
          shape === 'capsule'
            ? 'rounded-[28px]'
            : shape === 'polaroid'
            ? 'rounded-sm'
            : shape === 'tab'
            ? 'rounded-b-xl rounded-tr-xl rounded-tl-none'
            : shape === 'ribbon'
            ? 'rounded-t-xl rounded-b-none'
            : shape === 'fold'
            ? 'rounded-tl-xl rounded-tr-xl rounded-bl-xl rounded-br-none'
            : shape === 'tape'
            ? 'rounded-md'
            : 'rounded-xl';

        const bodyClipStyle: React.CSSProperties | undefined =
          shape === 'ribbon'
            ? { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)' }
            : shape === 'fold'
            ? { clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%)' }
            : undefined;

        return (
          <div
            key={b.id}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.w}%`,
              height: b.type === 'link' ? 'auto' : `${b.h}%`,
              zIndex: isSelected ? 40 : Math.min(35, Math.max(5, b.zIndex)),
              transform: b.rotation ? `rotate(${b.rotation}deg)` : undefined,
            }}
            onClick={(e) => {
              if (!allowSelect) return;
              e.stopPropagation();
              setSelectedId(b.id);
            }}
            className={`absolute transition-shadow group ${
              canEditText && isNoteOrList ? 'pointer-events-auto' : ''
            } ${
              isSticker && isSelected ? 'ring-2 ring-dashed ring-[var(--accent)] rounded-lg' : ''
            }`}
          >
            {/* Visual Post-It Surface Layer */}
            {!isSticker && (
              <div
                style={{
                  backgroundColor: shape === 'polaroid' ? '#FFFFFF' : cardBg,
                  ...bodyClipStyle,
                }}
                className={`absolute inset-0 overflow-hidden shadow-lg shadow-black/20 ${radiusClass} ${
                  isSelected
                    ? 'ring-2 ring-[var(--accent)] shadow-xl'
                    : shape === 'polaroid'
                    ? 'border border-black/15'
                    : bgIsDark
                    ? 'border border-white/20'
                    : 'border border-black/15'
                } ${textClass}`}
              >
                {/* Polaroid inner colored frame */}
                {shape === 'polaroid' && (
                  <div
                    className="absolute inset-2.5 bottom-9 rounded-xs"
                    style={{ backgroundColor: cardBg || '#FFE047' }}
                  />
                )}

                {/* Ticket perforated notches & dashed divider */}
                {shape === 'ticket' && (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 top-10 w-5 h-5 rounded-full bg-[var(--paper-bg)] border border-black/15 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 top-10 w-5 h-5 rounded-full bg-[var(--paper-bg)] border border-black/15 pointer-events-none"
                    />
                  </>
                )}

                {/* Origami corner fold flap */}
                {shape === 'fold' && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 w-[22px] h-[22px] pointer-events-none"
                    style={{
                      background: bgIsDark
                        ? 'linear-gradient(135deg, rgba(255,255,255,0.28) 50%, rgba(0,0,0,0.45) 50%)'
                        : 'linear-gradient(135deg, rgba(0,0,0,0.22) 50%, rgba(255,255,255,0.38) 50%)',
                    }}
                  />
                )}
              </div>
            )}

            {/* Shape decorative elements floating outside overflow-hidden body */}
            {isNoteOrList && shape === 'tape' && pinId === 'none' && (
              <span
                aria-hidden="true"
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                className="pointer-events-auto cursor-grab active:cursor-grabbing absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-5 rounded-[2px] bg-white/55 backdrop-blur-xs border border-black/10 shadow-xs -rotate-1 z-20"
              />
            )}

            {isNoteOrList && shape === 'tab' && (
              <span
                aria-hidden="true"
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                style={{ backgroundColor: cardBg || '#FFE047' }}
                className={`pointer-events-auto cursor-grab active:cursor-grabbing absolute -top-3.5 left-0 h-4 px-3 rounded-t-lg border-t border-l border-r ${
                  bgIsDark ? 'border-white/20' : 'border-black/15'
                } z-10`}
              />
            )}

            {/* Customizable Chinche / Pin Icon (always draggable to reposition the card) */}
            {isNoteOrList && pinId !== 'none' && (
              <PinDecorator
                pinId={pinId}
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
              />
            )}

            {/* Compact Floating Action Bar (visible in both Mover & Teclado modes) */}
            {isSelected && (
              <div
                className={`absolute left-0 z-50 flex flex-wrap items-center gap-0.5 rounded-xl border border-[var(--border-hairline)] glass-surface text-[var(--text-primary)] px-1.5 py-1 shadow-xl print:hidden ${
                  b.y < 14 ? 'top-full mt-2' : '-top-11'
                }`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {interactive && (
                  <button
                    type="button"
                    onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                    title="Arrastrar"
                    className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-grab active:cursor-grabbing"
                  >
                    <GripHorizontal className="w-3.5 h-3.5" />
                  </button>
                )}

                {b.type !== 'link' && (
                  <div className="flex items-center border-r border-[var(--border-hairline)] pr-0.5 mr-0.5">
                    <button
                      type="button"
                      onClick={() => resizeStep(raw, -5, -4)}
                      title="Reducir tamaño"
                      aria-label="Reducir tamaño"
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => resizeStep(raw, 6, 5)}
                      title="Agrandar tamaño"
                      aria-label="Agrandar tamaño"
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Color Picker */}
                {isNoteOrList && (
                  <div className="relative">
                        <button
                      type="button"
                      onClick={() => {
                        setShapePopoverId(null);
                        setPinPopoverId(null);
                        setColorPopoverId(colorPopoverId === raw.id ? null : raw.id);
                      }}
                      title="Color de nota"
                      aria-label="Color de nota"
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] cursor-pointer inline-flex items-center gap-0.5"
                    >
                      <Palette className="w-3.5 h-3.5" />
                    </button>
                    {colorPopoverId === raw.id && (
                      <div className="absolute left-0 top-full mt-1.5 z-[60] w-52 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-2.5 shadow-2xl">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                          Color de nota
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {NOTE_SWATCHES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              onClick={() => {
                                onUpdate(raw.id, { color: sw.id });
                                setColorPopoverId(null);
                              }}
                              title={sw.label}
                              className={`w-6 h-6 rounded-full border border-black/25 cursor-pointer transition-transform hover:scale-110 ${
                                b.color === sw.id ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--surface-panel)]' : ''
                              }`}
                              style={{ backgroundColor: sw.id }}
                            />
                          ))}
                          <label
                            title="Color personalizado"
                            className="w-6 h-6 rounded-full border border-dashed border-[var(--border-hairline)] flex items-center justify-center text-[10px] cursor-pointer overflow-hidden"
                          >
                            <input
                              type="color"
                              value={b.color && b.color.startsWith('#') ? b.color : '#FFE047'}
                              onChange={(e) => onUpdate(raw.id, { color: e.target.value })}
                              className="w-8 h-8 cursor-pointer border-0 bg-transparent"
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Chinche / Pin Icon Picker */}
                {isNoteOrList && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setColorPopoverId(null);
                        setShapePopoverId(null);
                        setPinPopoverId(pinPopoverId === raw.id ? null : raw.id);
                      }}
                      title="Elegir icono de chinche"
                      aria-label="Icono de chinche"
                      className={`p-1 rounded hover:bg-[var(--surface-subtle)] cursor-pointer inline-flex items-center gap-0.5 ${
                        pinId !== 'none'
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    {pinPopoverId === raw.id && (
                      <div className="absolute left-0 top-full mt-1.5 z-[60] w-56 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-2.5 shadow-2xl">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                          Icono de chinche
                        </p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {PIN_STYLES.map((ps) => {
                            const active = pinId === ps.id;
                            return (
                              <button
                                key={ps.id}
                                type="button"
                                onClick={() => {
                                  onUpdate(raw.id, { meta: setMetaToken(raw.meta, 'pin', ps.id) });
                                  setPinPopoverId(null);
                                }}
                                title={ps.label}
                                className={`h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                    : 'border-[var(--border-hairline)] hover:border-[var(--accent)]'
                                }`}
                              >
                                {ps.kind === 'tack' ? (
                                  <span
                                    className="w-4 h-4 rounded-full border border-white/80 shadow-xs flex items-center justify-center"
                                    style={{ backgroundColor: ps.color }}
                                  >
                                    <span className="w-1 h-1 rounded-full bg-white/70 -translate-x-[0.5px] -translate-y-[0.5px]" />
                                  </span>
                                ) : ps.kind === 'icon' ? (
                                  <span
                                    className="w-5 h-5 rounded-full text-white flex items-center justify-center"
                                    style={{ backgroundColor: ps.color }}
                                  >
                                    {ps.id === 'clip' ? (
                                      <Paperclip className="w-3 h-3" />
                                    ) : ps.id === 'star' ? (
                                      <Star className="w-3 h-3 fill-current" />
                                    ) : ps.id === 'heart' ? (
                                      <Heart className="w-3 h-3 fill-current" />
                                    ) : (
                                      <Zap className="w-3 h-3 fill-current" />
                                    )}
                                  </span>
                                ) : (
                                  <X className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Post-It Shape Picker */}
                {isNoteOrList && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setColorPopoverId(null);
                        setPinPopoverId(null);
                        setShapePopoverId(shapePopoverId === raw.id ? null : raw.id);
                      }}
                      title="Forma de post-it"
                      aria-label="Forma de post-it"
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] cursor-pointer inline-flex items-center gap-0.5"
                    >
                      <Shapes className="w-3.5 h-3.5" />
                    </button>
                    {shapePopoverId === raw.id && (
                      <div className="absolute left-0 top-full mt-1.5 z-[60] w-56 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-2.5 shadow-2xl">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                          Forma de post-it
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {NOTE_SHAPES.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => {
                                onUpdate(raw.id, { meta: setBlockShapeMeta(raw.meta, sp.id) });
                                setShapePopoverId(null);
                              }}
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                                shape === sp.id
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                              }`}
                            >
                              <ShapePreview shape={sp.id} color={cardBg || '#FFE047'} />
                              <span className="truncate">{sp.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isNoteOrList && (
                  confirmClearId === raw.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate(raw.id, { content: '' });
                        setConfirmClearId(null);
                      }}
                      className="px-1.5 py-0.5 rounded bg-[#EF4444] text-white text-[10px] font-semibold cursor-pointer"
                    >
                      ¿Vaciar?
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearId(raw.id)}
                      title="Vaciar contenido de esta nota"
                      aria-label="Vaciar contenido"
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[#EF4444] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onCopy(raw)}
                  title="Copiar para pegar en otra página"
                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicate(raw)}
                  title="Duplicar aquí"
                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer text-[11px] font-semibold px-1.5"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(raw.id, { rotation: ((raw.rotation || 0) + 12) % 360 })}
                  title="Girar"
                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(raw.id)}
                  title="Eliminar nota"
                  aria-label="Eliminar nota"
                  className="p-1 rounded text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Sticker */}
            {b.type === 'sticker' && (
              <div
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                className={`relative w-full h-full flex items-center justify-center ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                {renderStickerById(b.content)}
              </div>
            )}

            {/* Daily-Pin Lined Notepad Card (Apunte con chinche + intención + ánimo) */}
            {b.type === 'note' && isDailyPin && (() => {
              const payload = parseDailyPinContent(b.content);
              const ruleColor = bgIsDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.16)';
              const dividerColor = bgIsDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.14)';
              const mutedCls = bgIsDark ? 'text-white/65' : 'text-slate-500';
              const updatePayload = (patch: Partial<DailyPinPayload>, immediate = false) => {
                const nextJson = serializeDailyPinContent({ ...payload, ...patch });
                if (immediate) commitTextField(raw, 'content', nextJson);
                else scheduleTextSave(raw, 'content', nextJson);
              };
              return (
                <div
                  className={`relative z-10 w-full h-full flex flex-col overflow-hidden p-4 pt-5 ${
                    bgIsDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
                  }`}
                >
                  <div
                    onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                    className={`flex items-center justify-between gap-2 pb-1.5 ${
                      interactive ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    <input
                      type="text"
                      value={b.title}
                      disabled={!canEditText}
                      placeholder="APUNTES RÁPIDOS EN PIZARRA"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(raw.id);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => scheduleTextSave(raw, 'title', e.target.value)}
                      onBlur={(e) => commitTextField(raw, 'title', e.target.value)}
                      className={`w-full bg-transparent text-[11px] font-semibold uppercase tracking-wider outline-none ${mutedCls}`}
                    />
                  </div>
                  <textarea
                    value={payload.text}
                    disabled={!canEditText}
                    placeholder="Elige «Teclado» para escribir aquí... (guardado automático)"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(raw.id);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => updatePayload({ text: e.target.value })}
                    onBlur={(e) => updatePayload({ text: e.target.value }, true)}
                    className="mt-1 w-full flex-1 bg-transparent resize-none outline-none text-[13px] leading-[24px] placeholder:opacity-55 cursor-text"
                    style={{
                      backgroundImage: `linear-gradient(to bottom, transparent 23px, ${ruleColor} 23px, ${ruleColor} 24px)`,
                      backgroundSize: '100% 24px',
                      backgroundAttachment: 'local',
                      paddingTop: '2px',
                    }}
                  />
                  <div
                    className="mt-2 pt-2 space-y-1.5 shrink-0"
                    style={{ borderTop: `1px solid ${dividerColor}` }}
                  >
                    <input
                      type="text"
                      value={payload.intention}
                      disabled={!canEditText}
                      placeholder="Intención de hoy..."
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(raw.id);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => updatePayload({ intention: e.target.value })}
                      onBlur={(e) => updatePayload({ intention: e.target.value }, true)}
                      className="w-full bg-transparent text-xs font-medium outline-none placeholder:opacity-55"
                    />
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] uppercase tracking-wider font-semibold ${mutedCls}`}>
                        Ánimo
                      </span>
                      <div className="flex items-center gap-0.5">
                        {DAILY_MOOD_OPTIONS.map((m) => {
                          const active = payload.mood === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updatePayload({ mood: active ? '' : m.id }, true);
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              title={m.label}
                              className={`p-1 rounded-md cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                  : `${mutedCls} hover:bg-black/10`
                              }`}
                            >
                              {m.icon}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Sticky Note Content */}
            {b.type === 'note' && !isDailyPin && (
              <div
                className={`relative z-10 w-full h-full flex flex-col overflow-hidden ${
                  shape === 'polaroid'
                    ? 'px-4 pt-4 pb-10 text-[#0F172A]'
                    : shape === 'ribbon'
                    ? 'p-3 pb-7'
                    : shape === 'capsule'
                    ? 'px-5 py-4'
                    : shape === 'tape'
                    ? 'px-3 pt-4 pb-3'
                    : 'p-3'
                } ${shape === 'polaroid' ? (bgIsDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]') : bgIsDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'}`}
              >
                <div
                  onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                  className={`flex items-center gap-1.5 pb-1.5 ${
                    shape === 'ticket' ? 'border-b border-dashed' : 'border-b'
                  } ${
                    bgIsDark ? 'border-white/25' : 'border-black/15'
                  } ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
                >
                  <input
                    type="text"
                    value={b.title}
                    disabled={!canEditText}
                    placeholder="Título de la nota"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(raw.id);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => scheduleTextSave(raw, 'title', e.target.value)}
                    onBlur={(e) => commitTextField(raw, 'title', e.target.value)}
                    className="w-full bg-transparent text-xs font-bold outline-none placeholder:opacity-55"
                  />
                </div>
                <textarea
                  value={b.content}
                  disabled={!canEditText}
                  placeholder="Escribe aquí con el teclado..."
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(raw.id);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => scheduleTextSave(raw, 'content', e.target.value)}
                  onBlur={(e) => commitTextField(raw, 'content', e.target.value)}
                  className="mt-2 w-full flex-1 bg-transparent resize-none text-xs font-medium leading-relaxed outline-none placeholder:opacity-50 cursor-text"
                />
              </div>
            )}

            {/* Editable & Deletable Sticky Checklist */}
            {b.type === 'checklist' && (
              <div
                className={`relative z-10 w-full h-full flex flex-col overflow-hidden ${
                  shape === 'polaroid'
                    ? 'px-4 pt-4 pb-10'
                    : shape === 'ribbon'
                    ? 'p-3 pb-7'
                    : shape === 'capsule'
                    ? 'px-5 py-4'
                    : shape === 'tape'
                    ? 'px-3 pt-4 pb-3'
                    : 'p-3'
                } ${bgIsDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'}`}
              >
                <div
                  onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                  className={`flex items-center gap-1.5 pb-1.5 ${
                    shape === 'ticket' ? 'border-b border-dashed' : 'border-b'
                  } ${
                    bgIsDark ? 'border-white/25' : 'border-black/15'
                  } ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
                >
                  <input
                    type="text"
                    value={b.title}
                    disabled={!canEditText}
                    placeholder="Lista de pendientes"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(raw.id);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => scheduleTextSave(raw, 'title', e.target.value)}
                    onBlur={(e) => commitTextField(raw, 'title', e.target.value)}
                    className="w-full bg-transparent text-xs font-bold outline-none"
                  />
                </div>
                <div className="mt-2 flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {getChecklistLines(b.content).length === 0 ? (
                    <p className="text-[11px] opacity-60 py-1">Sin tareas. Añade una abajo.</p>
                  ) : (
                    getChecklistLines(b.content).map(({ rawLine, originalIdx }) => {
                      const done = /^\[x\]\s*/i.test(rawLine);
                      const text = rawLine.replace(/^\[(x| )\]\s*/i, '');
                      const isEditing =
                        editingLine?.blockId === b.id && editingLine.lineIdx === originalIdx;

                      return (
                        <div
                          key={`${b.id}-${originalIdx}`}
                          className="w-full flex items-start gap-1.5 text-xs font-medium leading-snug group/item"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleChecklistLine(raw, originalIdx);
                            }}
                            aria-label={done ? 'Desmarcar tarea' : 'Marcar tarea'}
                            className={`mt-0.5 w-3.5 h-3.5 rounded shrink-0 border flex items-center justify-center cursor-pointer ${
                              done
                                ? 'bg-[#0F172A] border-[#0F172A] text-white'
                                : bgIsDark
                                ? 'border-white/60 bg-transparent'
                                : 'border-black/45 bg-transparent'
                            }`}
                          >
                            {done && <Check className="w-2.5 h-2.5" />}
                          </button>

                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingLine.text}
                              onClick={(e) => e.stopPropagation()}
                              onPointerDown={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                setEditingLine({ blockId: b.id, lineIdx: originalIdx, text: e.target.value })
                              }
                              onBlur={() => saveEditedChecklistLine(raw, originalIdx, editingLine.text)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  saveEditedChecklistLine(raw, originalIdx, editingLine.text);
                                } else if (e.key === 'Escape') {
                                  setEditingLine(null);
                                }
                              }}
                              className="flex-1 min-w-0 bg-black/10 rounded px-1 py-0.5 text-xs outline-none"
                            />
                          ) : (
                            <span
                              onClick={(e) => {
                                if (!canEditText) return;
                                e.stopPropagation();
                                setSelectedId(raw.id);
                                setEditingLine({ blockId: b.id, lineIdx: originalIdx, text });
                              }}
                              title={canEditText ? 'Toca para editar este texto' : undefined}
                              className={`flex-1 min-w-0 break-words cursor-text ${
                                done ? 'line-through opacity-55' : ''
                              }`}
                            >
                              {text}
                            </span>
                          )}

                          {canEditText && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteChecklistLine(raw, originalIdx);
                              }}
                              title="Eliminar punto"
                              aria-label="Eliminar punto"
                              className="mt-0.5 p-0.5 rounded opacity-65 sm:opacity-0 sm:group-hover/item:opacity-100 hover:bg-black/15 cursor-pointer shrink-0 print:hidden"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
                {canEditText && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addChecklistLine(raw);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`mt-2 flex items-center gap-1 pt-1.5 border-t ${
                      bgIsDark ? 'border-white/25' : 'border-black/15'
                    } print:hidden`}
                  >
                    <input
                      type="text"
                      value={newItemMap[b.id] || ''}
                      onChange={(e) => setNewItemMap((prev) => ({ ...prev, [b.id]: e.target.value }))}
                      placeholder="Añadir punto..."
                      className="flex-1 min-w-0 bg-transparent text-xs outline-none placeholder:opacity-55"
                    />
                    <button
                      type="submit"
                      aria-label="Añadir"
                      className="p-1 rounded hover:bg-black/10 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Image */}
            {b.type === 'image' && (
              <div
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                className={`relative z-10 w-full h-full flex flex-col overflow-hidden rounded-xl ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                <div className="flex-1 bg-[var(--surface-subtle)] overflow-hidden flex items-center justify-center">
                  <img
                    src={b.content}
                    alt={b.title || 'Imagen pegada'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover pointer-events-none select-none"
                  />
                </div>
                {b.title && (
                  <div className="px-2.5 py-1 text-[11px] text-[var(--text-secondary)] truncate">
                    {b.title}
                  </div>
                )}
              </div>
            )}

            {/* Link */}
            {b.type === 'link' && (
              <div
                onPointerDown={(e) => handleDragStart(e, raw, 'move')}
                className={`relative z-10 p-3 flex items-center justify-between gap-2.5 ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {b.title || extractDomain(b.content)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {extractDomain(b.content)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0 print:hidden" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(normalizeUrl(b.content));
                      setCopiedLinkId(b.id);
                      setTimeout(() => setCopiedLinkId(null), 1500);
                    }}
                    title="Copiar enlace"
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] cursor-pointer"
                  >
                    {copiedLinkId === b.id ? <Check className="w-3.5 h-3.5 text-[var(--sage)]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <a
                    href={normalizeUrl(b.content)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir enlace"
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--accent)]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Large touch-friendly resize handle (iPad & PC) */}
            {isSelected && b.type !== 'link' && (
              <div
                onPointerDown={(e) => handleDragStart(e, raw, 'resize')}
                title="Arrastra para cambiar tamaño"
                className="absolute right-0 bottom-0 z-30 w-7 h-7 cursor-nwse-resize flex items-end justify-end p-1.5 print:hidden"
              >
                <span className="w-3 h-3 rounded-br-sm border-r-2 border-b-2 border-[var(--accent)]" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
