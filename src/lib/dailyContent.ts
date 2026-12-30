import { AgendaPage, CanvasBlock } from '../types';

export const INLINE_CHECKLIST_META = 'inline-daily-checklist';
export const INLINE_PULSE_META = 'inline-daily-pulse';

export interface DailyChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyPulseData {
  priorities: string[];
  mood: string; // '' | 'calma' | 'enfoque' | 'energia' | 'feliz' | 'baja'
}

export function isInlineDailyBlock(block: CanvasBlock): boolean {
  return block.meta === INLINE_CHECKLIST_META || block.meta === INLINE_PULSE_META;
}

export function parseChecklistItems(rawContent: string): DailyChecklistItem[] {
  if (!rawContent) return [];
  const lines = rawContent.split('\n');
  const out: DailyChecklistItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const isDone = /^\[x\]\s*/i.test(line);
    const text = line.replace(/^\[(x| )\]\s*/i, '');
    out.push({ id: `item-${i}`, text, done: isDone });
  }
  return out;
}

export function serializeChecklistItems(items: DailyChecklistItem[]): string {
  return items
    .map((it) => `${it.done ? '[x]' : '[ ]'} ${it.text}`)
    .join('\n');
}

export function parseDailyPulse(rawContent: string): DailyPulseData {
  if (!rawContent) return { priorities: ['', '', ''], mood: '' };
  try {
    const parsed = JSON.parse(rawContent) as Partial<DailyPulseData>;
    const priorities = Array.isArray(parsed.priorities)
      ? [
          String(parsed.priorities[0] || ''),
          String(parsed.priorities[1] || ''),
          String(parsed.priorities[2] || ''),
        ]
      : ['', '', ''];
    return {
      priorities,
      mood: typeof parsed.mood === 'string' ? parsed.mood : '',
    };
  } catch {
    return { priorities: ['', '', ''], mood: '' };
  }
}

export interface DaySummaryData {
  dailyPages: AgendaPage[];
  writtenText: string;
  writtenSnippet: string;
  checklistBlock: CanvasBlock | null;
  checklistItems: DailyChecklistItem[];
  checklistDone: number;
  checklistTotal: number;
  pulseBlock: CanvasBlock | null;
  pulse: DailyPulseData;
  floatingBlocks: CanvasBlock[];
  hasAnyContent: boolean;
}

export function getDaySummary(
  dateKey: string,
  pages: AgendaPage[],
  blocks: CanvasBlock[]
): DaySummaryData {
  const dailyPageId = `day-${dateKey}`;
  const dailyPages = pages
    .filter((p) => p.kind === 'daily' && p.dateKey === dateKey)
    .sort((a, b) => a.id.localeCompare(b.id));

  const combinedText = dailyPages
    .map((p) => (p.contentText || '').trim())
    .filter(Boolean)
    .join('\n');

  const writtenSnippet = combinedText
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

  const dayPageIds = new Set([dailyPageId, ...dailyPages.map((p) => p.id)]);
  const dayBlocks = blocks.filter((b) => dayPageIds.has(b.pageId));

  const checklistBlock =
    dayBlocks.find((b) => b.meta === INLINE_CHECKLIST_META && b.pageId === dailyPageId) ||
    dayBlocks.find((b) => b.meta === INLINE_CHECKLIST_META) ||
    null;

  const pulseBlock =
    dayBlocks.find((b) => b.meta === INLINE_PULSE_META && b.pageId === dailyPageId) ||
    dayBlocks.find((b) => b.meta === INLINE_PULSE_META) ||
    null;

  const floatingBlocks = dayBlocks.filter((b) => !isInlineDailyBlock(b));

  const checklistItems = checklistBlock ? parseChecklistItems(checklistBlock.content) : [];
  const checklistDone = checklistItems.filter((i) => i.done).length;
  const checklistTotal = checklistItems.length;
  const pulse = pulseBlock ? parseDailyPulse(pulseBlock.content) : { priorities: ['', '', ''], mood: '' };

  const hasAnyContent =
    combinedText.length > 0 ||
    checklistTotal > 0 ||
    floatingBlocks.length > 0 ||
    pulse.priorities.some((p) => p.trim().length > 0) ||
    !!pulse.mood;

  return {
    dailyPages,
    writtenText: combinedText,
    writtenSnippet,
    checklistBlock,
    checklistItems,
    checklistDone,
    checklistTotal,
    pulseBlock,
    pulse,
    floatingBlocks,
    hasAnyContent,
  };
}
