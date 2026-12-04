import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface MetricCardProps {
  label: string;
  value: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  colorClass?: string;
  variant?: 'flat' | 'bordered';
  className?: string;
  helper?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  icon: Icon,
  colorClass = 'bg-muted/60 text-muted-foreground border-border',
  variant = 'flat',
  className = '',
  helper,
}) => {
  if (variant === 'bordered') {
    return (
      <Card className={cn('transition-shadow duration-200 hover:shadow-md', className)}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className={cn('rounded-lg border p-2', colorClass)} aria-hidden="true">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
              <p className="truncate text-xl font-bold text-foreground">{value}</p>
              {helper && <p className="mt-1 truncate text-xs text-muted-foreground">{helper}</p>}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('rounded-2xl border p-4 shadow-sm backdrop-blur', colorClass, className)}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
        <span className="truncate text-xs font-medium">{label}</span>
      </div>
      <div className="mt-2 truncate text-xl font-bold text-foreground md:text-2xl">
        {value}
      </div>
      {helper && <div className="mt-1 truncate text-xs text-muted-foreground">{helper}</div>}
    </div>
  );
};

export default MetricCard;
