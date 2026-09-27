'use client';

import { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { type OperationalTone } from '@/lib/deliveryAdmin';

interface OperationalStatusCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  tone?: OperationalTone;
  description?: string;
  trend?: {
    value: number;
    label?: string;
    direction?: 'up' | 'down' | 'flat';
  };
  footer?: ReactNode;
  className?: string;
}

export function OperationalStatusCard({
  title,
  value,
  icon,
  tone = 'slate',
  description,
  trend,
  footer,
  className = '',
}: OperationalStatusCardProps) {
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : trend?.direction === 'up' ? ArrowUpRight : Minus;

  return (
    <div className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs hover:border-zinc-300 transition-all ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">{value}</p>
          {description ? <p className="text-xs leading-5 text-zinc-500">{description}</p> : null}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 text-zinc-900 shrink-0">
          {icon}
        </div>
      </div>

      {(trend || footer) && <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        {trend ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
            <TrendIcon className="h-3.5 w-3.5 text-zinc-900" />
            <span>
              {trend.direction === 'down' ? '-' : trend.direction === 'flat' ? '0' : '+'}{Math.abs(trend.value)}%
              {trend.label ? ` ${trend.label}` : ''}
            </span>
          </div>
        ) : <span />}
        {footer}
      </div>}
    </div>
  );
}
