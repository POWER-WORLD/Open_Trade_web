'use client';

import { ReactNode } from 'react';
import { AlertTriangle, BellRing, CircleAlert, ShieldAlert } from 'lucide-react';
import { operationalToneStyles, type OperationalTone } from '@/lib/deliveryAdmin';

interface OperationalAlertCardProps {
  title: string;
  message: string;
  tone?: OperationalTone;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
  meta?: string;
  className?: string;
}

export function OperationalAlertCard({
  title,
  message,
  tone = 'amber',
  actionLabel,
  onAction,
  icon,
  meta,
  className = '',
}: OperationalAlertCardProps) {
  const style = operationalToneStyles[tone];
  const Icon = tone === 'rose' ? ShieldAlert : tone === 'blue' ? BellRing : tone === 'emerald' ? CircleAlert : AlertTriangle;

  return (
    <section className={`rounded-2xl border ${style.border} ${style.shell} p-5 ${className}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.border} ${style.icon}`}>
          {icon || <Icon className="h-4.5 w-4.5" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`text-sm font-semibold ${style.title}`}>{title}</h3>
            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}>
              {tone}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-200/90">{message}</p>
          {meta ? <p className="mt-2 text-xs text-slate-400">{meta}</p> : null}
          {actionLabel && onAction ? (
            <button type="button" onClick={onAction} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
              {actionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
