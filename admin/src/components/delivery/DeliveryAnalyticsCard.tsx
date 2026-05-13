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
  green: 'from-green-500/10 to-emerald-500/10 border-green-500/30 text-green-300 text-green-200',
  red: 'from-red-500/10 to-rose-500/10 border-red-500/30 text-red-300 text-red-200',
  blue: 'from-blue-500/10 to-cyan-500/10 border-blue-500/30 text-blue-300 text-blue-200',
  yellow: 'from-yellow-500/10 to-orange-500/10 border-yellow-500/30 text-yellow-300 text-yellow-200',
  purple: 'from-purple-500/10 to-pink-500/10 border-purple-500/30 text-purple-300 text-purple-200',
  indigo: 'from-indigo-500/10 to-blue-500/10 border-indigo-500/30 text-indigo-300 text-indigo-200',
};

export function DeliveryAnalyticsCard({
  label,
  value,
  icon,
  color,
  trend,
}: DeliveryAnalyticsCardProps) {
  const [bgGradient, border, textColor, valueColor] = colorStyles[color].split(' ');
  const [gradientFrom, gradientTo] = bgGradient.split('-');

  return (
    <div className={`bg-gradient-to-br ${bgGradient} border ${border} rounded-xl p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={textColor + ' text-sm font-medium'}>{label}</p>
          <p className={valueColor + ' text-3xl font-bold mt-2'}>{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend.isPositive ? 'text-green-400' : 'text-red-400'}`}>
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}% from last period
            </p>
          )}
        </div>
        <div className={`w-12 h-12 ${textColor}/30 flex items-center justify-center`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
