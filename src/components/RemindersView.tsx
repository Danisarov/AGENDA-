import React, { useMemo, useState } from 'react';
import { Bell, Calendar, Check, Clock, Plus, Repeat, Trash2 } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { addDays, formatShortDateEs, todayKey } from '../lib/dateUtils';
import { parseSmartReminder } from '../lib/smartReminder';
import { ReminderCategory, ReminderPriority, ReminderRepeat } from '../types';

export const RemindersView: React.FC = () => {
  const { reminders, addReminder, updateReminder, deleteReminder } = useAgenda();
  const [input, setInput] = useState('');
  const [dueDate, setDueDate] = useState(todayKey());
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<ReminderPriority>('medium');
  const [category, setCategory] = useState<ReminderCategory>('general');
  const [repeat, setRepeat] = useState<ReminderRepeat>('none');
  const [filterCat, setFilterCat] = useState<ReminderCategory | 'all'>('all');
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const smart = useMemo(() => parseSmartReminder(input), [input]);
  const today = todayKey();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    await addReminder({
      title: input.trim(),
      notes: '',
      dueDate: smart.dueDate || dueDate || today,
      dueTime: smart.dueTime || dueTime,
      priority: smart.priority || priority,
      category: smart.category || category,
      repeat,
      completed: false,
      tags: smart.tags,
    });
    setInput('');
    setDueTime('');
  };

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
  };

  const filtered = useMemo(() => {
    return filterCat === 'all' ? reminders : reminders.filter((r) => r.category === filterCat);
  }, [reminders, filterCat]);

  const overdue = filtered
    .filter((r) => !r.completed && r.dueDate && r.dueDate < today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dueToday = filtered
    .filter((r) => !r.completed && r.dueDate === today)
    .sort((a, b) => (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99'));
  const upcoming = filtered
    .filter((r) => !r.completed && (!r.dueDate || r.dueDate > today))
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const completed = filtered.filter((r) => r.completed);

  const categoryLabel: Record<ReminderCategory, string> = {
    work: 'Laboral',
    personal: 'Personal',
    health: 'Bienestar',
    finance: 'Finanzas',
    general: 'General',
  };

  const renderGroup = (title: string, items: typeof reminders, accentClass?: string) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2">
        <div className="flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-1.5">
          <h3 className={`font-display text-xl font-bold ${accentClass || 'text-[var(--text-primary)]'}`}>
            {title}
          </h3>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">{items.length}</span>
        </div>
        <div className="divide-y divide-[var(--border-hairline)]/60">
          {items.map((r) => (
            <div key={r.id} className="py-3 flex items-start justify-between gap-3 group">
              <button
                type="button"
                onClick={() => updateReminder(r.id, { completed: !r.completed })}
                className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-md border shrink-0 flex items-center justify-center transition-colors ${
                    r.completed
                      ? 'bg-[var(--sage)] border-[var(--sage)] text-white'
                      : r.priority === 'high'
                      ? 'border-[#9B2C2C] dark:border-[#D47A7A]'
                      : 'border-[var(--border-hairline)] hover:border-[var(--accent)]'
                  }`}
                >
                  {r.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm ${
                      r.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'font-semibold text-[var(--text-primary)]'
                    }`}
                  >
                    {r.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>{formatShortDateEs(r.dueDate)}</span>
                    {r.dueTime && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{r.dueTime}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{categoryLabel[r.category]}</span>
                    {r.priority === 'high' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#9B2C2C] dark:text-[#E5989B] font-semibold">Alta</span>
                      </>
                    )}
                    {r.repeat !== 'none' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Repeat className="w-3 h-3" />
                          {r.repeat === 'daily' ? 'Diario' : r.repeat === 'weekly' ? 'Semanal' : 'Mensual'}
                        </span>
                      </>
                    )}
                    {r.tags.map((t) => (
                      <span key={t} className="text-[var(--accent)] font-medium">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                {!r.completed && (
                  <button
                    type="button"
                    onClick={() => updateReminder(r.id, { dueDate: addDays(r.dueDate || today, 1) })}
                    title="Posponer para mañana"
                    className="px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    +1 día
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteReminder(r.id)}
                  aria-label="Eliminar recordatorio"
                  className="p-1.5 rounded-lg text-[#9B2C2C] dark:text-[#E5989B] hover:bg-[#9B2C2C]/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            Detección automática de fechas, horas y prioridad
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mt-0.5">
            Recordatorios inteligentes
          </h1>
        </div>
        {notifStatus === 'default' && (
          <button
            type="button"
            onClick={requestNotifications}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Activar avisos</span>
          </button>
        )}
      </div>

      {/* Smart Input Box */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ej: "Enviar informe mañana a las 10:30 urgente #laboral"'
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </div>

        {smart.hints.length > 0 && (
          <div className="text-xs font-medium text-[var(--sage)]">
            Detectado: {smart.hints.join(' · ')}
            {smart.tags.length > 0 ? ` · ${smart.tags.map((t) => `#${t}`).join(' ')}` : ''}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-hairline)]/70 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
            <input
              type="date"
              value={smart.dueDate || dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="bg-transparent outline-none tabular-nums text-[var(--text-primary)]"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
            <input
              type="time"
              value={smart.dueTime || dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="bg-transparent outline-none tabular-nums text-[var(--text-primary)]"
            />
          </label>
          <select
            value={smart.priority || priority}
            onChange={(e) => setPriority(e.target.value as ReminderPriority)}
            className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="low">Prioridad baja</option>
            <option value="medium">Prioridad media</option>
            <option value="high">Prioridad alta</option>
          </select>
          <select
            value={smart.category || category}
            onChange={(e) => setCategory(e.target.value as ReminderCategory)}
            className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="general">General</option>
            <option value="work">Laboral</option>
            <option value="personal">Personal</option>
            <option value="health">Bienestar</option>
            <option value="finance">Finanzas</option>
          </select>
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as ReminderRepeat)}
            className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="none">No repetir</option>
            <option value="daily">Diario</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensual</option>
          </select>
        </div>
      </form>

      {/* Category segmented filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['all', 'work', 'personal', 'health', 'finance', 'general'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterCat === cat
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {cat === 'all' ? 'Todos' : categoryLabel[cat]}
          </button>
        ))}
      </div>

      <div className="space-y-7">
        {renderGroup('Vencidos', overdue, 'text-[#9B2C2C] dark:text-[#E5989B]')}
        {renderGroup('Para hoy', dueToday, 'text-[var(--accent)]')}
        {renderGroup('Próximos', upcoming)}
        {renderGroup('Completados', completed, 'text-[var(--sage)]')}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-panel)]/70 p-10 text-center">
            <p className="font-display italic text-2xl text-[var(--text-secondary)]">
              Todo en calma por aquí
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Escribe arriba un recordatorio en lenguaje natural para agendarlo automáticamente.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
