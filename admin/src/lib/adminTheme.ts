export type AdminTone = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export const ADMIN_PANEL_CLASS = 'rounded-2xl border border-slate-700/60 bg-slate-900/70 backdrop-blur-xl shadow-2xl';
export const ADMIN_CARD_CLASS = 'rounded-2xl border border-slate-700/60 bg-slate-900/60 backdrop-blur-md shadow-lg';
export const ADMIN_FIELD_CLASS = 'w-full rounded-xl border border-slate-700/60 bg-slate-900/75 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-500/30';
export const ADMIN_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/75 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800';
export const ADMIN_MUTED_ACTION_CLASS = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white';
export const ADMIN_TITLE_CLASS = 'text-3xl sm:text-4xl font-semibold tracking-tight text-white';
export const ADMIN_SUBTITLE_CLASS = 'max-w-3xl text-sm sm:text-base leading-6 text-slate-400';
export const ADMIN_LABEL_CLASS = 'text-[10px] sm:text-xs uppercase tracking-[0.24em] text-slate-500';

export const ADMIN_TONE_STYLES: Record<AdminTone, { gradient: string; icon: string }> = {
  indigo: {
    gradient: 'from-indigo-500/20 via-indigo-500/10 to-transparent',
    icon: 'text-indigo-300',
  },
  cyan: {
    gradient: 'from-cyan-500/20 via-cyan-500/10 to-transparent',
    icon: 'text-cyan-300',
  },
  emerald: {
    gradient: 'from-emerald-500/20 via-emerald-500/10 to-transparent',
    icon: 'text-emerald-300',
  },
  amber: {
    gradient: 'from-amber-500/20 via-amber-500/10 to-transparent',
    icon: 'text-amber-300',
  },
  rose: {
    gradient: 'from-rose-500/20 via-rose-500/10 to-transparent',
    icon: 'text-rose-300',
  },
  violet: {
    gradient: 'from-violet-500/20 via-violet-500/10 to-transparent',
    icon: 'text-violet-300',
  },
  slate: {
    gradient: 'from-slate-500/20 via-slate-500/10 to-transparent',
    icon: 'text-slate-300',
  },
};
