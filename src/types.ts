export type ThemeMode = 'light' | 'dark' | 'system';

export type PaperTemplate =
  | 'blank'
  | 'dots'
  | 'ruled'
  | 'grid'
  | 'cornell'
  | 'schedule'
  | 'meeting'
  | 'wellness'
  | 'checklist'
  | 'minutes'
  | 'attendance'
  | 'project_plan'
  | 'client_follow'
  | 'weekly_report'
  | 'inventory_orders'
  | 'expenses';

export type PageKind = 'daily' | 'weekly' | 'monthly' | 'note';

export type FolderKind = 'work' | 'personal' | 'custom';

export type StrokeTool = 'pen' | 'fineliner' | 'calligraphy' | 'brush' | 'highlighter' | 'eraser';

export type CanvasMode = 'pointer' | 'text' | StrokeTool;

export type BlockType = 'note' | 'checklist' | 'image' | 'link' | 'sticker';

export type ReminderPriority = 'low' | 'medium' | 'high';

export type ReminderCategory = 'work' | 'personal' | 'health' | 'finance' | 'general';

export type ReminderRepeat = 'none' | 'daily' | 'weekly' | 'monthly';

export type ActiveView = 'board' | 'daily' | 'weekly' | 'monthly' | 'notebook' | 'reminders' | 'search' | 'templates';

export interface FolderStyle {
  coverBg?: string | null; // Custom notebook card background
  paperBg?: string | null; // Custom interior paper background color
  template?: PaperTemplate; // Default interior line style
  fontId?: string | null; // Optional notebook font override
  borderStyle?: string | null; // Optional decorative border override
  icon?: string; // Lucide icon key
  description?: string; // Short subtitle
}

export interface DayClipboard {
  sourceDateKey: string;
  text: string;
  checklistItems: { text: string; done: boolean }[];
  reminders: {
    title: string;
    notes: string;
    dueTime: string;
    priority: ReminderPriority;
    category: ReminderCategory;
  }[];
  blocks: Omit<CanvasBlock, 'id' | 'ownerId' | 'pageId' | 'dateKey' | 'createdAt' | 'updatedAt'>[];
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  theme: ThemeMode;
  defaultTemplate: PaperTemplate;
  pencilOnlyDefault: boolean;
  seeded: boolean;
  designJson?: string;
  updatedAt?: unknown;
}

export interface Folder {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  kind: FolderKind;
  order: number;
  styleJson?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function parseFolderStyle(styleJson?: string): FolderStyle {
  if (!styleJson) return {};
  try {
    const parsed = JSON.parse(styleJson) as FolderStyle;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export interface AgendaPage {
  id: string;
  ownerId: string;
  title: string;
  folderId: string;
  kind: PageKind;
  dateKey: string;
  template: PaperTemplate;
  tags: string[];
  contentText: string;
  pinned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  p: number; // pressure 0.1..1
}

export interface Stroke {
  id: string;
  ownerId: string;
  pageId: string;
  tool: StrokeTool;
  color: string; // 'auto' or hex string
  width: number;
  opacity: number;
  points: string; // compact "x,y,p;x,y,p;..."
  createdAt?: unknown;
}

export interface CanvasBlock {
  id: string;
  ownerId: string;
  pageId: string;
  dateKey: string;
  type: BlockType;
  x: number; // % 0..100
  y: number; // % 0..100
  w: number; // % 4..100
  h: number; // % 4..100
  zIndex: number;
  rotation: number;
  color: string;
  title: string;
  content: string;
  meta: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Reminder {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:MM or ''
  priority: ReminderPriority;
  category: ReminderCategory;
  repeat: ReminderRepeat;
  completed: boolean;
  tags: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomTemplate {
  id: string;
  ownerId: string;
  name: string;
  baseStyle: PaperTemplate;
  sectionsText: string;
  accentColor: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const LIMITS = {
  idMax: 128,
  folderNameMax: 60,
  pageTitleMax: 160,
  contentTextMax: 10000,
  strokePointsMax: 40000,
  blockTitleMax: 200,
  blockContentMax: 250000,
  blockMetaMax: 2000,
  reminderTitleMax: 200,
  reminderNotesMax: 1000,
  templateNameMax: 80,
  templateSectionsMax: 3000,
  designJsonMax: 4000,
  folderStyleJsonMax: 2000,
  maxTags: 10,
} as const;

export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function makeSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}-${ts}-${rand}`;
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

/**
 * Encodes stroke points with an optional source canvas aspect ratio header
 * ("a:1.3333|x,y,p;...") so iPad strokes keep exact 1:1 proportions on PC.
 */
export function encodeStrokePoints(pts: StrokePoint[], aspect?: number): string {
  const body = pts
    .map((pt) => `${Math.round(pt.x * 100000) / 100000},${Math.round(pt.y * 100000) / 100000},${Math.round(pt.p * 1000) / 1000}`)
    .join(';');
  if (aspect && Number.isFinite(aspect) && aspect > 0.1 && aspect < 20) {
    return `a:${Math.round(aspect * 10000) / 10000}|${body}`;
  }
  return body;
}

export function decodeStrokeData(encoded: string): { points: StrokePoint[]; aspect: number | null } {
  if (!encoded) return { points: [], aspect: null };
  let aspect: number | null = null;
  let body = encoded;
  if (encoded.startsWith('a:')) {
    const sepIdx = encoded.indexOf('|');
    if (sepIdx > 2) {
      const parsedAspect = parseFloat(encoded.slice(2, sepIdx));
      if (Number.isFinite(parsedAspect) && parsedAspect > 0.1 && parsedAspect < 20) {
        aspect = parsedAspect;
      }
      body = encoded.slice(sepIdx + 1);
    }
  }
  const pairs = body.split(';');
  const out: StrokePoint[] = [];
  for (let i = 0; i < pairs.length; i++) {
    const parts = pairs[i].split(',');
    if (parts.length < 2) continue;
    const x = parseFloat(parts[0]);
    const y = parseFloat(parts[1]);
    const p = parts.length >= 3 ? parseFloat(parts[2]) : 0.5;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      out.push({ x, y, p: Number.isFinite(p) ? Math.min(1, Math.max(0.1, p)) : 0.5 });
    }
  }
  return { points: out, aspect };
}

export function decodeStrokePoints(encoded: string): StrokePoint[] {
  return decodeStrokeData(encoded).points;
}
