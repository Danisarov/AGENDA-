import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import {
  BORDER_STYLES,
  BorderStyleId,
  FONT_OPTIONS,
  SUGGESTED_PAPER_COLORS,
} from '../lib/designThemes';
import { Folder, FolderStyle, PaperTemplate, parseFolderStyle } from '../types';
import { NOTEBOOK_ICONS, NotebookIcon } from './NotebookIcon';
import { PAPER_TEMPLATES } from './PaperTemplateBg';

const ACCENT_SWATCHES = [
  '#8C622B',
  '#7D303A',
  '#526B4F',
  '#395573',
  '#8D585E',
  '#9A5232',
  '#6B4C9A',
  '#2E7D6F',
  '#B85C7A',
  '#4B5563',
  '#C48A3A',
  '#2F4858',
];

const COVER_BG_SWATCHES = [
  { id: '', label: 'Tema' },
  { id: '#FAF6F0', label: 'Marfil' },
  { id: '#F4EAE6', label: 'Rosa' },
  { id: '#EAEFEA', label: 'Salvia' },
  { id: '#E7EEF4', label: 'Cielo' },
  { id: '#F2ECF7', label: 'Lavanda' },
  { id: '#F6EEDD', label: 'Crema' },
  { id: '#25211F', label: 'Espresso' },
  { id: '#1F2A2E', label: 'Noche' },
];

interface NotebookSettingsModalProps {
  mode: 'create' | 'edit';
  folder?: Folder;
  onSave: (payload: { name: string; color: string; styleJson: string }) => Promise<void> | void;
  onDelete?: (folderId: string) => Promise<void> | void;
  onClose: () => void;
}

export const NotebookSettingsModal: React.FC<NotebookSettingsModalProps> = ({
  mode,
  folder,
  onSave,
  onDelete,
  onClose,
}) => {
  const initialStyle = parseFolderStyle(folder?.styleJson);
  const [name, setName] = useState(folder?.name || '');
  const [description, setDescription] = useState(initialStyle.description || '');
  const [color, setColor] = useState(folder?.color || ACCENT_SWATCHES[0]);
  const [coverBg, setCoverBg] = useState<string>(initialStyle.coverBg || '');
  const [paperBg, setPaperBg] = useState<string>(initialStyle.paperBg || '');
  const [template, setTemplate] = useState<PaperTemplate>(initialStyle.template || 'ruled');
  const [fontId, setFontId] = useState<string>(initialStyle.fontId || '');
  const [borderStyle, setBorderStyle] = useState<string>(initialStyle.borderStyle || '');
  const [icon, setIcon] = useState<string>(initialStyle.icon || 'book');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    const styleObj: FolderStyle = {
      coverBg: coverBg || null,
      paperBg: paperBg || null,
      template,
      fontId: fontId || null,
      borderStyle: borderStyle || null,
      icon,
      description: description.trim().slice(0, 120),
    };
    try {
      await onSave({
        name: cleanName,
        color,
        styleJson: JSON.stringify(styleObj),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--surface-panel)]">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{ backgroundColor: color }}
            >
              <NotebookIcon iconId={icon} className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)] leading-tight">
                {mode === 'create' ? 'Crear cuaderno' : 'Personalizar cuaderno'}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Se sincroniza en todos tus dispositivos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Live miniature preview */}
          <div
            className="rounded-xl border border-[var(--border-hairline)] overflow-hidden shadow-xs"
            style={{ backgroundColor: coverBg || 'var(--surface-canvas)' }}
          >
            <div className="h-2.5 w-full" style={{ backgroundColor: color }} />
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-black/10"
                  style={{ backgroundColor: `${color}22`, color }}
                >
                  <NotebookIcon iconId={icon} className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-base font-bold truncate" style={{ color: coverBg && ['#25211F', '#1F2A2E'].includes(coverBg) ? '#FFFFFF' : 'var(--text-primary)' }}>
                    {name.trim() || 'Mi nuevo cuaderno'}
                  </p>
                  <p className="text-[11px] truncate opacity-70" style={{ color: coverBg && ['#25211F', '#1F2A2E'].includes(coverBg) ? '#EAEAEA' : 'var(--text-muted)' }}>
                    {description.trim() || `Interior: ${PAPER_TEMPLATES.find((t) => t.id === template)?.label || 'Rayado'}`}
                  </p>
                </div>
              </div>
              <div
                className="w-14 h-12 rounded-lg border border-black/15 shrink-0 flex flex-col justify-evenly px-2 py-1.5"
                style={{ backgroundColor: paperBg || 'var(--paper-bg)' }}
              >
                {template === 'grid' || template === 'dots' ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <span key={i} className="w-1 h-1 rounded-full bg-black/25 mx-auto" />
                    ))}
                  </div>
                ) : (
                  <>
                    <span className="h-[1px] w-full bg-black/20" />
                    <span className="h-[1px] w-full bg-black/20" />
                    <span className="h-[1px] w-4/5 bg-black/20" />
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Name & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Nombre</label>
              <input
                type="text"
                autoFocus
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Reuniones, Diario, Finanzas..."
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Nota o subtítulo</label>
              <input
                type="text"
                maxLength={120}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Opcional (ej: Q1 2027)"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Icon */}
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">Ícono</label>
            <div className="mt-2 grid grid-cols-6 sm:grid-cols-12 gap-1.5">
              {NOTEBOOK_ICONS.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => setIcon(ic.id)}
                  title={ic.label}
                  className={`p-2 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    icon === ic.id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                  }`}
                >
                  <NotebookIcon iconId={ic.id} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Cover Accent Color */}
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">Color de portada / lomo</label>
            <div className="mt-2 flex items-center flex-wrap gap-2">
              {ACCENT_SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => setColor(sw)}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                    color.toLowerCase() === sw.toLowerCase()
                      ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface-panel)] ring-[var(--accent)]'
                      : ''
                  }`}
                  style={{ backgroundColor: sw }}
                />
              ))}
              <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] cursor-pointer">
                <span>Otro</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Card Background */}
          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">Fondo de la tarjeta</label>
            <div className="mt-2 flex items-center flex-wrap gap-2">
              {COVER_BG_SWATCHES.map((sw) => (
                <button
                  key={sw.id || 'default'}
                  type="button"
                  onClick={() => setCoverBg(sw.id)}
                  title={sw.label}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 cursor-pointer ${
                    coverBg === sw.id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                  }`}
                >
                  {sw.id && (
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: sw.id }}
                    />
                  )}
                  <span>{sw.label}</span>
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] cursor-pointer">
                <span>Color</span>
                <input
                  type="color"
                  value={coverBg || '#FAF6F0'}
                  onChange={(e) => setCoverBg(e.target.value)}
                  className="w-4 h-4 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Interior Paper Color */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Color de hoja interior</label>
              {paperBg && (
                <button
                  type="button"
                  onClick={() => setPaperBg('')}
                  className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Usar color global
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center flex-wrap gap-2">
              {SUGGESTED_PAPER_COLORS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => setPaperBg(p.hex)}
                  title={p.label}
                  className={`w-7 h-7 rounded-full border border-black/20 cursor-pointer transition-transform ${
                    paperBg.toLowerCase() === p.hex.toLowerCase()
                      ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface-panel)] ring-[var(--accent)]'
                      : ''
                  }`}
                  style={{ backgroundColor: p.hex }}
                />
              ))}
              <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] cursor-pointer">
                <span>Otro</span>
                <input
                  type="color"
                  value={paperBg || '#FAF6F0'}
                  onChange={(e) => setPaperBg(e.target.value)}
                  className="w-4 h-4 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Interior Line Style (Template) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Tipo de hoja / líneas</label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as PaperTemplate)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-2.5 py-2 text-xs outline-none cursor-pointer"
              >
                {PAPER_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[var(--surface-panel)]">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Tipografía</label>
              <select
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-2.5 py-2 text-xs outline-none cursor-pointer"
              >
                <option value="" className="bg-[var(--surface-panel)]">Usar fuente global</option>
                {FONT_OPTIONS.map((f) => (
                  <option key={f.id} value={f.id} className="bg-[var(--surface-panel)]">
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)]">Marco decorativo</label>
              <select
                value={borderStyle}
                onChange={(e) => setBorderStyle(e.target.value as BorderStyleId | '')}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-primary)] px-2.5 py-2 text-xs outline-none cursor-pointer"
              >
                <option value="" className="bg-[var(--surface-panel)]">Usar marco global</option>
                {BORDER_STYLES.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[var(--surface-panel)]">
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex items-center justify-between gap-2 px-5 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--surface-panel)]">
          <div>
            {mode === 'edit' && folder && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#A85858]">¿Eliminar?</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(folder.id);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#A85858] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Sí
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 rounded-lg text-[11px] text-[var(--text-muted)] cursor-pointer"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#A85858] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar cuaderno</span>
                </button>
              )
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Guardando...' : mode === 'create' ? 'Crear cuaderno' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
};
