'use client';

import React, { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeOff, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type InputSize = 'sm' | 'default' | 'lg';

export interface FormInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  success?: boolean;
  icon?: LucideIcon;
  rightIcon?: LucideIcon;
  suffix?: string;
  prefix?: string;
  helperText?: string;
  loading?: boolean;
  floating?: boolean;
  size?: InputSize;
  showPasswordToggle?: boolean;
  className?: string;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(({
  label,
  error,
  success,
  icon: Icon,
  rightIcon: RightIcon,
  suffix,
  prefix,
  helperText,
  loading = false,
  disabled = false,
  required = false,
  floating = false,
  size = 'default',
  showPasswordToggle = false,
  className,
  type = 'text',
  autoComplete,
  id,
  name,
  onChange,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const generatedId = useId();
  const inputId = id || name || generatedId;
  const feedbackId = `${inputId}-feedback`;

  const resolvedAutoComplete =
    autoComplete ??
    (type === 'password'
      ? 'current-password'
      : type === 'email'
      ? 'email'
      : type === 'tel'
      ? 'tel'
      : 'off');

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  const sizeClasses: Record<InputSize, string> = {
    sm: 'py-1.5 text-sm px-3',
    default: 'py-2.5 text-sm px-4',
    lg: 'py-3 text-base px-4',
  };

  const iconSizes: Record<InputSize, number> = {
    sm: 14,
    default: 18,
    lg: 20,
  };

  const getBorderColor = (): string => {
    if (error) return 'border-destructive focus:ring-destructive';
    if (success) return 'border-emerald-500 focus:ring-emerald-500';
    return 'border-input focus:ring-ring';
  };

  const getIconColor = (): string => {
    if (error) return 'text-destructive';
    if (success) return 'text-emerald-600';
    return 'text-muted-foreground';
  };

  const showPasswordButton = isPassword && (showPasswordToggle || true);

  if (floating) {
    return (
      <div className={cn('relative w-full', className)}>
        <div className="relative">
          {prefix && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {prefix}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            name={name}
            type={inputType}
            autoComplete={resolvedAutoComplete}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error || helperText ? feedbackId : undefined}
            placeholder=" "
            className={cn(
              'w-full rounded-lg border bg-card text-foreground transition-all duration-200 placeholder:text-transparent',
              sizeClasses[size],
              getBorderColor(),
              'focus:border-transparent focus:outline-none focus:ring-2',
              Icon && 'pl-10',
              (RightIcon || suffix || isPassword) && 'pr-10',
              prefix && 'pl-10',
              prefix && suffix && 'px-16',
              disabled && 'cursor-not-allowed bg-muted opacity-60',
              loading && 'pr-10'
            )}
            onChange={onChange}
            {...props}
          />
          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                'pointer-events-none absolute left-3 text-muted-foreground transition-all duration-200',
                Icon && 'left-10',
                prefix && 'left-10',
                size === 'sm' ? 'text-xs' : 'text-sm',
                '[&:not(:placeholder-shown)]:-top-2 [&:not(:placeholder-shown)]:bg-card [&:not(:placeholder-shown)]:px-1 [&:not(:placeholder-shown)]:text-xs',
                '[&:focus~label]:-top-2 [&:focus~label]:bg-card [&:focus~label]:px-1 [&:focus~label]:text-xs',
                error && 'text-destructive',
                success && 'text-emerald-600'
              )}
            >
              {label}
              {required && <span className="ml-1 text-destructive">*</span>}
            </label>
          )}
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />}
            {error && !loading && <AlertCircle className="h-4 w-4 text-destructive" aria-hidden="true" />}
            {success && !error && !loading && <CheckCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
            {showPasswordButton && !loading && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            )}
            {RightIcon && !isPassword && !loading && (
              <RightIcon size={iconSizes[size]} className={getIconColor()} aria-hidden="true" />
            )}
            {suffix && !RightIcon && !isPassword && !loading && (
              <span className="text-sm text-muted-foreground">{suffix}</span>
            )}
          </div>
        </div>
        {(error || helperText) && (
          <p
            id={feedbackId}
            className={cn('mt-1.5 text-xs', error ? 'text-destructive' : 'text-muted-foreground')}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div
            className={cn(
              'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 transition-colors',
              getIconColor(),
              loading && 'opacity-50'
            )}
            aria-hidden="true"
          >
            {loading ? (
              <Loader2 size={iconSizes[size]} className="animate-spin" />
            ) : (
              <Icon size={iconSizes[size]} />
            )}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          name={name}
          type={inputType}
          autoComplete={resolvedAutoComplete}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            'w-full rounded-lg border bg-card text-foreground transition-all duration-200 placeholder:text-muted-foreground',
            'focus:border-transparent focus:outline-none focus:ring-2',
            sizeClasses[size],
            getBorderColor(),
            Icon && 'pl-10',
            (RightIcon || suffix || isPassword) && 'pr-10',
            prefix && 'pl-10',
            prefix && suffix && 'px-16',
            disabled && 'cursor-not-allowed bg-muted opacity-60'
          )}
          onChange={onChange}
          {...props}
        />

        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
          {showPasswordButton && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? <EyeOff size={iconSizes[size]} aria-hidden="true" /> : <Eye size={iconSizes[size]} aria-hidden="true" />}
            </button>
          )}
          {RightIcon && !isPassword && (
            <RightIcon size={iconSizes[size]} className={getIconColor()} aria-hidden="true" />
          )}
          {suffix && !RightIcon && !isPassword && (
            <span className="text-sm text-muted-foreground">{suffix}</span>
          )}
        </div>

        {prefix && (
          <div className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            {prefix}
          </div>
        )}
      </div>

      {(error || helperText) && (
        <p
          id={feedbackId}
          className={cn('mt-1.5 text-xs', error ? 'text-destructive' : 'text-muted-foreground')}
        >
          {error || helperText}
        </p>
      )}
    </div>
  );
});

FormInput.displayName = 'FormInput';

export default FormInput;
