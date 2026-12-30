export type VintagePaletteId =
  | 'horizon-dark'
  | 'aurora-teal'
  | 'cuantico-indigo'
  | 'titanio-solar'
  | 'cristal-artico'
  | 'prisma-coral'
  | 'vino-intenso'
  | 'esmeralda-profundo'
  | 'indigo-noche'
  | 'ciruela-real'
  | 'petroleo-oscuro'
  | 'terracota-profunda'
  | 'cacao-oscuro'
  | 'carbon-mate'
  | 'eink'
  | 'minimal'
  | 'nordico'
  | 'salvia'
  | 'obsidiana'
  | 'coral'
  | 'archivo'
  | 'burdeos'
  | 'olivo'
  | 'marina'
  | 'rosa-antiguo'
  | 'terracota';

export type WallpaperId =
  | 'eink-paper'
  | 'dot-matrix'
  | 'blueprint'
  | 'lino'
  | 'pergamino'
  | 'cuaderno'
  | 'rayado-clasico'
  | 'cuero'
  | 'marmol'
  | 'rayas-finas'
  | 'limpio';

export type BorderStyleId =
  | 'none'
  | 'eink-bezel'
  | 'minimal-frame'
  | 'thin'
  | 'double'
  | 'corners'
  | 'stitched'
  | 'thick';

export type FontChoiceId =
  | 'inter'
  | 'dm-sans'
  | 'plus-jakarta'
  | 'manrope'
  | 'space-grotesk'
  | 'jetbrains-mono'
  | 'caveat'
  | 'playfair';

export type BoardStyleId =
  | 'dots'
  | 'grid'
  | 'blueprint'
  | 'aurora'
  | 'solid'
  | 'cork';

export interface DesignPreferences {
  paletteId: VintagePaletteId;
  customAccent: string | null;
  customBg: string | null;
  customText: string | null;
  customPaper: string | null;
  customBoardBg?: string | null;
  boardStyle?: BoardStyleId;
  syncedTheme?: 'light' | 'dark' | null;
  wallpaperId: WallpaperId;
  borderStyle: BorderStyleId;
  paperFont: 'serif' | 'sans';
  fontId: FontChoiceId;
}

export interface PaletteTokens {
  surfaceCanvas: string;
  surfaceSidebar: string;
  surfacePanel: string;
  surfaceSubtle: string;
  borderHairline: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  sage: string;
  boardBg: string;
  boardBorder: string;
  boardInk: string;
}

export interface VintagePaletteDef {
  id: VintagePaletteId;
  group: 'futurista' | 'intenso' | 'moderno' | 'vintage';
  label: string;
  subtitle: string;
  swatch: [string, string, string];
  light: PaletteTokens;
  dark: PaletteTokens;
}

export interface FontOptionDef {
  id: FontChoiceId;
  label: string;
  subtitle: string;
  family: string;
  sample: string;
}

export const FONT_OPTIONS: FontOptionDef[] = [
  {
    id: 'inter',
    label: 'Inter',
    subtitle: 'Moderna y muy nítida',
    family: "'Inter', system-ui, -apple-system, sans-serif",
    sample: 'Claridad para tus ideas diarias.',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    subtitle: 'Geométrica suave y actual',
    family: "'DM Sans', 'Inter', system-ui, sans-serif",
    sample: 'Equilibrio visual en cada hoja.',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    subtitle: 'Editorial contemporánea',
    family: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
    sample: 'Elegancia moderna para planificar.',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    subtitle: 'Minimalista y redondeada',
    family: "'Manrope', 'Inter', system-ui, sans-serif",
    sample: 'Orden y calma en tus proyectos.',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    subtitle: 'Creativa y con carácter',
    family: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    sample: 'Un toque distinto y vanguardista.',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    subtitle: 'Estilo máquina / precisión',
    family: "'JetBrains Mono', ui-monospace, monospace",
    sample: '09:00 · Revisión semanal.',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    subtitle: 'Manuscrita natural',
    family: "'Caveat', cursive",
    sample: 'Notas escritas a mano con calidez.',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    subtitle: 'Revista clásica y refinada',
    family: "'Playfair Display', Georgia, serif",
    sample: 'Estilo editorial de colección.',
  },
];

export const SUGGESTED_BG_COLORS = [
  { hex: '#83313A', label: 'Vino intenso' },
  { hex: '#5D232B', label: 'Burdeos oscuro' },
  { hex: '#1A4D3E', label: 'Esmeralda' },
  { hex: '#1D3557', label: 'Azul medianoche' },
  { hex: '#4A2348', label: 'Ciruela real' },
  { hex: '#16424B', label: 'Verde petróleo' },
  { hex: '#7C3A2D', label: 'Terracota oscura' },
  { hex: '#3C2820', label: 'Cacao' },
  { hex: '#1F2428', label: 'Carbón' },
  { hex: '#ECECE7', label: 'Papel E-Ink' },
  { hex: '#F3ECE0', label: 'Pergamino' },
  { hex: '#FFFFFF', label: 'Blanco puro' },
];

export const SUGGESTED_TEXT_COLORS = [
  { hex: '#FFFFFF', label: 'Blanco puro' },
  { hex: '#F7F3EA', label: 'Marfil suave' },
  { hex: '#E8EEF2', label: 'Perla fría' },
  { hex: '#F3D5A5', label: 'Oro arena' },
  { hex: '#F5D0FE', label: 'Lila claro' },
  { hex: '#111111', label: 'Negro tinta' },
  { hex: '#2A211B', label: 'Espresso' },
  { hex: '#1D3557', label: 'Azul tinta' },
];

export const SUGGESTED_PAPER_COLORS = [
  { hex: '#FFFFFF', label: 'Blanco puro' },
  { hex: '#F5F5F1', label: 'Papel E-Ink' },
  { hex: '#FAF6EE', label: 'Crema marfil' },
  { hex: '#F3E8D2', label: 'Pergamino cálido' },
  { hex: '#FAEEF0', label: 'Rosa palo' },
  { hex: '#EEF3EE', label: 'Salvia suave' },
  { hex: '#EEF4FA', label: 'Cielo hielo' },
  { hex: '#F3EFFA', label: 'Lavanda niebla' },
  { hex: '#742A32', label: 'Vino intenso' },
  { hex: '#1A4D3E', label: 'Esmeralda oscuro' },
  { hex: '#1D3557', label: 'Azul noche' },
  { hex: '#232629', label: 'Pizarra oscura' },
];

export const SUGGESTED_BOARD_COLORS = [
  { hex: '#0D1422', label: 'Obsidiana' },
  { hex: '#141923', label: 'Noche pizarra' },
  { hex: '#16111D', label: 'Ciruela espacial' },
  { hex: '#0A1A21', label: 'Petróleo oscuro' },
  { hex: '#1E1E1C', label: 'Grafito mate' },
  { hex: '#2B2435', label: 'Amatista oscura' },
  { hex: '#1A3A32', label: 'Bosque profundo' },
  { hex: '#4A3523', label: 'Nogal oscuro' },
  { hex: '#E6EEF8', label: 'Hielo claro' },
  { hex: '#E8E8E2', label: 'Papel E-Ink' },
  { hex: '#F3ECE0', label: 'Arena clara' },
  { hex: '#C9A679', label: 'Corcho clásico' },
];

export const BOARD_STYLES: { id: BoardStyleId; label: string; description: string }[] = [
  { id: 'dots', label: 'Puntos espaciales', description: 'Matriz sutil futurista' },
  { id: 'grid', label: 'Cuadrícula técnica', description: 'Guía precisa para notas' },
  { id: 'blueprint', label: 'Plano digital', description: 'Estilo arquitecto moderno' },
  { id: 'aurora', label: 'Aurora suave', description: 'Gradiente atmosférico' },
  { id: 'solid', label: 'Liso uniforme', description: 'Color sólido limpio' },
  { id: 'cork', label: 'Corcho clásico', description: 'Textura cálida punteada' },
];

function makeRichTokens(
  canvas: string,
  sidebar: string,
  panel: string,
  subtle: string,
  border: string,
  accent: string,
  accentHover: string,
  sage: string,
  boardBg: string,
  boardBorder: string
): PaletteTokens {
  return {
    surfaceCanvas: canvas,
    surfaceSidebar: sidebar,
    surfacePanel: panel,
    surfaceSubtle: subtle,
    borderHairline: border,
    textPrimary: '#FFFFFF',
    textSecondary: '#F2ECEC',
    textMuted: '#DCCBCB',
    accent,
    accentHover,
    sage,
    boardBg,
    boardBorder,
    boardInk: '#FFFFFF',
  };
}

const VINO_TOKENS = makeRichTokens(
  '#83313A',
  '#63222A',
  '#742A32',
  '#943B45',
  '#AB5963',
  '#F2C6B6',
  '#FBE0D6',
  '#B8E0C2',
  '#6F262F',
  '#4A171E'
);

const ESMERALDA_TOKENS = makeRichTokens(
  '#1A4D3E',
  '#12372C',
  '#1E5746',
  '#266854',
  '#4A8573',
  '#A7F3D0',
  '#CCFBF1',
  '#86EFAC',
  '#164235',
  '#0C2A21'
);

const INDIGO_TOKENS = makeRichTokens(
  '#1D3557',
  '#14253D',
  '#223E66',
  '#2B4B7A',
  '#52719C',
  '#93C5FD',
  '#BFDBFE',
  '#7DD3FC',
  '#182D4A',
  '#0E1B2E'
);

const CIRUELA_TOKENS = makeRichTokens(
  '#4A2348',
  '#351833',
  '#542952',
  '#643261',
  '#8B5B88',
  '#F5D0FE',
  '#FAE8FF',
  '#A7F3D0',
  '#3E1D3C',
  '#261024'
);

const PETROLEO_TOKENS = makeRichTokens(
  '#16424B',
  '#0F2F36',
  '#1A4E59',
  '#225E6B',
  '#4A8491',
  '#99F6E4',
  '#CCFBF1',
  '#BAE6FD',
  '#123840',
  '#0A2227'
);

const TERRACOTA_DEEP_TOKENS = makeRichTokens(
  '#7C3A2D',
  '#5B281F',
  '#874134',
  '#9B4D3E',
  '#B87466',
  '#FDE68A',
  '#FEF3C7',
  '#BBF7D0',
  '#6B3025',
  '#471D15'
);

const CACAO_TOKENS = makeRichTokens(
  '#3C2820',
  '#2B1C16',
  '#463026',
  '#573B2F',
  '#7A5E50',
  '#F3D5A5',
  '#FAE7C5',
  '#B6D7B2',
  '#33211A',
  '#20140F'
);

const CARBON_TOKENS = makeRichTokens(
  '#1F2428',
  '#161A1D',
  '#262C31',
  '#31383F',
  '#545F69',
  '#FDBA74',
  '#FED7AA',
  '#86EFAC',
  '#191D21',
  '#0F1215'
);

export const VINTAGE_PALETTES: VintagePaletteDef[] = [
  // ---- Futuristas & Espaciales ----
  {
    id: 'horizon-dark',
    group: 'futurista',
    label: 'Obsidiana Glacial',
    subtitle: 'Pizarra espacial y celeste hielo',
    swatch: ['#0A0F1A', '#F1F5F9', '#38BDF8'],
    light: {
      surfaceCanvas: '#F2F6FC',
      surfaceSidebar: '#E8EFF9',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#E2EAF5',
      borderHairline: '#CBD7E8',
      textPrimary: '#0B1220',
      textSecondary: '#2B3A52',
      textMuted: '#5C6E8A',
      accent: '#0284C7',
      accentHover: '#0369A1',
      sage: '#0D9488',
      boardBg: '#E6EEF8',
      boardBorder: '#B8C9DF',
      boardInk: '#0B1220',
    },
    dark: {
      surfaceCanvas: '#0A0F1A',
      surfaceSidebar: '#070B14',
      surfacePanel: '#111827',
      surfaceSubtle: '#1A2438',
      borderHairline: '#25334D',
      textPrimary: '#F1F5F9',
      textSecondary: '#CBD5E1',
      textMuted: '#7C90B0',
      accent: '#38BDF8',
      accentHover: '#7DD3FC',
      sage: '#2DD4BF',
      boardBg: '#0D1422',
      boardBorder: '#1E2D45',
      boardInk: '#F1F5F9',
    },
  },
  {
    id: 'aurora-teal',
    group: 'futurista',
    label: 'Aurora Boreal',
    subtitle: 'Abisal profundo y turquesa vivo',
    swatch: ['#07161B', '#ECFEFF', '#2DD4BF'],
    light: {
      surfaceCanvas: '#EFFAFA',
      surfaceSidebar: '#E1F2F2',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#DCEDED',
      borderHairline: '#BDD7D7',
      textPrimary: '#0B2427',
      textSecondary: '#22474B',
      textMuted: '#4D7377',
      accent: '#0D9488',
      accentHover: '#0F766E',
      sage: '#0284C7',
      boardBg: '#E2F3F2',
      boardBorder: '#A9CFD0',
      boardInk: '#0B2427',
    },
    dark: {
      surfaceCanvas: '#071419',
      surfaceSidebar: '#050E12',
      surfacePanel: '#0D1F26',
      surfaceSubtle: '#152E38',
      borderHairline: '#214552',
      textPrimary: '#ECFDFB',
      textSecondary: '#B8E0DE',
      textMuted: '#6D9E9F',
      accent: '#2DD4BF',
      accentHover: '#5EEAD4',
      sage: '#38BDF8',
      boardBg: '#0A1A21',
      boardBorder: '#1B3A45',
      boardInk: '#ECFDFB',
    },
  },
  {
    id: 'cuantico-indigo',
    group: 'futurista',
    label: 'Índigo Cuántico',
    subtitle: 'Espacio oscuro y violeta eléctrico',
    swatch: ['#0D0E1F', '#F5F3FF', '#818CF8'],
    light: {
      surfaceCanvas: '#F4F4FC',
      surfaceSidebar: '#E9E9F8',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#E3E4F5',
      borderHairline: '#C7C9E6',
      textPrimary: '#13142E',
      textSecondary: '#34365C',
      textMuted: '#63668E',
      accent: '#4F46E5',
      accentHover: '#4338CA',
      sage: '#0891B2',
      boardBg: '#E9EAF7',
      boardBorder: '#BFC2E3',
      boardInk: '#13142E',
    },
    dark: {
      surfaceCanvas: '#0D0E1F',
      surfaceSidebar: '#080915',
      surfacePanel: '#14162E',
      surfaceSubtle: '#1F2242',
      borderHairline: '#2F335E',
      textPrimary: '#F1F2FF',
      textSecondary: '#CBD0F0',
      textMuted: '#7E84B8',
      accent: '#818CF8',
      accentHover: '#A5B4FC',
      sage: '#22D3EE',
      boardBg: '#101226',
      boardBorder: '#272B52',
      boardInk: '#F1F2FF',
    },
  },
  {
    id: 'titanio-solar',
    group: 'futurista',
    label: 'Titanio Solar',
    subtitle: 'Grafito anodizado y ámbar técnico',
    swatch: ['#111318', '#F8FAFC', '#FBBF24'],
    light: {
      surfaceCanvas: '#F6F6F7',
      surfaceSidebar: '#ECECEE',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#E5E7EB',
      borderHairline: '#D1D5DB',
      textPrimary: '#111827',
      textSecondary: '#374151',
      textMuted: '#6B7280',
      accent: '#D97706',
      accentHover: '#B45309',
      sage: '#0D9488',
      boardBg: '#ECEEF0',
      boardBorder: '#CBD0D6',
      boardInk: '#111827',
    },
    dark: {
      surfaceCanvas: '#0F1115',
      surfaceSidebar: '#0A0B0E',
      surfacePanel: '#171A21',
      surfaceSubtle: '#222630',
      borderHairline: '#333845',
      textPrimary: '#F4F5F7',
      textSecondary: '#D1D5DB',
      textMuted: '#8B92A1',
      accent: '#FBBF24',
      accentHover: '#FCD34D',
      sage: '#2DD4BF',
      boardBg: '#13161C',
      boardBorder: '#2B303C',
      boardInk: '#F4F5F7',
    },
  },
  {
    id: 'cristal-artico',
    group: 'futurista',
    label: 'Cristal Ártico',
    subtitle: 'Blanco luminoso y azul eléctrico',
    swatch: ['#FFFFFF', '#EBF3FF', '#2563EB'],
    light: {
      surfaceCanvas: '#F5F8FD',
      surfaceSidebar: '#EAF1FB',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#E1EAF7',
      borderHairline: '#C9D8EE',
      textPrimary: '#0A1628',
      textSecondary: '#2C4160',
      textMuted: '#5B7396',
      accent: '#2563EB',
      accentHover: '#1D4ED8',
      sage: '#0EA5E9',
      boardBg: '#EBF2FC',
      boardBorder: '#BDD0EA',
      boardInk: '#0A1628',
    },
    dark: {
      surfaceCanvas: '#0B1221',
      surfaceSidebar: '#070C17',
      surfacePanel: '#111B30',
      surfaceSubtle: '#1A2742',
      borderHairline: '#283A5E',
      textPrimary: '#F0F6FF',
      textSecondary: '#C8DAF2',
      textMuted: '#7B95B8',
      accent: '#60A5FA',
      accentHover: '#93C5FD',
      sage: '#38BDF8',
      boardBg: '#0E172A',
      boardBorder: '#223354',
      boardInk: '#F0F6FF',
    },
  },
  {
    id: 'prisma-coral',
    group: 'futurista',
    label: 'Prisma Coral',
    subtitle: 'Ónix satinado y coral luminoso',
    swatch: ['#130E18', '#FFF1F2', '#FB7185'],
    light: {
      surfaceCanvas: '#FAF5F7',
      surfaceSidebar: '#F2EAEE',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#EDE2E7',
      borderHairline: '#DBC8D0',
      textPrimary: '#1E1319',
      textSecondary: '#47303B',
      textMuted: '#775B68',
      accent: '#E11D48',
      accentHover: '#BE123C',
      sage: '#0D9488',
      boardBg: '#F4EAEF',
      boardBorder: '#D4BCC7',
      boardInk: '#1E1319',
    },
    dark: {
      surfaceCanvas: '#120E17',
      surfaceSidebar: '#0C0910',
      surfacePanel: '#1B1523',
      surfaceSubtle: '#261E30',
      borderHairline: '#3A2E47',
      textPrimary: '#F8F2F6',
      textSecondary: '#DDD0DA',
      textMuted: '#99879A',
      accent: '#FB7185',
      accentHover: '#FDA4AF',
      sage: '#38BDF8',
      boardBg: '#16111D',
      boardBorder: '#31263D',
      boardInk: '#F8F2F6',
    },
  },

  // ---- Fondos Intensos con Letras Blancas ----
  {
    id: 'vino-intenso',
    group: 'intenso',
    label: 'Vino Intenso',
    subtitle: 'Burdeos profundo con letras blancas',
    swatch: ['#83313A', '#FFFFFF', '#F2C6B6'],
    light: VINO_TOKENS,
    dark: VINO_TOKENS,
  },
  {
    id: 'esmeralda-profundo',
    group: 'intenso',
    label: 'Esmeralda Bosque',
    subtitle: 'Verde profundo con texto blanco',
    swatch: ['#1A4D3E', '#FFFFFF', '#A7F3D0'],
    light: ESMERALDA_TOKENS,
    dark: ESMERALDA_TOKENS,
  },
  {
    id: 'indigo-noche',
    group: 'intenso',
    label: 'Azul Medianoche',
    subtitle: 'Azul intenso con letras blancas',
    swatch: ['#1D3557', '#FFFFFF', '#93C5FD'],
    light: INDIGO_TOKENS,
    dark: INDIGO_TOKENS,
  },
  {
    id: 'ciruela-real',
    group: 'intenso',
    label: 'Ciruela Real',
    subtitle: 'Berengena elegante y blanco puro',
    swatch: ['#4A2348', '#FFFFFF', '#F5D0FE'],
    light: CIRUELA_TOKENS,
    dark: CIRUELA_TOKENS,
  },
  {
    id: 'petroleo-oscuro',
    group: 'intenso',
    label: 'Verde Petróleo',
    subtitle: 'Océano profundo y blanco nítido',
    swatch: ['#16424B', '#FFFFFF', '#99F6E4'],
    light: PETROLEO_TOKENS,
    dark: PETROLEO_TOKENS,
  },
  {
    id: 'terracota-profunda',
    group: 'intenso',
    label: 'Arcilla Intensa',
    subtitle: 'Terracota cálida y texto blanco',
    swatch: ['#7C3A2D', '#FFFFFF', '#FDE68A'],
    light: TERRACOTA_DEEP_TOKENS,
    dark: TERRACOTA_DEEP_TOKENS,
  },
  {
    id: 'cacao-oscuro',
    group: 'intenso',
    label: 'Cacao & Oro',
    subtitle: 'Chocolate oscuro y letras blancas',
    swatch: ['#3C2820', '#FFFFFF', '#F3D5A5'],
    light: CACAO_TOKENS,
    dark: CACAO_TOKENS,
  },
  {
    id: 'carbon-mate',
    group: 'intenso',
    label: 'Carbón Mate',
    subtitle: 'Pizarra oscura y acento ámbar',
    swatch: ['#1F2428', '#FFFFFF', '#FDBA74'],
    light: CARBON_TOKENS,
    dark: CARBON_TOKENS,
  },

  // ---- Tinta Electrónica y Estilos Modernos ----
  {
    id: 'eink',
    group: 'moderno',
    label: 'Tinta Electrónica (E-Ink)',
    subtitle: 'Mate tipo reMarkable / Kindle Scribe',
    swatch: ['#111111', '#F0F0EC', '#404040'],
    light: {
      surfaceCanvas: '#ECECE7',
      surfaceSidebar: '#E2E2DC',
      surfacePanel: '#F5F5F1',
      surfaceSubtle: '#E6E6E0',
      borderHairline: '#9A9A92',
      textPrimary: '#111111',
      textSecondary: '#2C2C2A',
      textMuted: '#585852',
      accent: '#181818',
      accentHover: '#353533',
      sage: '#3E4A40',
      boardBg: '#E6E6E0',
      boardBorder: '#232321',
      boardInk: '#111111',
    },
    dark: {
      surfaceCanvas: '#151514',
      surfaceSidebar: '#0E0E0D',
      surfacePanel: '#1C1C1A',
      surfaceSubtle: '#262623',
      borderHairline: '#55554F',
      textPrimary: '#F0F0EB',
      textSecondary: '#D4D4CE',
      textMuted: '#999990',
      accent: '#E2E2DB',
      accentHover: '#FFFFFF',
      sage: '#A8B5A8',
      boardBg: '#1E1E1C',
      boardBorder: '#6E6E66',
      boardInk: '#F0F0EB',
    },
  },
  {
    id: 'minimal',
    group: 'moderno',
    label: 'Estudio Suizo',
    subtitle: 'Blanco galería y azul cobalto',
    swatch: ['#0F172A', '#FAFAFC', '#2563EB'],
    light: {
      surfaceCanvas: '#F4F5F7',
      surfaceSidebar: '#EBEDF2',
      surfacePanel: '#FFFFFF',
      surfaceSubtle: '#EEF0F4',
      borderHairline: '#D1D5DB',
      textPrimary: '#0F172A',
      textSecondary: '#334155',
      textMuted: '#64748B',
      accent: '#2563EB',
      accentHover: '#1D4ED8',
      sage: '#0F766E',
      boardBg: '#E9EDF2',
      boardBorder: '#94A3B8',
      boardInk: '#0F172A',
    },
    dark: {
      surfaceCanvas: '#0E1117',
      surfaceSidebar: '#090C11',
      surfacePanel: '#161B24',
      surfaceSubtle: '#1E2532',
      borderHairline: '#2D3748',
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textMuted: '#8B9BB0',
      accent: '#60A5FA',
      accentHover: '#93C5FD',
      sage: '#2DD4BF',
      boardBg: '#141923',
      boardBorder: '#334155',
      boardInk: '#F8FAFC',
    },
  },
  {
    id: 'nordico',
    group: 'moderno',
    label: 'Brisa Nórdica',
    subtitle: 'Hielo suave, pizarra y verde agua',
    swatch: ['#15232E', '#F2F6F8', '#0D9488'],
    light: {
      surfaceCanvas: '#EEF3F6',
      surfaceSidebar: '#E3EBF0',
      surfacePanel: '#FBFDFE',
      surfaceSubtle: '#E6EEF2',
      borderHairline: '#C0D0DA',
      textPrimary: '#13222E',
      textSecondary: '#31495A',
      textMuted: '#5B7486',
      accent: '#0F766E',
      accentHover: '#0B5E58',
      sage: '#0D9488',
      boardBg: '#D8E5EC',
      boardBorder: '#5B7486',
      boardInk: '#13222E',
    },
    dark: {
      surfaceCanvas: '#0F181E',
      surfaceSidebar: '#0A1116',
      surfacePanel: '#16232C',
      surfaceSubtle: '#1F303B',
      borderHairline: '#304757',
      textPrimary: '#ECF4F8',
      textSecondary: '#C2D5E0',
      textMuted: '#829DAD',
      accent: '#2DD4BF',
      accentHover: '#5EEAD4',
      sage: '#38BDF8',
      boardBg: '#142029',
      boardBorder: '#304757',
      boardInk: '#ECF4F8',
    },
  },
  {
    id: 'salvia',
    group: 'moderno',
    label: 'Japandi Salvia',
    subtitle: 'Piedra calma y musgo minimalista',
    swatch: ['#1B2620', '#F1F4F0', '#4A785F'],
    light: {
      surfaceCanvas: '#F0F3EE',
      surfaceSidebar: '#E5EAE2',
      surfacePanel: '#F9FBF8',
      surfaceSubtle: '#E8EDE6',
      borderHairline: '#C3CFC0',
      textPrimary: '#1C2620',
      textSecondary: '#3A4D42',
      textMuted: '#63786B',
      accent: '#3F6B54',
      accentHover: '#315442',
      sage: '#4A785F',
      boardBg: '#DCE3D8',
      boardBorder: '#5B6E60',
      boardInk: '#1C2620',
    },
    dark: {
      surfaceCanvas: '#131915',
      surfaceSidebar: '#0E1310',
      surfacePanel: '#1B231E',
      surfaceSubtle: '#242F28',
      borderHairline: '#37483D',
      textPrimary: '#ECF2ED',
      textSecondary: '#C6D4C9',
      textMuted: '#8CA191',
      accent: '#78B392',
      accentHover: '#96C9AC',
      sage: '#8EC4A4',
      boardBg: '#18211B',
      boardBorder: '#37483D',
      boardInk: '#ECF2ED',
    },
  },
  {
    id: 'obsidiana',
    group: 'moderno',
    label: 'Estudio Violeta',
    subtitle: 'Moderno grafito con acento lavanda',
    swatch: ['#151226', '#F4F2FB', '#7C3AED'],
    light: {
      surfaceCanvas: '#F3F1FA',
      surfaceSidebar: '#EAE6F6',
      surfacePanel: '#FCFBFF',
      surfaceSubtle: '#ECE8F8',
      borderHairline: '#CCC4E4',
      textPrimary: '#1A1530',
      textSecondary: '#413863',
      textMuted: '#6C628F',
      accent: '#6D28D9',
      accentHover: '#5B21B6',
      sage: '#0F766E',
      boardBg: '#E3DDF5',
      boardBorder: '#7C6FA6',
      boardInk: '#1A1530',
    },
    dark: {
      surfaceCanvas: '#12101C',
      surfaceSidebar: '#0C0B14',
      surfacePanel: '#1B182A',
      surfaceSubtle: '#25213A',
      borderHairline: '#3B3459',
      textPrimary: '#F3F0FF',
      textSecondary: '#D2C9F0',
      textMuted: '#968CB8',
      accent: '#A78BFA',
      accentHover: '#C4B5FD',
      sage: '#5EEAD4',
      boardBg: '#181526',
      boardBorder: '#433B66',
      boardInk: '#F3F0FF',
    },
  },
  {
    id: 'coral',
    group: 'moderno',
    label: 'Estudio Coral',
    subtitle: 'Alabastro fresco y coral contemporáneo',
    swatch: ['#231715', '#FCF7F5', '#D15A47'],
    light: {
      surfaceCanvas: '#FAF3F0',
      surfaceSidebar: '#F2E7E2',
      surfacePanel: '#FFFDFC',
      surfaceSubtle: '#F5EAE5',
      borderHairline: '#DEC7BE',
      textPrimary: '#241815',
      textSecondary: '#543D37',
      textMuted: '#83675F',
      accent: '#C24D3A',
      accentHover: '#A33E2E',
      sage: '#3E705D',
      boardBg: '#F0DDD6',
      boardBorder: '#A36C60',
      boardInk: '#241815',
    },
    dark: {
      surfaceCanvas: '#1B1412',
      surfaceSidebar: '#140E0D',
      surfacePanel: '#261C19',
      surfaceSubtle: '#322521',
      borderHairline: '#4F3B35',
      textPrimary: '#FAF0EC',
      textSecondary: '#E3CFC7',
      textMuted: '#AD9288',
      accent: '#F08370',
      accentHover: '#F59F90',
      sage: '#78B39B',
      boardBg: '#241A17',
      boardBorder: '#5B4038',
      boardInk: '#FAF0EC',
    },
  },

  // ---- Colección Vintage ----
  {
    id: 'archivo',
    group: 'vintage',
    label: 'Archivo Sepia',
    subtitle: 'Nogal, pergamino y latón',
    swatch: ['#1E1915', '#F4EDE2', '#B5894C'],
    light: {
      surfaceCanvas: '#F3ECE0',
      surfaceSidebar: '#E9DFCE',
      surfacePanel: '#FAF6EE',
      surfaceSubtle: '#ECE3D3',
      borderHairline: '#C8B89E',
      textPrimary: '#2A211B',
      textSecondary: '#544439',
      textMuted: '#7A6857',
      accent: '#8C622B',
      accentHover: '#704D20',
      sage: '#526B4F',
      boardBg: '#C9A679',
      boardBorder: '#7C5835',
      boardInk: '#2A211B',
    },
    dark: {
      surfaceCanvas: '#1B1613',
      surfaceSidebar: '#14100E',
      surfacePanel: '#251E19',
      surfaceSubtle: '#302721',
      borderHairline: '#4A3C31',
      textPrimary: '#F5EDE0',
      textSecondary: '#DFD2BF',
      textMuted: '#A89882',
      accent: '#C99B5E',
      accentHover: '#DBB074',
      sage: '#8FA885',
      boardBg: '#4A3523',
      boardBorder: '#2D1E13',
      boardInk: '#F5EDE0',
    },
  },
  {
    id: 'burdeos',
    group: 'vintage',
    label: 'Biblioteca Burdeos',
    subtitle: 'Vino antiguo y crema cálida',
    swatch: ['#231517', '#F5EFE7', '#9E4B56'],
    light: {
      surfaceCanvas: '#F4EDE6',
      surfaceSidebar: '#EAE0D7',
      surfacePanel: '#FBF7F2',
      surfaceSubtle: '#EFE6DD',
      borderHairline: '#CEBCB0',
      textPrimary: '#2B1B1D',
      textSecondary: '#56393D',
      textMuted: '#7D5F63',
      accent: '#7D303A',
      accentHover: '#61222A',
      sage: '#4F6953',
      boardBg: '#B5898E',
      boardBorder: '#6D353C',
      boardInk: '#2B1B1D',
    },
    dark: {
      surfaceCanvas: '#1C1315',
      surfaceSidebar: '#150E10',
      surfacePanel: '#271B1E',
      surfaceSubtle: '#332327',
      borderHairline: '#52383D',
      textPrimary: '#F5ECE8',
      textSecondary: '#DECFC9',
      textMuted: '#A99296',
      accent: '#BD6973',
      accentHover: '#D1808A',
      sage: '#8AA38B',
      boardBg: '#3D2226',
      boardBorder: '#251316',
      boardInk: '#F5ECE8',
    },
  },
  {
    id: 'olivo',
    group: 'vintage',
    label: 'Botánica Olivo',
    subtitle: 'Lino crudo y verde salvia',
    swatch: ['#171C17', '#F1EFE7', '#6E8562'],
    light: {
      surfaceCanvas: '#F0EDE3',
      surfaceSidebar: '#E5E1D4',
      surfacePanel: '#F8F6F0',
      surfaceSubtle: '#E8E4D8',
      borderHairline: '#BFC2B2',
      textPrimary: '#22271F',
      textSecondary: '#444E40',
      textMuted: '#687361',
      accent: '#4F6644',
      accentHover: '#3D5034',
      sage: '#4F6644',
      boardBg: '#A9B29A',
      boardBorder: '#4F5E45',
      boardInk: '#22271F',
    },
    dark: {
      surfaceCanvas: '#151914',
      surfaceSidebar: '#10130F',
      surfacePanel: '#1E241C',
      surfaceSubtle: '#283025',
      borderHairline: '#3D4A39',
      textPrimary: '#EEF0E7',
      textSecondary: '#D3D9C9',
      textMuted: '#99A38F',
      accent: '#8FA87F',
      accentHover: '#A3BC93',
      sage: '#8FA87F',
      boardBg: '#2B3527',
      boardBorder: '#1A2117',
      boardInk: '#EEF0E7',
    },
  },
  {
    id: 'marina',
    group: 'vintage',
    label: 'Tinta Marina',
    subtitle: 'Azul prusiano y papel algodón',
    swatch: ['#131820', '#EEF0F2', '#5B7C9C'],
    light: {
      surfaceCanvas: '#ECEEEB',
      surfaceSidebar: '#E0E4E7',
      surfacePanel: '#F8F9F7',
      surfaceSubtle: '#E3E7E9',
      borderHairline: '#B8C1C8',
      textPrimary: '#1D242C',
      textSecondary: '#3C4A58',
      textMuted: '#606F7E',
      accent: '#395573',
      accentHover: '#2B425B',
      sage: '#506B5A',
      boardBg: '#9BAEC0',
      boardBorder: '#395573',
      boardInk: '#1D242C',
    },
    dark: {
      surfaceCanvas: '#12171E',
      surfaceSidebar: '#0D1117',
      surfacePanel: '#1B222C',
      surfaceSubtle: '#242D3B',
      borderHairline: '#384659',
      textPrimary: '#ECEFF3',
      textSecondary: '#CFD6DF',
      textMuted: '#8F9CAA',
      accent: '#7FA1C3',
      accentHover: '#96B5D4',
      sage: '#85A694',
      boardBg: '#1F2C3B',
      boardBorder: '#111A24',
      boardInk: '#ECEFF3',
    },
  },
  {
    id: 'rosa-antiguo',
    group: 'vintage',
    label: 'Rosa Antiguo',
    subtitle: 'Malva empolvado y cacao suave',
    swatch: ['#201819', '#F4EEEA', '#A8747A'],
    light: {
      surfaceCanvas: '#F3ECE8',
      surfaceSidebar: '#E9DFDA',
      surfacePanel: '#FAF5F2',
      surfaceSubtle: '#EDE3DD',
      borderHairline: '#CEB9B2',
      textPrimary: '#2D2122',
      textSecondary: '#584244',
      textMuted: '#826A6C',
      accent: '#8D585E',
      accentHover: '#704348',
      sage: '#586E59',
      boardBg: '#C8AEB0',
      boardBorder: '#7D5156',
      boardInk: '#2D2122',
    },
    dark: {
      surfaceCanvas: '#1C1516',
      surfaceSidebar: '#150F10',
      surfacePanel: '#261D1E',
      surfaceSubtle: '#322628',
      borderHairline: '#4F3C3F',
      textPrimary: '#F4ECE9',
      textSecondary: '#DFD0CB',
      textMuted: '#AA9592',
      accent: '#C9959B',
      accentHover: '#DAA9AF',
      sage: '#90A890',
      boardBg: '#3A282B',
      boardBorder: '#241719',
      boardInk: '#F4ECE9',
    },
  },
  {
    id: 'terracota',
    group: 'vintage',
    label: 'Cuaderno Terracota',
    subtitle: 'Arcilla tostada y arena cálida',
    swatch: ['#201712', '#F4ECE2', '#B56E4B'],
    light: {
      surfaceCanvas: '#F3EAE0',
      surfaceSidebar: '#E8DCCE',
      surfacePanel: '#FAF4EC',
      surfaceSubtle: '#ECDFD0',
      borderHairline: '#CCB59D',
      textPrimary: '#2B1E17',
      textSecondary: '#573F32',
      textMuted: '#806554',
      accent: '#9A5232',
      accentHover: '#7C4026',
      sage: '#576C4F',
      boardBg: '#C99C81',
      boardBorder: '#7D482E',
      boardInk: '#2B1E17',
    },
    dark: {
      surfaceCanvas: '#1B1410',
      surfaceSidebar: '#140F0C',
      surfacePanel: '#261C17',
      surfaceSubtle: '#33261F',
      borderHairline: '#523D32',
      textPrimary: '#F5ECE2',
      textSecondary: '#DFCEBC',
      textMuted: '#AA937F',
      accent: '#D18966',
      accentHover: '#E09D7B',
      sage: '#8FA684',
      boardBg: '#3B281E',
      boardBorder: '#241812',
      boardInk: '#F5ECE2',
    },
  },
];

export interface WallpaperDef {
  id: WallpaperId;
  label: string;
  description: string;
  size?: string;
  previewStyle: {
    light: string;
    dark: string;
  };
}

export const WALLPAPERS: WallpaperDef[] = [
  {
    id: 'eink-paper',
    label: 'Grano E-Ink',
    description: 'Textura mate de tableta digital',
    size: '18px 18px',
    previewStyle: {
      light:
        'radial-gradient(rgba(20, 20, 18, 0.055) 0.7px, transparent 0.7px), radial-gradient(rgba(255, 255, 255, 0.35) 0.7px, transparent 0.7px)',
      dark:
        'radial-gradient(rgba(255, 255, 255, 0.045) 0.7px, transparent 0.7px), radial-gradient(rgba(0, 0, 0, 0.25) 0.7px, transparent 0.7px)',
    },
  },
  {
    id: 'dot-matrix',
    label: 'Matriz de Puntos',
    description: 'Estilo minimalista de notas',
    size: '22px 22px',
    previewStyle: {
      light: 'radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)',
      dark: 'radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
    },
  },
  {
    id: 'blueprint',
    label: 'Plano Arquitectónico',
    description: 'Cuadrícula técnica precisa',
    size: '24px 24px',
    previewStyle: {
      light:
        'linear-gradient(to right, rgba(255, 255, 255, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
      dark:
        'linear-gradient(to right, rgba(255, 255, 255, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.07) 1px, transparent 1px)',
    },
  },
  {
    id: 'pergamino',
    label: 'Papel Antiguo',
    description: 'Textura cálida con viñeta suave',
    previewStyle: {
      light:
        'radial-gradient(ellipse at 18% 12%, rgba(255, 255, 255, 0.12), transparent 52%), radial-gradient(ellipse at 85% 90%, rgba(0, 0, 0, 0.14), transparent 50%)',
      dark:
        'radial-gradient(ellipse at 20% 10%, rgba(255, 255, 255, 0.1), transparent 52%), radial-gradient(ellipse at 82% 88%, rgba(0, 0, 0, 0.22), transparent 50%)',
    },
  },
  {
    id: 'lino',
    label: 'Lino Natural',
    description: 'Trama cruzada sutil de tela',
    previewStyle: {
      light:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.03) 0px, rgba(0,0,0,0.03) 1px, transparent 1px, transparent 4px)',
      dark:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
    },
  },
  {
    id: 'cuaderno',
    label: 'Malla Editorial',
    description: 'Cuadrícula fina de imprenta',
    size: '26px 26px',
    previewStyle: {
      light:
        'linear-gradient(to right, rgba(128,128,128,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,128,128,0.12) 1px, transparent 1px)',
      dark:
        'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
    },
  },
  {
    id: 'rayado-clasico',
    label: 'Líneas de Archivo',
    description: 'Pauta horizontal serena',
    previewStyle: {
      light: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(128,128,128,0.14) 28px)',
      dark: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(255,255,255,0.08) 28px)',
    },
  },
  {
    id: 'cuero',
    label: 'Profundidad Mate',
    description: 'Viñeta radial elegante',
    previewStyle: {
      light: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.14), rgba(0,0,0,0.18) 100%)',
      dark: 'radial-gradient(circle at 50% 40%, rgba(255,255,255,0.06), rgba(0,0,0,0.34) 100%)',
    },
  },
  {
    id: 'marmol',
    label: 'Mármol Velado',
    description: 'Vetas suaves y atemporales',
    previewStyle: {
      light:
        'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 38%, rgba(0,0,0,0.09) 60%, transparent 82%)',
      dark:
        'linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 38%, rgba(0,0,0,0.14) 62%, transparent 85%)',
    },
  },
  {
    id: 'rayas-finas',
    label: 'Rayas de Librería',
    description: 'Papelería clásica vertical',
    previewStyle: {
      light: 'repeating-linear-gradient(90deg, transparent 0px, transparent 23px, rgba(128,128,128,0.12) 24px)',
      dark: 'repeating-linear-gradient(90deg, transparent 0px, transparent 23px, rgba(255,255,255,0.06) 24px)',
    },
  },
  {
    id: 'limpio',
    label: 'Liso Minimal',
    description: 'Color sólido sin textura',
    previewStyle: {
      light: 'none',
      dark: 'none',
    },
  },
];

export interface BorderStyleDef {
  id: BorderStyleId;
  label: string;
  description: string;
}

export const BORDER_STYLES: BorderStyleDef[] = [
  { id: 'eink-bezel', label: 'Marco tableta E-Ink', description: 'Bisel mate de lectura digital' },
  { id: 'minimal-frame', label: 'Borde moderno', description: 'Línea limpia con acento superior' },
  { id: 'double', label: 'Marco doble editorial', description: 'Clásico de libro encuadernado' },
  { id: 'thin', label: 'Línea fina', description: 'Discreto y limpio' },
  { id: 'corners', label: 'Esquinas de archivo', description: 'Escuadras tipográficas' },
  { id: 'stitched', label: 'Costura sutil', description: 'Pespunte delicado' },
  { id: 'thick', label: 'Contorno marcado', description: 'Borde con presencia' },
  { id: 'none', label: 'Sin borde', description: 'Lienzo abierto minimalista' },
];

export const DEFAULT_DESIGN: DesignPreferences = {
  paletteId: 'horizon-dark',
  customAccent: null,
  customBg: null,
  customText: null,
  customPaper: null,
  customBoardBg: null,
  boardStyle: 'dots',
  syncedTheme: 'dark',
  wallpaperId: 'dot-matrix',
  borderStyle: 'minimal-frame',
  paperFont: 'sans',
  fontId: 'space-grotesk',
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(131, 49, 58, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function darkenHex(hex: string, amount = 0.16): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function lightenHex(hex: string, amount = 0.12): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function isDarkColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 145;
}
