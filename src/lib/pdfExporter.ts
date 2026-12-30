import { jsPDF } from 'jspdf';
import { CanvasBlock, decodeStrokeData, PaperTemplate, Reminder, Stroke } from '../types';

function sanitizeFileName(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\-_ ]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();
  return `${clean || 'vela-pagina'}.pdf`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const out: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) out.push(current);
        // Handle very long unbroken words
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) out.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) out.push(current);
  }
  return out;
}

function drawStrokesLayer(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  x: number,
  y: number,
  w: number,
  h: number
) {
  for (const s of strokes) {
    const { points: pts, aspect } = decodeStrokeData(s.points);
    if (pts.length === 0) continue;

    let drawW = w;
    let drawH = h;
    let offX = x;
    let offY = y;
    if (aspect && w > 0 && h > 0) {
      const dstAspect = w / h;
      if (Math.abs(dstAspect - aspect) >= 0.01) {
        if (dstAspect > aspect) {
          drawW = h * aspect;
          offX = x + (w - drawW) / 2;
        } else {
          drawH = w / aspect;
          offY = y + (h - drawH) / 2;
        }
      }
    }

    ctx.save();
    ctx.lineCap = s.tool === 'highlighter' ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    const strokeColor = s.color === 'auto' ? '#1E1B18' : s.color;
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;

    if (s.tool === 'highlighter') {
      ctx.globalAlpha = 0.28;
      ctx.globalCompositeOperation = 'multiply';
    } else if (s.tool === 'brush') {
      ctx.globalAlpha = Math.min(s.opacity || 0.85, 0.85);
    } else {
      ctx.globalAlpha = s.opacity || 1;
    }

    const scale = Math.max(1, drawW / 900);
    const baseWidth =
      s.tool === 'fineliner'
        ? Math.max(1.2, s.width * 0.72 * scale)
        : s.tool === 'highlighter'
        ? s.width * 5.2 * scale
        : s.tool === 'brush'
        ? s.width * 2.1 * scale
        : s.width * scale;

    if (pts.length === 1) {
      const p = pts[0];
      ctx.beginPath();
      ctx.arc(offX + p.x * drawW, offY + p.y * drawH, Math.max(1, (baseWidth * p.p) / 2), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = baseWidth;
      ctx.beginPath();
      ctx.moveTo(offX + pts[0].x * drawW, offY + pts[0].y * drawH);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = offX + ((pts[i].x + pts[i + 1].x) * 0.5) * drawW;
        const my = offY + ((pts[i].y + pts[i + 1].y) * 0.5) * drawH;
        ctx.quadraticCurveTo(offX + pts[i].x * drawW, offY + pts[i].y * drawH, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(offX + last.x * drawW, offY + last.y * drawH);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTemplateBg(
  ctx: CanvasRenderingContext2D,
  template: PaperTemplate,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  if (template === 'ruled') {
    ctx.strokeStyle = 'rgba(90, 82, 72, 0.22)';
    ctx.lineWidth = 1;
    const step = 44;
    for (let ly = y + step; ly < y + h; ly += step) {
      ctx.beginPath();
      ctx.moveTo(x + 28, ly);
      ctx.lineTo(x + w - 28, ly);
      ctx.stroke();
    }
  } else if (template === 'grid') {
    ctx.strokeStyle = 'rgba(90, 82, 72, 0.16)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let gx = x + step; gx < x + w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + step; gy < y + h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
  } else if (template === 'dots') {
    ctx.fillStyle = 'rgba(90, 82, 72, 0.30)';
    const step = 36;
    for (let gy = y + step; gy < y + h - 10; gy += step) {
      for (let gx = x + step; gx < x + w - 10; gx += step) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (template === 'cornell') {
    ctx.strokeStyle = 'rgba(130, 88, 60, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y);
    ctx.lineTo(x + w * 0.25, y + h * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.8);
    ctx.lineTo(x + w, y + h * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlocksLayer(
  ctx: CanvasRenderingContext2D,
  blocks: CanvasBlock[],
  x: number,
  y: number,
  w: number,
  h: number
) {
  for (const b of blocks) {
    if (b.type === 'image') continue; // skip external CORS images to keep PDF export rock-solid
    const bx = x + (b.x / 100) * w;
    const by = y + (b.y / 100) * h;
    const bw = Math.max(140, (b.w / 100) * w);
    const bh = Math.max(84, (b.h / 100) * h);

    ctx.save();
    ctx.fillStyle = b.type === 'sticker' ? 'transparent' : b.color || '#FAF4E4';
    if (b.type !== 'sticker') {
      ctx.strokeStyle = 'rgba(70, 56, 40, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
    }

    ctx.fillStyle = '#26211B';
    if (b.title && b.type !== 'sticker') {
      ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(b.title.slice(0, 42), bx + 12, by + 24);
    }

    const bodyText = b.type === 'sticker' ? `${b.title || ''} ${b.content || ''}`.trim() : b.content || '';
    if (bodyText) {
      ctx.font = b.type === 'sticker' ? 'bold 28px system-ui, sans-serif' : '15px system-ui, -apple-system, sans-serif';
      const lines = wrapTextLines(ctx, bodyText, bw - 24);
      let ly = b.title && b.type !== 'sticker' ? by + 48 : by + 28;
      for (const line of lines) {
        if (ly > by + bh - 12) break;
        ctx.fillText(line, bx + 12, ly);
        ly += b.type === 'sticker' ? 32 : 21;
      }
    }
    ctx.restore();
  }
}

export interface ExportPagePdfOptions {
  title: string;
  subtitle?: string;
  template: PaperTemplate;
  text: string;
  blocks: CanvasBlock[];
  strokes: Stroke[];
  isCorkboard?: boolean;
  boardBgColor?: string;
  fileName?: string;
}

export function exportPageToPdf(opts: ExportPagePdfOptions): void {
  const isLandscape = !!opts.isCorkboard;
  const W = isLandscape ? 1754 : 1240;
  const H = isLandscape ? 1240 : 1754;
  const margin = 56;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  // Outer clean background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Header
  ctx.fillStyle = '#1D1B18';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.title || 'Página', margin, 82);

  if (opts.subtitle) {
    ctx.fillStyle = '#6A635A';
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(opts.subtitle, margin, 114);
  }

  ctx.strokeStyle = '#C9C2B6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, 132);
  ctx.lineTo(W - margin, 132);
  ctx.stroke();

  // Sheet rect
  const sx = margin;
  const sy = 152;
  const sw = W - margin * 2;
  const sh = H - sy - margin - 26;

  ctx.fillStyle = opts.isCorkboard ? opts.boardBgColor || '#6F262F' : '#FAF9F5';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = opts.isCorkboard ? '#3F181D' : '#BDB6AA';
  ctx.lineWidth = opts.isCorkboard ? 6 : 2;
  ctx.strokeRect(sx, sy, sw, sh);

  if (!opts.isCorkboard) {
    drawTemplateBg(ctx, opts.template, sx, sy, sw, sh);
  }

  // Typed text
  if (opts.text && opts.text.trim()) {
    ctx.save();
    if (opts.isCorkboard) {
      // Render corkboard notepad card
      const nx = sx + 32;
      const ny = sy + 32;
      const nw = Math.min(480, sw * 0.34);
      const nh = Math.min(620, sh * 0.65);
      ctx.fillStyle = '#FAF4E4';
      ctx.strokeStyle = '#C8B48A';
      ctx.lineWidth = 2;
      ctx.fillRect(nx, ny, nw, nh);
      ctx.strokeRect(nx, ny, nw, nh);
      ctx.fillStyle = '#7A6244';
      ctx.font = '700 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('APUNTES EN PIZARRA', nx + 20, ny + 32);
      ctx.fillStyle = '#221E19';
      ctx.font = '20px system-ui, -apple-system, sans-serif';
      const lines = wrapTextLines(ctx, opts.text, nw - 40);
      let ly = ny + 68;
      for (const line of lines) {
        if (ly > ny + nh - 24) break;
        ctx.fillText(line, nx + 20, ly);
        ly += 30;
      }
    } else {
      ctx.fillStyle = '#1E1B18';
      ctx.font = '23px system-ui, -apple-system, sans-serif';
      const lineStep = opts.template === 'ruled' ? 44 : 36;
      const padX = opts.template === 'cornell' ? sw * 0.27 : 38;
      const lines = wrapTextLines(ctx, opts.text, sw - padX - 38);
      let ly = sy + lineStep - 8;
      for (const line of lines) {
        if (ly > sy + sh - 24) break;
        ctx.fillText(line, sx + padX, ly);
        ly += lineStep;
      }
    }
    ctx.restore();
  }

  // Blocks / sticky notes
  drawBlocksLayer(ctx, opts.blocks, sx, sy, sw, sh);

  // Pencil / ink strokes
  drawStrokesLayer(ctx, opts.strokes, sx, sy, sw, sh);

  // Subtle footer
  ctx.fillStyle = '#857E74';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Vela · Agenda y cuaderno privado', margin, H - 24);

  const imgData = canvas.toDataURL('image/jpeg', 0.92);
  const doc = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pdfW = doc.internal.pageSize.getWidth();
  const pdfH = doc.internal.pageSize.getHeight();
  doc.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  doc.save(sanitizeFileName(opts.fileName || opts.title || 'vela-pagina'));
}

export interface ExportWeeklyPdfOptions {
  headingRange: string;
  weekNumber: number;
  days: { label: string; dateNum: number; reminders: Reminder[] }[];
  notes: string;
  strokes: Stroke[];
  fileName?: string;
}

export function exportWeeklyToPdf(opts: ExportWeeklyPdfOptions): void {
  const W = 1754;
  const H = 1240;
  const margin = 50;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1D1B18';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.headingRange, margin, 74);
  ctx.fillStyle = '#6A635A';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Semana ${opts.weekNumber} · Planificador semanal`, margin, 104);

  const gx = margin;
  const gy = 132;
  const gw = W - margin * 2;
  const gh = H - gy - margin - 26;
  const colW = gw / 4;
  const rowH = gh / 2;

  ctx.strokeStyle = '#C2BBB0';
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#FAF9F5';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeRect(gx, gy, gw, gh);

  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = gx + col * colW;
    const cy = gy + row * rowH;
    ctx.strokeRect(cx, cy, colW, rowH);

    if (i < opts.days.length) {
      const d = opts.days[i];
      ctx.fillStyle = '#1E1B18';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${d.dateNum}  ${d.label}`, cx + 18, cy + 36);
      ctx.strokeStyle = '#DDD7CC';
      ctx.beginPath();
      ctx.moveTo(cx + 16, cy + 50);
      ctx.lineTo(cx + colW - 16, cy + 50);
      ctx.stroke();

      ctx.font = '16px system-ui, -apple-system, sans-serif';
      let ly = cy + 80;
      for (const r of d.reminders.slice(0, 12)) {
        ctx.fillStyle = r.completed ? '#8A8379' : '#26211B';
        const prefix = r.completed ? '☑ ' : '☐ ';
        const line = `${prefix}${r.dueTime ? `${r.dueTime} ` : ''}${r.title}`;
        const wrapped = wrapTextLines(ctx, line, colW - 36);
        for (const wl of wrapped) {
          if (ly > cy + rowH - 18) break;
          ctx.fillText(wl, cx + 18, ly);
          ly += 24;
        }
      }
      ctx.strokeStyle = '#C2BBB0';
    } else {
      ctx.fillStyle = '#1E1B18';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Notas de la semana', cx + 18, cy + 36);
      ctx.fillStyle = '#26211B';
      ctx.font = '17px system-ui, -apple-system, sans-serif';
      const lines = wrapTextLines(ctx, opts.notes || '', colW - 36);
      let ly = cy + 74;
      for (const line of lines) {
        if (ly > cy + rowH - 18) break;
        ctx.fillText(line, cx + 18, ly);
        ly += 26;
      }
    }
  }

  drawStrokesLayer(ctx, opts.strokes, gx, gy, gw, gh);

  ctx.fillStyle = '#857E74';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Vela · Agenda y cuaderno privado', margin, H - 22);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.addImage(
    canvas.toDataURL('image/jpeg', 0.92),
    'JPEG',
    0,
    0,
    doc.internal.pageSize.getWidth(),
    doc.internal.pageSize.getHeight(),
    undefined,
    'FAST'
  );
  doc.save(sanitizeFileName(opts.fileName || `vela-semana-${opts.weekNumber}`));
}

export interface ExportMonthlyPdfOptions {
  monthLabel: string;
  weekdays: string[];
  cells: { dateNum: number; inMonth: boolean; reminders: Reminder[] }[];
  notes: string;
  strokes: Stroke[];
  fileName?: string;
}

export function exportMonthlyToPdf(opts: ExportMonthlyPdfOptions): void {
  const W = 1754;
  const H = 1240;
  const margin = 50;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1D1B18';
  ctx.font = '700 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.monthLabel, margin, 74);

  const gx = margin;
  const gy = 104;
  const gw = W - margin * 2;
  const headerH = 42;
  const notesH = opts.notes.trim() ? 150 : 0;
  const gh = H - gy - margin - 26 - notesH;
  const rows = Math.ceil(opts.cells.length / 7);
  const colW = gw / 7;
  const rowH = (gh - headerH) / Math.max(1, rows);

  // Weekday headers
  ctx.fillStyle = '#ECE9E2';
  ctx.fillRect(gx, gy, gw, headerH);
  ctx.strokeStyle = '#C2BBB0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gx, gy, gw, headerH);
  ctx.fillStyle = '#4B453D';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  for (let c = 0; c < 7; c++) {
    ctx.fillText(opts.weekdays[c] || '', gx + c * colW + 14, gy + 27);
  }

  for (let i = 0; i < opts.cells.length; i++) {
    const cell = opts.cells[i];
    const col = i % 7;
    const row = Math.floor(i / 7);
    const cx = gx + col * colW;
    const cy = gy + headerH + row * rowH;

    ctx.fillStyle = cell.inMonth ? '#FAF9F5' : '#F2F0EB';
    ctx.fillRect(cx, cy, colW, rowH);
    ctx.strokeStyle = '#CBC5BA';
    ctx.strokeRect(cx, cy, colW, rowH);

    ctx.fillStyle = cell.inMonth ? '#1E1B18' : '#9B948A';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(cell.dateNum), cx + 12, cy + 26);

    ctx.font = '13px system-ui, -apple-system, sans-serif';
    let ly = cy + 48;
    for (const r of cell.reminders.slice(0, 4)) {
      if (ly > cy + rowH - 12) break;
      ctx.fillStyle = r.completed ? '#8E887F' : '#2C2620';
      const label = `${r.dueTime ? `${r.dueTime} ` : ''}${r.title}`.slice(0, 26);
      ctx.fillText(label, cx + 10, ly);
      ly += 18;
    }
  }

  if (notesH > 0) {
    const ny = gy + gh + 16;
    ctx.fillStyle = '#FAF9F5';
    ctx.strokeStyle = '#C2BBB0';
    ctx.fillRect(gx, ny, gw, notesH - 16);
    ctx.strokeRect(gx, ny, gw, notesH - 16);
    ctx.fillStyle = '#554E45';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('NOTAS DEL MES', gx + 16, ny + 26);
    ctx.fillStyle = '#1E1B18';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    const lines = wrapTextLines(ctx, opts.notes, gw - 32);
    let ly = ny + 52;
    for (const line of lines) {
      if (ly > ny + notesH - 26) break;
      ctx.fillText(line, gx + 16, ly);
      ly += 24;
    }
  }

  drawStrokesLayer(ctx, opts.strokes, gx, gy, gw, gh);

  ctx.fillStyle = '#857E74';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Vela · Agenda y cuaderno privado', margin, H - 22);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.addImage(
    canvas.toDataURL('image/jpeg', 0.92),
    'JPEG',
    0,
    0,
    doc.internal.pageSize.getWidth(),
    doc.internal.pageSize.getHeight(),
    undefined,
    'FAST'
  );
  doc.save(sanitizeFileName(opts.fileName || `vela-${opts.monthLabel}`));
}
