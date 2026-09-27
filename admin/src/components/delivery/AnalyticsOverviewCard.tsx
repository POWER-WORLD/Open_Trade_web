'use client';

import { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Sparkline } from '@/components/ui/Sparkline';
import { operationalToneChartColors, operationalToneStyles, type OperationalTone } from '@/lib/deliveryAdmin';

interface AnalyticsOverviewCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  tone?: OperationalTone;
  sparkline?: number[];
  trend?: {
    value: number;
    direction?: 'up' | 'down';
    label?: string;
  };
  details?: string;
  className?: string;
}

export function AnalyticsOverviewCard({
  title,
  value,
  icon,
  tone = 'slate',
  sparkline,
  trend,
  details,
  className = '',
}: AnalyticsOverviewCardProps) {
  const style = operationalToneStyles[tone];
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : ArrowUpRight;

  return (
    <div className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs hover:border-zinc-300 transition-all ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">{value}</p>
          {details ? <p className="mt-1 text-xs leading-5 text-zinc-500">{details}</p> : null}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 text-zinc-900 shrink-0">
          {icon}
        </div>
      </div>

      {(sparkline || trend) && <div className="mt-4 flex items-end justify-between gap-3 border-t border-zinc-200 pt-4">
        {sparkline ? <Sparkline values={sparkline} color="#09090b" label={title} /> : <span />}
        {trend ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
            <TrendIcon className="h-3.5 w-3.5 text-zinc-900" />
            <span>{trend.direction === 'down' ? '-' : '+'}{Math.abs(trend.value)}%{trend.label ? ` ${trend.label}` : ''}</span>
          </div>
        ) : null}
      </div>}
    </div>
  );
}
