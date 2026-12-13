'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export interface RichTextEditorProps {
  id?: string;
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  minHeight?: number;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  id,
  label,
  value = '',
  onChange,
  placeholder,
  disabled,
  error,
  helperText,
  className,
  minHeight,
}) => {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const feedbackId = `${textareaId}-feedback`;

  return (
    <div className={className}>
      {label ? (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error || helperText ? feedbackId : undefined}
        style={minHeight ? { minHeight } : undefined}
        className={cn(
          'min-h-[120px] w-full rounded-lg border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
          error ? 'border-destructive focus:ring-destructive' : 'border-input focus:ring-ring'
        )}
      />
      {(error || helperText) && (
        <p id={feedbackId} className={cn('mt-1.5 text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>
          {error || helperText}
        </p>
      )}
    </div>
  );
};

export default RichTextEditor;
