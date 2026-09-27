/**
 * Delivery Analytics Card Component
 * Reusable card for analytics metrics (Black & White theme)
 */

'use client';

import { ReactNode } from 'react';

interface DeliveryAnalyticsCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  color?: 'green' | 'red' | 'blue' | 'yellow' | 'purple' | 'indigo';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function DeliveryAnalyticsCard({
  label,
  value,
  icon,
  trend,
}: DeliveryAnalyticsCardProps) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs hover:border-zinc-300 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{label}</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 mt-1.5">{value}</p>
          {trend && (
            <p className="text-xs font-medium text-zinc-500 mt-1 flex items-center gap-1">
              <span>{trend.isPositive ? '↑' : '↓'}</span>
              <span>{Math.abs(trend.value)}% from last period</span>
            </p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center border border-zinc-200 text-zinc-900 shrink-0">
          {icon}
        </div>
      </div>
    </div>
  );
}
