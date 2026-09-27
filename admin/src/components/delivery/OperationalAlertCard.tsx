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
  const Icon = tone === 'rose' ? ShieldAlert : tone === 'blue' ? BellRing : tone === 'emerald' ? CircleAlert : AlertTriangle;

  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 text-zinc-900">
          {icon || <Icon className="h-4.5 w-4.5" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
            <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
              {tone}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-zinc-700">{message}</p>
          {meta ? <p className="mt-2 text-xs text-zinc-400">{meta}</p> : null}
          {actionLabel && onAction ? (
            <button type="button" onClick={onAction} className="mt-3.5 inline-flex items-center gap-2 rounded-xl border border-zinc-900 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 cursor-pointer">
              {actionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
