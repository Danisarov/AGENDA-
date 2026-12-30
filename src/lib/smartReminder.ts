import { ReminderCategory, ReminderPriority } from '../types';
import { addDays, fromDateKey, toDateKey, todayKey } from './dateUtils';

export interface ParsedReminderHint {
  cleanTitle: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: ReminderPriority | null;
  category: ReminderCategory | null;
  tags: string[];
  hints: string[];
}

const WEEKDAY_MAP: Record<string, number> = {
  lunes: 1,
  martes: 2,
  miércoles: 3,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sábado: 6,
  sabado: 6,
  domingo: 0,
};

export function parseSmartReminder(raw: string): ParsedReminderHint {
  const text = raw.trim();
  const lower = text.toLowerCase();
  let dueDate: string | null = null;
  let dueTime: string | null = null;
  let priority: ReminderPriority | null = null;
  let category: ReminderCategory | null = null;
  const tags: string[] = [];
  const hints: string[] = [];
  const today = todayKey();

  // Extract inline #tags
  const tagMatches = text.match(/#([\p{L}\p{N}_-]+)/gu);
  if (tagMatches) {
    tagMatches.forEach((t) => {
      const clean = t.slice(1).toLowerCase();
      if (clean && !tags.includes(clean) && tags.length < 6) {
        tags.push(clean);
      }
    });
  }

  // Date detection
  if (/\bpasado\s+ma[ñn]ana\b/.test(lower)) {
    dueDate = addDays(today, 2);
    hints.push('Pasado mañana');
  } else if (/\bma[ñn]ana\b/.test(lower)) {
    dueDate = addDays(today, 1);
    hints.push('Mañana');
  } else if (/\bhoy\b/.test(lower)) {
    dueDate = today;
    hints.push('Hoy');
  } else if (/\bpr[oó]xima\s+semana\b/.test(lower)) {
    dueDate = addDays(today, 7);
    hints.push('Próxima semana');
  } else {
    // Check weekdays
    for (const [name, targetDay] of Object.entries(WEEKDAY_MAP)) {
      const regex = new RegExp(`\\b${name}\\b`);
      if (regex.test(lower)) {
        const base = fromDateKey(today);
        const currentDay = base.getDay();
        let diff = (targetDay - currentDay + 7) % 7;
        if (diff === 0) diff = 7;
        dueDate = addDays(today, diff);
        hints.push(name.charAt(0).toUpperCase() + name.slice(1));
        break;
      }
    }
    // Check dd/mm or yyyy-mm-dd
    if (!dueDate) {
      const isoMatch = lower.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
      if (isoMatch) {
        dueDate = isoMatch[0];
        hints.push(isoMatch[0]);
      } else {
        const dmMatch = lower.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
        if (dmMatch) {
          const d = parseInt(dmMatch[1], 10);
          const m = parseInt(dmMatch[2], 10);
          const y = dmMatch[3] ? parseInt(dmMatch[3], 10) : new Date().getFullYear();
          if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            dueDate = toDateKey(new Date(y, m - 1, d));
            hints.push(`${d}/${m}`);
          }
        }
      }
    }
  }

  // Time detection
  const timeMatch = lower.match(/(?:a\s+las?\s+)?\b(\d{1,2}):(\d{2})(?:\s*(am|pm))?\b/);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const min = parseInt(timeMatch[2], 10);
    const mer = timeMatch[3];
    if (mer === 'pm' && h < 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      dueTime = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      hints.push(dueTime);
    }
  } else {
    const simpleHour = lower.match(/\ba\s+las?\s+(\d{1,2})(?:\s*(am|pm))?\b/);
    if (simpleHour) {
      let h = parseInt(simpleHour[1], 10);
      const mer = simpleHour[2];
      if (mer === 'pm' && h < 12) h += 12;
      if (mer === 'am' && h === 12) h = 0;
      if (h >= 0 && h <= 23) {
        dueTime = `${String(h).padStart(2, '0')}:00`;
        hints.push(dueTime);
      }
    }
  }

  // Priority detection
  if (/\b(urgente|cr[ií]tico|prioridad alta|deadline|entrega|imprescindible|ya)\b/.test(lower)) {
    priority = 'high';
    hints.push('Alta prioridad');
  } else if (/\b(importante|revisar|confirmar|recordar)\b/.test(lower)) {
    priority = 'medium';
    hints.push('Media');
  } else if (/\b(cuando pueda|opcional|baja)\b/.test(lower)) {
    priority = 'low';
  }

  // Category detection
  if (/\b(reuni[oó]n|cliente|informe|correo|proyecto|equipo|trabajo|junta|presentaci[oó]n|oficina|llamada)\b/.test(lower)) {
    category = 'work';
  } else if (/\b(m[eé]dico|doctor|dentista|pilates|yoga|gym|agua|vitamina|salud|terapia|cita m[eé]dica|descanso)\b/.test(lower)) {
    category = 'health';
  } else if (/\b(pagar|factura|banco|presupuesto|transferencia|impuesto|sueldo|ahorro|gasto)\b/.test(lower)) {
    category = 'finance';
  } else if (/\b(casa|familia|cumplea[ñn]os|comprar|cena|regalo|amiga|mam[aá]|personal|viaje)\b/.test(lower)) {
    category = 'personal';
  }

  return {
    cleanTitle: text,
    dueDate,
    dueTime,
    priority,
    category,
    tags,
    hints,
  };
}
