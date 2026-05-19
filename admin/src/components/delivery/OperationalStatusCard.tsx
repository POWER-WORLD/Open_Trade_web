'use client';

import { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { operationalToneStyles, type OperationalTone } from '@/lib/deliveryAdmin';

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
  const style = operationalToneStyles[tone];
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : trend?.direction === 'up' ? ArrowUpRight : Minus;

  return (
    <div className={`rounded-2xl border ${style.border} ${style.shell} p-5 shadow-lg shadow-slate-950/20 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className={`text-sm font-medium ${style.title}`}>{title}</p>
          <p className={`text-3xl font-bold tracking-tight ${style.value}`}>{value}</p>
          {description ? <p className="text-xs leading-5 text-slate-400">{description}</p> : null}
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${style.border} ${style.icon}`}>
          {icon}
        </div>
      </div>

      {(trend || footer) && <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-700/50 pt-4">
        {trend ? (
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}>
            <TrendIcon className="h-3.5 w-3.5" />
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
