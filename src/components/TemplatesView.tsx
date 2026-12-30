import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { PaperTemplate } from '../types';
import { PAPER_TEMPLATES } from './PaperTemplateBg';

interface TemplatesViewProps {
  onUseTemplate: (template: PaperTemplate, title: string) => void;
}

const ACCENTS = ['#8C622B', '#7D303A', '#526B4F', '#395573', '#9A5232'];

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onUseTemplate }) => {
  const { customTemplates, saveCustomTemplate, deleteCustomTemplate } = useAgenda();
  const [name, setName] = useState('');
  const [baseStyle, setBaseStyle] = useState<PaperTemplate>('dots');
  const [sectionsText, setSectionsText] = useState('Objetivos principales\nTareas clave\nNotas y acuerdos');
  const [accentColor, setAccentColor] = useState(ACCENTS[0]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveCustomTemplate({
      name: name.trim(),
      baseStyle,
      sectionsText: sectionsText.trim(),
      accentColor,
    });
    setName('');
  };

  return (
    <div className="flex flex-col gap-7 w-full max-w-[1400px] mx-auto">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Crea tus propios diseños reutilizables para uso laboral o personal
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mt-0.5">
          Plantillas personalizables
        </h1>
      </div>

      {/* Create custom template form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-6 space-y-4 shadow-sm"
      >
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Diseñar nueva plantilla
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Nombre de la plantilla</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Plan de contenido mensual"
              className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)] placeholder:text-[var(--text-muted)]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Papel base</label>
            <select
              value={baseStyle}
              onChange={(e) => setBaseStyle(e.target.value as PaperTemplate)}
              className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none cursor-pointer"
            >
              {PAPER_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} — {t.description}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            Secciones (una por línea)
          </label>
          <textarea
            rows={3}
            value={sectionsText}
            onChange={(e) => setSectionsText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Acento:</span>
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAccentColor(c)}
                className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                  accentColor === c ? 'ring-2 ring-[var(--accent)] scale-110 border-white' : 'border-black/15'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Guardar plantilla</span>
          </button>
        </div>
      </form>

      {/* Workplace templates */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Plantillas laborales
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Listas para usar con Apple Pencil, teclado y descarga PDF
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PAPER_TEMPLATES.filter((t) => t.category === 'laboral').map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onUseTemplate(tpl.id, tpl.label)}
              className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] p-4 text-left transition-colors cursor-pointer"
            >
              <div className="h-24 rounded-xl border border-[var(--border-hairline)]/70 bg-[var(--paper-bg)] p-2.5 overflow-hidden flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-1">
                  <span className="h-1.5 w-16 rounded bg-[var(--paper-ink)]/45" />
                  <span className="h-1.5 w-8 rounded bg-[var(--paper-muted)]/45" />
                </div>
                {(tpl.id === 'attendance' || tpl.id === 'inventory_orders' || tpl.id === 'expenses') ? (
                  <div className="flex-1 mt-1.5 grid grid-cols-4 gap-1">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span key={i} className="rounded-xs border border-[var(--paper-border)]/70" />
                    ))}
                  </div>
                ) : tpl.id === 'checklist' ? (
                  <div className="flex-1 mt-1.5 grid grid-cols-2 gap-2">
                    {[0, 1].map((col) => (
                      <div key={col} className="space-y-1.5">
                        {[0, 1, 2].map((row) => (
                          <div key={row} className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-xs border border-[var(--paper-border)]" />
                            <span className="h-1 flex-1 rounded bg-[var(--paper-border)]" />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 mt-1.5 grid grid-cols-2 gap-1.5">
                    <span className="rounded border border-[var(--paper-border)]/80 paper-ruled" />
                    <span className="rounded border border-[var(--paper-border)]/80 paper-dots" />
                  </div>
                )}
              </div>
              <p className="mt-3 font-semibold text-sm text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {tpl.label}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{tpl.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Base paper templates */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Hojas base y bienestar
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PAPER_TEMPLATES.filter((t) => t.category === 'base').map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onUseTemplate(tpl.id, `Nueva hoja · ${tpl.label}`)}
              className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--accent)] p-4 text-left transition-colors cursor-pointer"
            >
              <div
                className={`h-24 rounded-xl border border-[var(--border-hairline)]/70 bg-[var(--paper-bg)] ${
                  tpl.id === 'dots'
                    ? 'paper-dots'
                    : tpl.id === 'ruled'
                    ? 'paper-ruled'
                    : tpl.id === 'grid'
                    ? 'paper-grid'
                    : ''
                }`}
              />
              <p className="mt-3 font-semibold text-sm text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                {tpl.label}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{tpl.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Custom templates */}
      {customTemplates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Mis plantillas guardadas
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 flex flex-col justify-between gap-3"
                style={{ borderTopWidth: '3px', borderTopColor: tpl.accentColor || 'var(--accent)' }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      {tpl.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => deleteCustomTemplate(tpl.id)}
                      aria-label="Eliminar plantilla"
                      className="p-1.5 rounded-lg text-[#9B2C2C] dark:text-[#E5989B] hover:bg-[#9B2C2C]/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] whitespace-pre-line">
                    {tpl.sectionsText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl.baseStyle, tpl.name)}
                  className="self-start text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Usar en nueva página →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
