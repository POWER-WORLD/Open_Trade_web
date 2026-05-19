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
    <div className={`rounded-2xl border ${style.border} ${style.shell} p-5 shadow-lg shadow-slate-950/20 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={`text-sm font-medium ${style.title}`}>{title}</p>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${style.value}`}>{value}</p>
          {details ? <p className="mt-1 text-xs leading-5 text-slate-400">{details}</p> : null}
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${style.border} ${style.icon}`}>
          {icon}
        </div>
      </div>

      {(sparkline || trend) && <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-700/50 pt-4">
        {sparkline ? <Sparkline values={sparkline} color={operationalToneChartColors[tone]} label={title} /> : <span />}
        {trend ? (
          <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}>
            <TrendIcon className="h-3.5 w-3.5" />
            <span>{trend.direction === 'down' ? '-' : '+'}{Math.abs(trend.value)}%{trend.label ? ` ${trend.label}` : ''}</span>
          </div>
        ) : null}
      </div>}
    </div>
  );
}
