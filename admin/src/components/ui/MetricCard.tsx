'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ADMIN_CARD_CLASS, ADMIN_TONE_STYLES, type AdminTone } from '@/lib/adminTheme';

interface MetricCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: AdminTone;
  detail?: string;
  className?: string;
}

export function MetricCard({ label, value, icon: Icon, tone = 'indigo', detail, className = '' }: MetricCardProps) {
  const toneStyles = ADMIN_TONE_STYLES[tone];

  return (
    <div className={`${ADMIN_CARD_CLASS} group relative overflow-hidden p-4 sm:p-5 transition hover:-translate-y-0.5 hover:border-slate-500 ${className}`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${toneStyles.gradient} opacity-0 transition-opacity duration-500 group-hover:opacity-100`} />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[10px] sm:text-xs uppercase tracking-[0.24em] font-semibold text-slate-500">{label}</p>
          <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">{value}</p>
          {detail ? <p className="text-xs sm:text-sm text-slate-400">{detail}</p> : null}
        </div>
        <Icon className={`h-10 w-10 shrink-0 ${toneStyles.icon}`} aria-hidden />
      </div>
    </div>
  );
}
