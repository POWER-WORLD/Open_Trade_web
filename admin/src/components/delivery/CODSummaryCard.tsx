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
  const typeStyles = {
    collected: {
      gradient: 'from-green-500/10 to-emerald-500/10',
      border: 'border-green-500/30',
      icon: CheckCircle,
      color: 'text-green-300',
    },
    pending: {
      gradient: 'from-yellow-500/10 to-orange-500/10',
      border: 'border-yellow-500/30',
      icon: Clock,
      color: 'text-yellow-300',
    },
    settled: {
      gradient: 'from-purple-500/10 to-pink-500/10',
      border: 'border-purple-500/30',
      icon: TrendingUp,
      color: 'text-purple-300',
    },
    amount: {
      gradient: 'from-indigo-500/10 to-blue-500/10',
      border: 'border-indigo-500/30',
      icon: DollarSign,
      color: 'text-indigo-300',
    },
  };

  const style = typeStyles[type];
  const Icon = style.icon;

  return (
    <div className={`bg-gradient-to-br ${style.gradient} border ${style.border} rounded-xl p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`${style.color} text-sm font-medium`}>{label}</p>
          <p className={`text-3xl font-bold ${style.color} mt-2`}>{value}</p>
          {percentage !== undefined && (
            <p className={`${style.color} text-xs mt-1`}>↑ {percentage}% from last period</p>
          )}
        </div>
        <Icon className={`w-12 h-12 ${style.color}/30`} />
      </div>
    </div>
  );
}
