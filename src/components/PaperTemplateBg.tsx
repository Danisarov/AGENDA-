import React from 'react';
import { PaperTemplate } from '../types';

export interface PaperTemplateDef {
  id: PaperTemplate;
  label: string;
  description: string;
  category: 'base' | 'laboral';
}

export const PAPER_TEMPLATES: PaperTemplateDef[] = [
  // Hojas base
  { id: 'dots', label: 'Punteado', description: 'Bullet journal minimalista', category: 'base' },
  { id: 'ruled', label: 'Rayado', description: 'Líneas suaves de escritura', category: 'base' },
  { id: 'grid', label: 'Cuadrícula', description: 'Estructura y esquemas', category: 'base' },
  { id: 'blank', label: 'Liso', description: 'Lienzo completamente libre', category: 'base' },
  { id: 'cornell', label: 'Cornell', description: 'Notas clave y resumen', category: 'base' },
  { id: 'schedule', label: 'Horario diario', description: 'Bloques de 08:00 a 20:00', category: 'base' },
  { id: 'wellness', label: 'Bienestar', description: 'Enfoque, gratitud y hábitos', category: 'base' },
  // Plantillas laborales
  { id: 'checklist', label: 'Check List laboral', description: 'Prioridades, en curso y pendientes', category: 'laboral' },
  { id: 'minutes', label: 'Minuta completa', description: 'Asistentes, temas, acuerdos y plazos', category: 'laboral' },
  { id: 'attendance', label: 'Control de asistencia', description: 'Nómina, cargo, hora y firma', category: 'laboral' },
  { id: 'meeting', label: 'Reunión rápida', description: 'Objetivo, participantes y acuerdos', category: 'laboral' },
  { id: 'project_plan', label: 'Plan de proyecto', description: 'Metas, hitos, riesgos y responsables', category: 'laboral' },
  { id: 'client_follow', label: 'Seguimiento clientes', description: 'Contacto, estado y próximo paso', category: 'laboral' },
  { id: 'weekly_report', label: 'Informe semanal', description: 'Logros, KPIs, bloqueos y enfoque', category: 'laboral' },
  { id: 'inventory_orders', label: 'Pedidos y compras', description: 'Ítem, proveedor, cantidad y estado', category: 'laboral' },
  { id: 'expenses', label: 'Registro de gastos', description: 'Fecha, concepto, comprobante y monto', category: 'laboral' },
];

interface PaperTemplateBgProps {
  template: PaperTemplate;
  customSections?: string[];
}

export const PaperTemplateBg: React.FC<PaperTemplateBgProps> = ({ template, customSections }) => {
  const baseClass =
    template === 'dots'
      ? 'paper-dots'
      : template === 'ruled'
      ? 'paper-ruled'
      : template === 'grid'
      ? 'paper-grid'
      : '';

  return (
    <div className={`absolute inset-0 pointer-events-none select-none overflow-hidden text-[var(--paper-ink)] ${baseClass}`}>
      {template === 'cornell' && (
        <div className="w-full h-full grid grid-cols-12 grid-rows-6">
          <div className="col-span-3 row-span-5 border-r border-b border-[var(--paper-border)] p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--paper-muted)]">
              Ideas clave
            </span>
          </div>
          <div className="col-span-9 row-span-5 border-b border-[var(--paper-border)] paper-ruled p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--paper-muted)]">
              Apuntes principales
            </span>
          </div>
          <div className="col-span-12 row-span-1 p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--paper-muted)]">
              Resumen del día
            </span>
          </div>
        </div>
      )}

      {template === 'schedule' && (
        <div className="w-full h-full grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-7 border-r border-[var(--paper-border)] flex flex-col">
            {Array.from({ length: 13 }, (_, i) => i + 8).map((hour) => (
              <div
                key={hour}
                className="flex-1 flex items-center gap-3 px-4 border-b border-[var(--paper-border)]/70"
              >
                <span className="text-[11px] tabular-nums text-[var(--paper-muted)] w-11">
                  {String(hour).padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>
          <div className="hidden md:flex md:col-span-5 flex-col">
            <div className="flex-1 p-5 border-b border-[var(--paper-border)]/70">
              <p className="font-display text-base font-bold text-[var(--paper-ink)]">
                Prioridades de hoy
              </p>
            </div>
            <div className="flex-1 p-5 paper-dots">
              <p className="font-display text-base font-bold text-[var(--paper-ink)]">
                Notas libres
              </p>
            </div>
          </div>
        </div>
      )}

      {template === 'meeting' && (
        <div className="w-full h-full p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border-b border-[var(--paper-border)] pb-3">
            <p className="font-display text-base font-bold text-[var(--accent)]">
              Objetivo y contexto
            </p>
          </div>
          <div className="border-b border-[var(--paper-border)] pb-3">
            <p className="font-display text-base font-bold text-[var(--accent)]">
              Participantes
            </p>
          </div>
          <div className="md:col-span-2 flex-1 min-h-[240px] paper-ruled pt-2">
            <p className="font-display text-base font-bold text-[var(--accent)]">
              Acuerdos y próximos pasos
            </p>
          </div>
        </div>
      )}

      {template === 'wellness' && (
        <div className="w-full h-full p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--paper-border)] p-4">
            <p className="font-display text-base font-semibold text-[var(--accent)]">
              Intención del día
            </p>
          </div>
          <div className="rounded-xl border border-[var(--paper-border)] p-4">
            <p className="font-display text-base font-semibold text-[var(--sage)]">
              Hidratación y movimiento
            </p>
            <div className="mt-4 flex items-center gap-2.5 flex-wrap">
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className="w-5 h-5 rounded-full border border-[var(--sage)]/70"
                />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--paper-border)] p-4 md:col-span-2 paper-dots">
            <p className="font-display text-base font-semibold text-[var(--paper-ink)]">
              Tres cosas que agradezco hoy
            </p>
          </div>
        </div>
      )}

      {/* --- WORKPLACE TEMPLATES --- */}

      {template === 'checklist' && (
        <div className="w-full h-full p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Check List de Trabajo
            </p>
            <span className="text-[11px] text-[var(--paper-muted)]">Fecha: ____ / ____ / ______</span>
          </div>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-0">
            <div className="rounded-xl border border-[var(--paper-border)] p-3 flex flex-col">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#A85858] mb-2">
                Alta prioridad (hoy)
              </p>
              <div className="flex-1 flex flex-col justify-between">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2.5 border-b border-[var(--paper-border)]/70 py-1.5">
                    <span className="w-3.5 h-3.5 rounded border border-[var(--paper-border)] shrink-0" />
                    <span className="flex-1 h-3" />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3 flex flex-col">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--paper-muted)] mb-2">
                Pendientes generales
              </p>
              <div className="flex-1 flex flex-col justify-between">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2.5 border-b border-[var(--paper-border)]/70 py-1.5">
                    <span className="w-3.5 h-3.5 rounded border border-[var(--paper-border)] shrink-0" />
                    <span className="flex-1 h-3" />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--paper-border)] p-3 h-24">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--paper-muted)]">
              Seguimiento / Observaciones
            </p>
          </div>
        </div>
      )}

      {template === 'minutes' && (
        <div className="w-full h-full p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Minuta de Reunión Completa
            </p>
            <div className="flex gap-4 text-[10.5px] text-[var(--paper-muted)]">
              <span>Fecha: ___/___/___</span>
              <span>Hora: ___:___</span>
              <span>N° Acta: _____</span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 text-[10.5px]">
            <div className="rounded-lg border border-[var(--paper-border)] p-2">
              <span className="font-semibold uppercase text-[var(--paper-muted)]">Área / Proyecto</span>
            </div>
            <div className="rounded-lg border border-[var(--paper-border)] p-2">
              <span className="font-semibold uppercase text-[var(--paper-muted)]">Moderador/a</span>
            </div>
            <div className="rounded-lg border border-[var(--paper-border)] p-2 col-span-2 md:col-span-1">
              <span className="font-semibold uppercase text-[var(--paper-muted)]">Lugar / Enlace</span>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--paper-border)] p-2.5 h-16">
            <p className="text-[10.5px] font-semibold uppercase text-[var(--paper-muted)]">
              Asistentes y ausentes
            </p>
          </div>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-h-0">
            <div className="rounded-lg border border-[var(--paper-border)] p-2.5 paper-ruled">
              <p className="text-[10.5px] font-semibold uppercase text-[var(--paper-muted)]">
                Agenda y puntos tratados
              </p>
            </div>
            <div className="rounded-lg border border-[var(--paper-border)] p-2.5 flex flex-col">
              <p className="text-[10.5px] font-semibold uppercase text-[var(--paper-muted)] mb-1.5">
                Acuerdos / Responsable / Plazo
              </p>
              <div className="flex-1 flex flex-col justify-between">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-12 border-b border-[var(--paper-border)]/70 py-1 text-[10px] text-[var(--paper-muted)]">
                    <span className="col-span-6 border-r border-[var(--paper-border)]/50">&nbsp;</span>
                    <span className="col-span-3 border-r border-[var(--paper-border)]/50">&nbsp;</span>
                    <span className="col-span-3">&nbsp;</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-between text-[10.5px] text-[var(--paper-muted)] border-t border-[var(--paper-border)] pt-2">
            <span>Próxima reunión: ___/___/___ · ___:___ hrs</span>
            <span>Firma responsable: ___________________</span>
          </div>
        </div>
      )}

      {template === 'attendance' && (
        <div className="w-full h-full p-5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Lista de Asistencia
            </p>
            <div className="flex gap-4 text-[10.5px] text-[var(--paper-muted)]">
              <span>Actividad / Reunión: ___________________</span>
              <span>Fecha: ___/___/___</span>
            </div>
          </div>
          <div className="flex-1 rounded-xl border border-[var(--paper-border)] overflow-hidden flex flex-col">
            <div className="grid grid-cols-12 bg-black/5 dark:bg-white/5 border-b border-[var(--paper-border)] text-[10px] font-bold uppercase tracking-wider text-[var(--paper-muted)]">
              <div className="col-span-1 py-2 px-2 text-center border-r border-[var(--paper-border)]">N°</div>
              <div className="col-span-4 py-2 px-2 border-r border-[var(--paper-border)]">Nombre completo</div>
              <div className="col-span-3 py-2 px-2 border-r border-[var(--paper-border)]">Cargo / Área</div>
              <div className="col-span-2 py-2 px-2 text-center border-r border-[var(--paper-border)]">Hora</div>
              <div className="col-span-2 py-2 px-2 text-center">Firma / Estado</div>
            </div>
            <div className="flex-1 flex flex-col">
              {Array.from({ length: 13 }).map((_, idx) => (
                <div key={idx} className="flex-1 grid grid-cols-12 border-b border-[var(--paper-border)]/70 last:border-b-0 items-center">
                  <div className="col-span-1 h-full flex items-center justify-center text-[10px] tabular-nums text-[var(--paper-muted)] border-r border-[var(--paper-border)]/70">
                    {idx + 1}
                  </div>
                  <div className="col-span-4 h-full border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-3 h-full border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2 h-full border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2 h-full flex items-center justify-center gap-1.5 text-[9.5px] text-[var(--paper-muted)]/70">
                    <span>P</span>
                    <span>A</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {template === 'project_plan' && (
        <div className="w-full h-full p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Plan de Proyecto
            </p>
            <span className="text-[10.5px] text-[var(--paper-muted)]">Inicio: ___/___ · Entrega: ___/___</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-h-0">
            <div className="rounded-xl border border-[var(--paper-border)] p-3">
              <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">Objetivo general y alcance</p>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3">
              <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">Equipo y roles</p>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3 flex flex-col">
              <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)] mb-1.5">Hitos clave / Fecha</p>
              <div className="flex-1 flex flex-col justify-between">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="border-b border-[var(--paper-border)]/70 py-1.5 text-[10px] text-[var(--paper-muted)]">
                    H{i + 1}:
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3 paper-dots">
              <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">Riesgos y dependencias</p>
            </div>
          </div>
        </div>
      )}

      {template === 'client_follow' && (
        <div className="w-full h-full p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Seguimiento de Clientes
            </p>
            <span className="text-[10.5px] text-[var(--paper-muted)]">Estado: Prospecto · Propuesta · Cierre</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10.5px]">
            {['Cliente / Empresa', 'Contacto', 'Teléfono / Email', 'Ejecutivo/a'].map((lbl) => (
              <div key={lbl} className="rounded-lg border border-[var(--paper-border)] p-2 h-12">
                <span className="uppercase font-semibold text-[var(--paper-muted)]">{lbl}</span>
              </div>
            ))}
          </div>
          <div className="flex-1 rounded-xl border border-[var(--paper-border)] p-3 paper-ruled">
            <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">
              Necesidad, acuerdos y detalle de la conversación
            </p>
          </div>
          <div className="h-20 rounded-xl border border-[var(--paper-border)] p-3">
            <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">
              Próximo seguimiento (fecha y acción)
            </p>
          </div>
        </div>
      )}

      {template === 'weekly_report' && (
        <div className="w-full h-full p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Informe Semanal Laboral
            </p>
            <span className="text-[10.5px] text-[var(--paper-muted)]">Semana N°: ____ · Del ___ al ___</span>
          </div>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-h-0">
            <div className="rounded-xl border border-[var(--paper-border)] p-3 paper-dots">
              <p className="text-[10.5px] font-bold uppercase text-[var(--sage)]">Logros de la semana</p>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3 paper-dots">
              <p className="text-[10.5px] font-bold uppercase text-[#A85858]">Bloqueos o pendientes</p>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3">
              <p className="text-[10.5px] font-bold uppercase text-[var(--paper-muted)]">Métricas / KPIs clave</p>
            </div>
            <div className="rounded-xl border border-[var(--paper-border)] p-3 paper-ruled">
              <p className="text-[10.5px] font-bold uppercase text-[var(--accent)]">Prioridades próxima semana</p>
            </div>
          </div>
        </div>
      )}

      {template === 'inventory_orders' && (
        <div className="w-full h-full p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Control de Pedidos y Compras
            </p>
            <span className="text-[10.5px] text-[var(--paper-muted)]">Fecha: ___/___/___</span>
          </div>
          <div className="flex-1 rounded-xl border border-[var(--paper-border)] overflow-hidden flex flex-col">
            <div className="grid grid-cols-12 bg-black/5 dark:bg-white/5 border-b border-[var(--paper-border)] text-[10px] font-bold uppercase tracking-wider text-[var(--paper-muted)]">
              <div className="col-span-4 py-2 px-2 border-r border-[var(--paper-border)]">Ítem / Producto</div>
              <div className="col-span-3 py-2 px-2 border-r border-[var(--paper-border)]">Proveedor</div>
              <div className="col-span-1 py-2 px-1 text-center border-r border-[var(--paper-border)]">Cant.</div>
              <div className="col-span-2 py-2 px-2 text-right border-r border-[var(--paper-border)]">Monto</div>
              <div className="col-span-2 py-2 px-2 text-center">Estado</div>
            </div>
            <div className="flex-1 flex flex-col">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div key={idx} className="flex-1 grid grid-cols-12 border-b border-[var(--paper-border)]/70 last:border-b-0">
                  <div className="col-span-4 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-3 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-1 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {template === 'expenses' && (
        <div className="w-full h-full p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between border-b border-[var(--paper-border)] pb-2">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[var(--paper-ink)]">
              Registro de Gastos y Rendiciones
            </p>
            <span className="text-[10.5px] text-[var(--paper-muted)]">Mes: _______________</span>
          </div>
          <div className="flex-1 rounded-xl border border-[var(--paper-border)] overflow-hidden flex flex-col">
            <div className="grid grid-cols-12 bg-black/5 dark:bg-white/5 border-b border-[var(--paper-border)] text-[10px] font-bold uppercase tracking-wider text-[var(--paper-muted)]">
              <div className="col-span-2 py-2 px-2 border-r border-[var(--paper-border)]">Fecha</div>
              <div className="col-span-4 py-2 px-2 border-r border-[var(--paper-border)]">Concepto</div>
              <div className="col-span-2 py-2 px-2 border-r border-[var(--paper-border)]">Categoría</div>
              <div className="col-span-2 py-2 px-2 border-r border-[var(--paper-border)]">Boleta / N°</div>
              <div className="col-span-2 py-2 px-2 text-right">Monto</div>
            </div>
            <div className="flex-1 flex flex-col">
              {Array.from({ length: 11 }).map((_, idx) => (
                <div key={idx} className="flex-1 grid grid-cols-12 border-b border-[var(--paper-border)]/70 last:border-b-0">
                  <div className="col-span-2 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-4 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2 border-r border-[var(--paper-border)]/70" />
                  <div className="col-span-2" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-12 border-t-2 border-[var(--paper-border)] bg-black/5 dark:bg-white/5 py-2 px-2 text-[11px] font-bold">
              <div className="col-span-10 text-right pr-3 uppercase text-[var(--paper-muted)]">Total rendición</div>
              <div className="col-span-2 text-right">$</div>
            </div>
          </div>
        </div>
      )}

      {customSections && customSections.length > 0 && (
        <div className="w-full h-full p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {customSections.map((sec, idx) => (
            <div key={idx} className="rounded-xl border border-[var(--paper-border)] p-4">
              <p className="font-display text-lg font-bold text-[var(--paper-ink)]">
                {sec}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
