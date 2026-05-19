/**
 * Delivery Analytics Card Component
 * Reusable card for analytics metrics
 */

'use client';

import { ReactNode } from 'react';

interface DeliveryAnalyticsCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  color: 'green' | 'red' | 'blue' | 'yellow' | 'purple' | 'indigo';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

const colorStyles = {
  green: {
    gradient: 'from-green-500/10 to-emerald-500/10',
    border: 'border-green-500/30',
    label: 'text-green-300',
    value: 'text-green-200',
    icon: 'text-green-300/40',
  },
  red: {
    gradient: 'from-red-500/10 to-rose-500/10',
    border: 'border-red-500/30',
    label: 'text-red-300',
    value: 'text-red-200',
    icon: 'text-red-300/40',
  },
  blue: {
    gradient: 'from-blue-500/10 to-cyan-500/10',
    border: 'border-blue-500/30',
    label: 'text-blue-300',
    value: 'text-blue-200',
    icon: 'text-blue-300/40',
  },
  yellow: {
    gradient: 'from-yellow-500/10 to-orange-500/10',
    border: 'border-yellow-500/30',
    label: 'text-yellow-300',
    value: 'text-yellow-200',
    icon: 'text-yellow-300/40',
  },
  purple: {
    gradient: 'from-purple-500/10 to-pink-500/10',
    border: 'border-purple-500/30',
    label: 'text-purple-300',
    value: 'text-purple-200',
    icon: 'text-purple-300/40',
  },
  indigo: {
    gradient: 'from-indigo-500/10 to-blue-500/10',
    border: 'border-indigo-500/30',
    label: 'text-indigo-300',
    value: 'text-indigo-200',
    icon: 'text-indigo-300/40',
  },
};

export function DeliveryAnalyticsCard({
  label,
  value,
  icon,
  color,
  trend,
}: DeliveryAnalyticsCardProps) {
  const style = colorStyles[color];

  return (
    <div className={`bg-gradient-to-br ${style.gradient} border ${style.border} rounded-xl p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`${style.label} text-sm font-medium`}>{label}</p>
          <p className={`${style.value} text-3xl font-bold mt-2`}>{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend.isPositive ? 'text-green-400' : 'text-red-400'}`}>
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}% from last period
            </p>
          )}
        </div>
        <div className={`w-12 h-12 ${style.icon} flex items-center justify-center`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
