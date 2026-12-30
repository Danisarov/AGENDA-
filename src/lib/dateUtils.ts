export const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const WEEKDAYS_SHORT_ES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const WEEKDAYS_LONG_ES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const parts = key.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getStartOfWeekMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekDays(anchorDate: Date): Date[] {
  const start = getStartOfWeekMonday(anchorDate);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function toWeekKey(anchorDate: Date): string {
  const start = getStartOfWeekMonday(anchorDate);
  return `week-${toDateKey(start)}`;
}

export function getMonthGrid(year: number, monthIndex: number): { date: Date; inCurrentMonth: boolean }[] {
  const first = new Date(year, monthIndex, 1);
  const startDay = first.getDay();
  const offset = startDay === 0 ? 6 : startDay - 1; // Monday start
  const start = new Date(year, monthIndex, 1 - offset);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = offset + daysInMonth > 35 ? 42 : 35;

  return Array.from({ length: totalCells }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date: d, inCurrentMonth: d.getMonth() === monthIndex };
  });
}

export function formatLongDateEs(dateKey: string): string {
  const d = fromDateKey(dateKey);
  const weekday = WEEKDAYS_LONG_ES[d.getDay() === 0 ? 6 : d.getDay() - 1];
  return `${weekday}, ${d.getDate()} de ${MONTHS_ES[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatShortDateEs(dateKey: string): string {
  if (!dateKey) return 'Sin fecha';
  const d = fromDateKey(dateKey);
  return `${d.getDate()} ${MONTHS_ES[d.getMonth()].slice(0, 3).toLowerCase()}`;
}

export function addDays(dateKey: string, delta: number): string {
  const d = fromDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function isSameDayKey(a: string, b: string): boolean {
  return a === b;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function getISOWeekNumber(date: Date): number {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}
