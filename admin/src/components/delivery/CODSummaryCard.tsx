/**
 * COD Summary Card Component
 * Reusable card for COD metrics display
 */

'use client';

import { DollarSign, TrendingUp, Clock, CheckCircle } from 'lucide-react';

interface CODSummaryCardProps {
  label: string;
  value: number | string;
  type: 'collected' | 'pending' | 'settled' | 'amount';
  percentage?: number;
}

export function CODSummaryCard({ label, value, type, percentage }: CODSummaryCardProps) {
  const icons = {
    collected: CheckCircle,
    pending: Clock,
    settled: TrendingUp,
    amount: DollarSign,
  };

  const Icon = icons[type] || DollarSign;

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs hover:border-zinc-300 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{label}</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 mt-1.5">{value}</p>
          {percentage !== undefined && (
            <p className="text-xs text-zinc-500 font-medium mt-1">↑ {percentage}% from last period</p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center border border-zinc-200 shrink-0">
          <Icon className="w-5 h-5 text-zinc-900" />
        </div>
      </div>
    </div>
  );
}

