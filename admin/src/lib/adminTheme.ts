export type AdminTone = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export const ADMIN_PANEL_CLASS = 'rounded-2xl border border-zinc-200 bg-white shadow-xs';
export const ADMIN_CARD_CLASS = 'rounded-2xl border border-zinc-200 bg-white shadow-xs hover:border-zinc-300 transition-all';
export const ADMIN_FIELD_CLASS = 'w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10';
export const ADMIN_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-black active:scale-[0.98] shadow-xs cursor-pointer';
export const ADMIN_MUTED_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.98] cursor-pointer';
export const ADMIN_TITLE_CLASS = 'text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900';
export const ADMIN_SUBTITLE_CLASS = 'max-w-3xl text-sm sm:text-base leading-6 text-zinc-500';
export const ADMIN_LABEL_CLASS = 'text-[10px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-zinc-400';

export const ADMIN_TONE_STYLES: Record<AdminTone, { gradient: string; icon: string }> = {
  indigo: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  cyan: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  emerald: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  amber: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  rose: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  violet: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
  slate: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-900',
  },
};

