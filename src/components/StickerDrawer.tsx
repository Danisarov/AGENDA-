import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { STICKERS, StickerDef } from '../lib/stickers';

interface StickerDrawerProps {
  onSelect: (stickerId: string) => void;
  onClose: () => void;
}

const GROUPS: { id: StickerDef['group'] | 'todos'; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'fechas', label: 'Fechas' },
  { id: 'laboral', label: 'Laboral' },
  { id: 'contexto', label: 'Contextos' },
  { id: 'sellos', label: 'Sellos' },
  { id: 'cintas', label: 'Cintas' },
  { id: 'botanico', label: 'Botánicos' },
  { id: 'vida', label: 'Vida' },
];

/**
 * Rendered through a document portal at z-[95] so stickers are ALWAYS
 * clearly visible above the drawing canvas and never clipped by overflow.
 */
export const StickerDrawer: React.FC<StickerDrawerProps> = ({ onSelect, onClose }) => {
  const [group, setGroup] = useState<StickerDef['group'] | 'todos'>('todos');
  const filtered = group === 'todos' ? STICKERS : STICKERS.filter((s) => s.group === group);

  const panel = (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
          <div>
            <h4 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Stickers y sellos
            </h4>
            <p className="text-xs text-[var(--text-muted)]">Toca cualquiera para pegarlo en tu hoja</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            aria-label="Cerrar stickers"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-1">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                group === g.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
          {filtered.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s.id)}
              title={s.label}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] p-2.5 flex flex-col items-center justify-between gap-1.5 transition-colors cursor-pointer"
            >
              <div className="w-full h-14 flex items-center justify-center">{s.render()}</div>
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate w-full text-center">
                {s.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(panel, document.body);
};
