import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Shared inline error state with optional retry action.
 */
export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  retrying = false,
  compact = false,
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 text-center',
        compact ? 'px-4 py-6' : 'px-6 py-10',
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-700">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-rose-950">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-rose-800">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={retrying}
            className="border-rose-300 bg-white text-rose-800 hover:bg-rose-100 hover:text-rose-950"
          >
            <RefreshCw className={cn('mr-2 h-4 w-4', retrying && 'animate-spin')} aria-hidden="true" />
            {retrying ? 'Retrying...' : retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ErrorState;
