import React from 'react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'default' | 'lg' | 'xl';
  className?: string;
}

import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'default', className }) => {
  const sizeClasses: Record<string, string> = {
    sm: 'w-4 h-4',
    default: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  return (
    <Loader2
      className={cn(
        "animate-spin text-blue-600",
        sizeClasses[size],
        className
      )}
    />
  );
};
