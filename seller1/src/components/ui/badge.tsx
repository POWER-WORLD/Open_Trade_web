import React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'error'
  | 'destructive'
  | 'info'
  | 'default'
  | 'secondary'
  | 'outline'
  | 'neutral'
  | 'purple';

export const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  error: 'bg-rose-50 text-rose-800 border-rose-200',
  destructive: 'bg-rose-50 text-rose-800 border-rose-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  purple: 'bg-violet-50 text-violet-800 border-violet-200',
  default: 'bg-secondary text-secondary-foreground border-border',
  secondary: 'bg-secondary text-secondary-foreground border-border',
  neutral: 'bg-muted text-muted-foreground border-border',
  outline: 'bg-transparent text-foreground border-border',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
