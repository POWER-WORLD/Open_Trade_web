import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  colorClass?: string; // e.g. "bg-blue-50 text-blue-600 border-blue-100"
  variant?: 'flat' | 'bordered';
  className?: string;
  helper?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  icon: Icon,
  colorClass = 'bg-slate-50/60 text-slate-500 border-slate-100',
  variant = 'flat',
  className = '',
  helper,
}) => {
  if (variant === 'bordered') {
    return (
      <Card className={`hover:shadow-md transition-shadow duration-200 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className={`p-2 rounded-lg ${colorClass}`}>
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="text-xs text-gray-500 font-medium">{label}</p>
              <p className="text-xl font-bold text-gray-900">{value}</p>
              {helper && <p className="mt-1 text-[10px] text-gray-400 font-medium">{helper}</p>}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // default 'flat' style with backdrop-blur and top header
  return (
    <div className={`rounded-2xl border p-4 shadow-sm backdrop-blur ${colorClass} ${className}`}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 shrink-0" />}
        <span className="text-xs font-medium truncate">{label}</span>
      </div>
      <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">
        {value}
      </div>
      {helper && <div className="mt-1 text-[10px] text-slate-500 truncate">{helper}</div>}
    </div>
  );
};

export default MetricCard;
