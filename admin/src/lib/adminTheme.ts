export type AdminTone = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export const ADMIN_PANEL_CLASS = 'rounded-2xl border border-zinc-200 bg-white shadow-sm';
export const ADMIN_CARD_CLASS = 'rounded-2xl border border-zinc-200 bg-white shadow-sm hover:shadow-md transition-all';
export const ADMIN_FIELD_CLASS = 'w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10';
export const ADMIN_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-black shadow-sm';
export const ADMIN_MUTED_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-200 hover:text-zinc-900';
export const ADMIN_TITLE_CLASS = 'text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900';
export const ADMIN_SUBTITLE_CLASS = 'max-w-3xl text-sm sm:text-base leading-6 text-zinc-500';
export const ADMIN_LABEL_CLASS = 'text-[10px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-zinc-400';

export const ADMIN_TONE_STYLES: Record<AdminTone, { gradient: string; icon: string }> = {
  indigo: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  cyan: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  emerald: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  amber: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  rose: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  violet: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
  slate: {
    gradient: 'from-zinc-100/80 via-zinc-50 to-transparent',
    icon: 'text-zinc-800',
  },
};
