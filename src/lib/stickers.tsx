import React from 'react';

export interface StickerDef {
  id: string;
  label: string;
  group: 'botanico' | 'sellos' | 'cintas' | 'vida' | 'fechas' | 'laboral' | 'contexto';
  render: (color?: string) => React.ReactNode;
}

export const STICKERS: StickerDef[] = [
  // Sellos editoriales
  {
    id: 'stamp-urgente',
    label: 'Urgente',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border-[1.5px] border-dashed border-[#A63D4E] bg-[#A63D4E]/10 px-2 py-1">
        <span className="font-display italic font-semibold tracking-wider text-[clamp(12px,2vw,19px)] text-[#A63D4E] dark:text-[#E898A5] uppercase">
          Urgente
        </span>
      </div>
    ),
  },
  {
    id: 'stamp-hecho',
    label: 'Hecho',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-full border-[1.5px] border-[#5D7A66] bg-[#5D7A66]/10 px-2">
        <span className="font-display font-semibold tracking-widest text-[clamp(12px,1.8vw,17px)] text-[#4F6B58] dark:text-[#98B9A2] uppercase">
          Hecho
        </span>
      </div>
    ),
  },
  {
    id: 'stamp-reunion',
    label: 'Reunión',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border border-[#C16B79] bg-[#FAF4F2] dark:bg-[#2A2022] px-2">
        <span className="font-sans font-medium tracking-wide text-[clamp(11px,1.7vw,15px)] text-[#8A4A55] dark:text-[#E3A6B0]">
          Reunión
        </span>
      </div>
    ),
  },
  {
    id: 'stamp-prioridad',
    label: 'Prioridad',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-sm bg-[#231F20] dark:bg-[#F2ECE9] px-2">
        <span className="font-display italic font-semibold text-[clamp(12px,2vw,18px)] text-[#FAF8F6] dark:text-[#1C1819]">
          Prioridad
        </span>
      </div>
    ),
  },
  {
    id: 'stamp-idea',
    label: 'Idea',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md bg-[#F2E6D8] dark:bg-[#332A22] border border-[#D4B89B] px-2">
        <span className="font-display italic font-semibold text-[clamp(13px,2vw,18px)] text-[#7C5A37] dark:text-[#E5CAA8]">
          Idea clave
        </span>
      </div>
    ),
  },
  {
    id: 'stamp-descanso',
    label: 'Descanso',
    group: 'sellos',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-full bg-[#EBF0EC] dark:bg-[#212A24] border border-[#B8C9BC] dark:border-[#496150] px-2">
        <span className="font-display italic text-[clamp(12px,1.9vw,17px)] text-[#4B6352] dark:text-[#A9C4B0]">
          Descanso
        </span>
      </div>
    ),
  },

  // Cintas Washi
  {
    id: 'tape-rose',
    label: 'Cinta rosa',
    group: 'cintas',
    render: () => (
      <svg viewBox="0 0 180 34" className="w-full h-full drop-shadow-sm">
        <path d="M4,4 L174,3 L179,10 L173,19 L178,29 L6,31 L1,22 L7,12 Z" fill="#D9A7AE" fillOpacity="0.72" />
        <line x1="12" y1="17" x2="168" y2="16" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="4 6" />
      </svg>
    ),
  },
  {
    id: 'tape-sage',
    label: 'Cinta salvia',
    group: 'cintas',
    render: () => (
      <svg viewBox="0 0 180 34" className="w-full h-full drop-shadow-sm">
        <path d="M5,3 L176,5 L171,14 L177,28 L4,30 L9,19 L2,9 Z" fill="#A5B7A9" fillOpacity="0.7" />
        <path d="M18,16 Q45,10 72,16 T126,16 T166,15" fill="none" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.2" />
      </svg>
    ),
  },
  {
    id: 'tape-champagne',
    label: 'Cinta arena',
    group: 'cintas',
    render: () => (
      <svg viewBox="0 0 180 34" className="w-full h-full drop-shadow-sm">
        <path d="M3,5 L175,3 L178,13 L172,22 L176,30 L5,29 L1,18 Z" fill="#E3D2BE" fillOpacity="0.78" />
        <circle cx="30" cy="16" r="2" fill="#FFFFFF" fillOpacity="0.55" />
        <circle cx="65" cy="14" r="2" fill="#FFFFFF" fillOpacity="0.55" />
        <circle cx="100" cy="17" r="2" fill="#FFFFFF" fillOpacity="0.55" />
        <circle cx="135" cy="15" r="2" fill="#FFFFFF" fillOpacity="0.55" />
      </svg>
    ),
  },
  {
    id: 'tape-gingham',
    label: 'Cinta vichy',
    group: 'cintas',
    render: () => (
      <svg viewBox="0 0 180 34" className="w-full h-full drop-shadow-sm">
        <defs>
          <pattern id="ginghamP" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="#F2E4E6" fillOpacity="0.82" />
            <rect width="6" height="12" fill="#C4828C" fillOpacity="0.28" />
            <rect width="12" height="6" fill="#C4828C" fillOpacity="0.28" />
          </pattern>
        </defs>
        <path d="M4,3 L176,4 L172,15 L177,29 L5,31 L2,18 Z" fill="url(#ginghamP)" />
      </svg>
    ),
  },

  // Botánicos
  {
    id: 'botanical-branch',
    label: 'Rama eucalipto',
    group: 'botanico',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M22,88 Q46,56 76,16" fill="none" stroke="#6F8676" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="38" cy="64" rx="11" ry="6" transform="rotate(-38 38 64)" fill="#A5B8AA" fillOpacity="0.85" />
        <ellipse cx="52" cy="66" rx="11" ry="6" transform="rotate(24 52 66)" fill="#8CA392" fillOpacity="0.85" />
        <ellipse cx="48" cy="46" rx="11" ry="6" transform="rotate(-34 48 46)" fill="#9EB3A3" fillOpacity="0.85" />
        <ellipse cx="64" cy="46" rx="11" ry="6" transform="rotate(28 64 46)" fill="#B4C6B8" fillOpacity="0.85" />
        <ellipse cx="64" cy="27" rx="9" ry="5" transform="rotate(-30 64 27)" fill="#8CA392" fillOpacity="0.85" />
        <ellipse cx="77" cy="25" rx="8" ry="4.5" transform="rotate(24 77 25)" fill="#A5B8AA" fillOpacity="0.85" />
      </svg>
    ),
  },
  {
    id: 'botanical-flower',
    label: 'Flor minimalista',
    group: 'botanico',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M50,90 Q48,66 50,48" fill="none" stroke="#7A8F7F" strokeWidth="2" strokeLinecap="round" />
        <circle cx="50" cy="30" r="10" fill="#E6C3C8" fillOpacity="0.9" />
        <circle cx="38" cy="39" r="10" fill="#DCAFB6" fillOpacity="0.85" />
        <circle cx="62" cy="39" r="10" fill="#DCAFB6" fillOpacity="0.85" />
        <circle cx="43" cy="50" r="9.5" fill="#E6C3C8" fillOpacity="0.85" />
        <circle cx="57" cy="50" r="9.5" fill="#E6C3C8" fillOpacity="0.85" />
        <circle cx="50" cy="41" r="6" fill="#D4A66A" />
      </svg>
    ),
  },
  {
    id: 'botanical-tulip',
    label: 'Tulipán',
    group: 'botanico',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M50,88 C50,70 49,58 50,46" fill="none" stroke="#6F8676" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M50,74 C36,68 30,54 34,44 C42,50 47,60 50,74 Z" fill="#8DA493" />
        <path d="M50,48 C34,48 30,28 38,20 C44,28 48,30 50,16 C52,30 56,28 62,20 C70,28 66,48 50,48 Z" fill="#C98893" />
      </svg>
    ),
  },
  {
    id: 'botanical-leaf',
    label: 'Hoja trazo fino',
    group: 'botanico',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M26,78 C24,42 46,20 78,20 C78,52 56,74 26,78 Z" fill="#D5DFD7" fillOpacity="0.55" stroke="#6F8676" strokeWidth="2" />
        <path d="M22,82 L70,28" stroke="#6F8676" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M40,62 L40,48 M51,50 L62,50 M50,51 L50,37" stroke="#6F8676" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },

  // Vida diaria y acentos
  {
    id: 'life-heart',
    label: 'Corazón delicado',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M50,82 C20,62 14,38 28,26 C38,18 47,26 50,34 C53,26 62,18 72,26 C86,38 80,62 50,82 Z" fill="#C9828D" fillOpacity="0.88" />
      </svg>
    ),
  },
  {
    id: 'life-moon',
    label: 'Luna creciente',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M64,20 A32,32 0 1,0 82,66 A25,25 0 1,1 64,20 Z" fill="#C7A675" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'life-coffee',
    label: 'Taza de café',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M26,42 H66 V64 C66,75 58,82 46,82 C34,82 26,75 26,64 Z" fill="#E6D7C9" stroke="#8C6E5B" strokeWidth="2.2" />
        <path d="M66,48 H73 C80,48 80,62 73,62 H66" fill="none" stroke="#8C6E5B" strokeWidth="2.2" />
        <path d="M36,34 Q38,27 36,21 M46,32 Q48,25 46,19 M56,34 Q58,27 56,21" fill="none" stroke="#B89B87" strokeWidth="2" strokeLinecap="round" />
        <line x1="20" y1="86" x2="72" y2="86" stroke="#8C6E5B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'life-bow',
    label: 'Lazo',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M48,46 C26,24 12,38 22,52 C30,62 44,54 48,48 Z" fill="#DFAEB5" stroke="#A66570" strokeWidth="1.8" />
        <path d="M52,46 C74,24 88,38 78,52 C70,62 56,54 52,48 Z" fill="#DFAEB5" stroke="#A66570" strokeWidth="1.8" />
        <path d="M48,50 L36,78 M52,50 L64,78" stroke="#A66570" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="50" cy="48" r="6" fill="#C98893" stroke="#A66570" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    id: 'life-star',
    label: 'Estrella norte',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <path d="M50,14 C52,38 62,48 86,50 C62,52 52,62 50,86 C48,62 38,52 14,50 C38,48 48,38 50,14 Z" fill="#C9A86A" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'life-check',
    label: 'Círculo check',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <circle cx="50" cy="50" r="34" fill="#DCE6DF" fillOpacity="0.85" stroke="#5D7A66" strokeWidth="2.4" />
        <path d="M34,51 L45,62 L67,38" fill="none" stroke="#4D6B56" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'life-flag',
    label: 'Bandera foco',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <line x1="28" y1="18" x2="28" y2="86" stroke="#7A5A60" strokeWidth="3" strokeLinecap="round" />
        <path d="M28,22 H74 L62,38 L74,54 H28 Z" fill="#C7828E" fillOpacity="0.9" />
      </svg>
    ),
  },
  {
    id: 'life-pin',
    label: 'Chincheta perla',
    group: 'vida',
    render: () => (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <line x1="50" y1="54" x2="50" y2="86" stroke="#8C7E7B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="38" r="20" fill="#C16B79" />
        <circle cx="43" cy="32" r="6" fill="#F2DCE0" fillOpacity="0.7" />
      </svg>
    ),
  },

  // Fechas importantes
  {
    id: 'date-cumple',
    label: 'Cumpleaños',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex flex-col items-center justify-center rounded-xl border border-[#D48A9E] bg-[#FDF1F4] dark:bg-[#312128] px-2 py-1 gap-0.5">
        <svg viewBox="0 0 36 28" className="w-6 h-5">
          <rect x="6" y="13" width="24" height="12" rx="3" fill="#E39BB0" />
          <path d="M6 16 Q12 20 18 16 T30 16" fill="none" stroke="#FFF8F9" strokeWidth="2" />
          <rect x="16.5" y="6" width="3" height="7" rx="1" fill="#F2C14E" />
          <circle cx="18" cy="4" r="2" fill="#E87A3E" />
        </svg>
        <span className="font-sans font-semibold text-[10px] tracking-wide text-[#9A475E] dark:text-[#F0B8C7] uppercase">
          Cumpleaños
        </span>
      </div>
    ),
  },
  {
    id: 'date-limite',
    label: 'Fecha límite',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex flex-col items-center justify-center rounded-lg border-2 border-[#B83B4A] bg-[#B83B4A] text-white px-2 py-1">
        <span className="text-[8px] font-semibold tracking-widest uppercase opacity-85">Vence</span>
        <span className="font-display font-bold text-[clamp(10px,1.5vw,13px)] uppercase leading-tight">
          Fecha límite
        </span>
      </div>
    ),
  },
  {
    id: 'date-pago',
    label: 'Día de pago',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-md border border-[#8C622B] bg-[#FBF4E6] dark:bg-[#2F281C] px-2">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#8C622B] dark:text-[#E8C587] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M9.5 9.5c0-1 1-1.8 2.5-1.8s2.5.7 2.5 1.7c0 2-5 1.5-5 3.6 0 1 1 1.8 2.5 1.8s2.5-.8 2.5-1.8" strokeLinecap="round" />
        </svg>
        <span className="font-sans font-bold text-[10px] text-[#7A5220] dark:text-[#E8C587] uppercase tracking-wider">
          Pago
        </span>
      </div>
    ),
  },
  {
    id: 'date-cita',
    label: 'Cita / Hora',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-full border border-[#395573] bg-[#EEF3F8] dark:bg-[#1E2733] px-2.5">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#395573] dark:text-[#98B8DC] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#2F4863] dark:text-[#A9C7E8] uppercase">
          Cita
        </span>
      </div>
    ),
  },
  {
    id: 'date-viaje',
    label: 'Viaje',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-lg border border-dashed border-[#0F766E] bg-[#ECF8F6] dark:bg-[#1A2D2B] px-2">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#0F766E] dark:text-[#7CD3CB] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinejoin="round" />
        </svg>
        <span className="font-display italic font-semibold text-[12px] text-[#0F766E] dark:text-[#86DCD4]">
          Viaje
        </span>
      </div>
    ),
  },
  {
    id: 'date-aniversario',
    label: 'Aniversario',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-full border-[1.5px] border-[#C9A86A] bg-[#FCF7ED] dark:bg-[#2F2A1E] px-2">
        <span className="font-display italic font-semibold text-[11px] text-[#8E6A2C] dark:text-[#E8CFA0]">
          ★ Aniversario
        </span>
      </div>
    ),
  },
  {
    id: 'date-feriado',
    label: 'Feriado',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md bg-[#F6EFE2] dark:bg-[#312B20] border border-[#D4A66A] px-2">
        <span className="font-sans font-bold text-[10px] tracking-widest text-[#9C6521] dark:text-[#EBC790] uppercase">
          Feriado
        </span>
      </div>
    ),
  },
  {
    id: 'date-clave',
    label: 'Fecha clave',
    group: 'fechas',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md bg-[#2A211B] dark:bg-[#F5EDE0] px-2">
        <span className="font-sans font-semibold text-[10px] tracking-wider text-[#F5EDE0] dark:text-[#2A211B] uppercase">
          Fecha clave
        </span>
      </div>
    ),
  },

  // Contexto laboral
  {
    id: 'work-entregable',
    label: 'Entregable',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border-[1.5px] border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1D283B] px-2">
        <span className="font-sans font-bold text-[10px] tracking-wider text-[#1D4ED8] dark:text-[#93C5FD] uppercase">
          Entregable
        </span>
      </div>
    ),
  },
  {
    id: 'work-aprobado',
    label: 'Aprobado',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border-2 border-[#3E6B48] bg-[#EBF4ED] dark:bg-[#1D2E21] px-2 -rotate-2">
        <span className="font-display font-bold tracking-widest text-[12px] text-[#2F5938] dark:text-[#9ED3A8] uppercase">
          Aprobado
        </span>
      </div>
    ),
  },
  {
    id: 'work-revision',
    label: 'Por revisar',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border border-dashed border-[#B45309] bg-[#FEF3C7] dark:bg-[#332917] px-2">
        <span className="font-sans font-bold text-[10px] tracking-wide text-[#92400E] dark:text-[#FCD34D] uppercase">
          Por revisar
        </span>
      </div>
    ),
  },
  {
    id: 'work-seguimiento',
    label: 'Seguimiento',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-full border border-[#6D28D9] bg-[#F5F3FF] dark:bg-[#27203A] px-2">
        <span className="font-sans font-semibold text-[10px] text-[#5B21B6] dark:text-[#C4B5FD] uppercase tracking-wide">
          Seguimiento
        </span>
      </div>
    ),
  },
  {
    id: 'work-llamada',
    label: 'Llamada',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-full border border-[#0F766E] bg-[#ECFEFF] dark:bg-[#182C30] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#6EE7B7] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.63 2.63a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.3 1.73.51 2.63.63A2 2 0 0 1 22 16.92z" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#0F766E] dark:text-[#6EE7B7] uppercase">
          Llamar
        </span>
      </div>
    ),
  },
  {
    id: 'work-correo',
    label: 'Enviar correo',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-md border border-[#475569] bg-[#F1F5F9] dark:bg-[#222933] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#475569] dark:text-[#CBD5E1] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#334155] dark:text-[#CBD5E1] uppercase">
          Correo
        </span>
      </div>
    ),
  },
  {
    id: 'work-facturacion',
    label: 'Facturación',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border border-[#7D303A] bg-[#FBF2F3] dark:bg-[#312024] px-2">
        <span className="font-sans font-bold text-[10px] tracking-wider text-[#7D303A] dark:text-[#EBA3AC] uppercase">
          Factura
        </span>
      </div>
    ),
  },
  {
    id: 'work-minuta',
    label: 'Minuta',
    group: 'laboral',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md border border-[#8C622B] bg-[#F8F1E7] dark:bg-[#2F271E] px-2">
        <span className="font-display italic font-semibold text-[12px] text-[#6F4C1E] dark:text-[#E5C597]">
          Minuta
        </span>
      </div>
    ),
  },

  // Contextos
  {
    id: 'ctx-oficina',
    label: 'En oficina',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-lg bg-[#E9EEF4] dark:bg-[#202731] border border-[#94A3B8] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#334155] dark:text-[#CBD5E1] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="3" width="16" height="18" rx="1" />
          <path d="M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-4h4v4" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#334155] dark:text-[#E2E8F0]">
          Oficina
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-remoto',
    label: 'Remoto / Casa',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-lg bg-[#EEF4EE] dark:bg-[#212B22] border border-[#6C8C6E] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#4A6B4D] dark:text-[#A9C9AB] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 10v10h14V10" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#4A6B4D] dark:text-[#B8D6BA]">
          En casa
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-terreno',
    label: 'En terreno',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-lg bg-[#FBF1E6] dark:bg-[#31261B] border border-[#B56E4B] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#9C522E] dark:text-[#E6AF8F] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#9C522E] dark:text-[#E6AF8F]">
          Terreno
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-equipo',
    label: 'Con equipo',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-lg bg-[#F4EFF8] dark:bg-[#2A2332] border border-[#8B6BA8] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#684A85] dark:text-[#CDB4E3] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" />
          <circle cx="17" cy="9" r="2.2" />
          <path d="M16 14.2c2.2.3 4 1.9 4 4.3" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#684A85] dark:text-[#D9C6EB]">
          Equipo
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-enfoque',
    label: 'Solo enfoque',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-full bg-[#2A211B] dark:bg-[#F5EDE0] px-2.5">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#C99B5E] shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#F5EDE0] dark:text-[#2A211B]">
          Foco
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-importante',
    label: 'Muy importante',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center rounded-md bg-[#FFF04D] border border-[#C9B300] px-2">
        <span className="font-sans font-extrabold text-[10px] tracking-wider text-[#222222] uppercase">
          ¡Importante!
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-energia',
    label: 'Alta energía',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-full bg-[#FFF4D6] dark:bg-[#332B19] border border-[#E5A93B] px-2">
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24] shrink-0" fill="currentColor">
          <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
        </svg>
        <span className="font-sans font-semibold text-[10px] text-[#B45309] dark:text-[#FCD34D]">
          Priorizar
        </span>
      </div>
    ),
  },
  {
    id: 'ctx-posponer',
    label: 'Posponer',
    group: 'contexto',
    render: () => (
      <div className="w-full h-full flex items-center justify-center gap-1 rounded-md border border-dashed border-[#64748B] bg-[#F8FAFC] dark:bg-[#1E242D] px-2">
        <span className="font-sans font-semibold text-[10px] text-[#475569] dark:text-[#CBD5E1] uppercase">
          Mañana →
        </span>
      </div>
    ),
  },
];

export function renderStickerById(id: string): React.ReactNode {
  const found = STICKERS.find((s) => s.id === id);
  if (!found) {
    return (
      <div className="w-full h-full flex items-center justify-center border border-[#C16B79] rounded-md text-xs text-[#C16B79]">
        Sticker
      </div>
    );
  }
  return found.render();
}
