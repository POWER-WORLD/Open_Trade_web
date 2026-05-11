import React, { useState } from 'react';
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
  onChange,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);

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
    lg: 'py-3 text-base px-4'
  };

  const iconSizes: Record<InputSize, number> = {
    sm: 14,
    default: 18,
    lg: 20
  };

  const getBorderColor = (): string => {
    if (error) return 'border-red-500 focus:ring-red-500';
    if (success) return 'border-green-500 focus:ring-green-500';
    return 'border-gray-300 focus:ring-blue-500';
  };

  const getRingColor = (): string => {
    if (error) return 'focus:ring-red-500';
    if (success) return 'focus:ring-green-500';
    return 'focus:ring-blue-500';
  };

  const getIconColor = (): string => {
    if (error) return 'text-red-500';
    if (success) return 'text-green-500';
    return 'text-gray-400';
  };

  // Floating label mode
  if (floating) {
    return (
      <div className={cn("relative w-full", className)}>
        <div className="relative">
          {prefix && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
              {prefix}
            </div>
          )}
          <input
            ref={ref}
            type={inputType}
            autoComplete={resolvedAutoComplete}
            disabled={disabled}
            required={required}
            placeholder=" "
            className={cn(
              "w-full border rounded-lg transition-all duration-200",
              "bg-white text-gray-900 placeholder:text-transparent",
              sizeClasses[size],
              getBorderColor(),
              getRingColor(),
              "focus:outline-none focus:border-transparent",
              Icon && "pl-10",
              (RightIcon || suffix || isPassword) && "pr-10",
              prefix && "pl-10",
              prefix && suffix && "px-16",
              disabled && "bg-gray-50 cursor-not-allowed opacity-60",
              loading && "pr-10",
              className
            )}
            onChange={onChange}
            {...props}
          />
          {label && (
            <label className={cn(
              "absolute left-3 transition-all duration-200 pointer-events-none",
              Icon && "left-10",
              prefix && "left-10",
              size === 'sm' ? "text-xs" : "text-sm",
              "text-gray-500",
              "[&:not(:placeholder-shown)]:-top-2 [&:not(:placeholder-shown)]:text-xs [&:not(:placeholder-shown)]:bg-white [&:not(:placeholder-shown)]:px-1",
              "[&:focus~label]:-top-2 [&:focus~label]:text-xs [&:focus~label]:bg-white [&:focus~label]:px-1",
              error && "text-red-500",
              success && "text-green-500"
            )}>
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
        </div>
        {/* Right icons */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin text-blue-500" />}
          {error && !loading && <AlertCircle className="w-4 h-4 text-red-500" />}
          {success && !error && !loading && <CheckCircle className="w-4 h-4 text-green-500" />}
          {isPassword && !loading && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
          {RightIcon && !isPassword && !loading && (
            <RightIcon size={iconSizes[size]} className={getIconColor()} />
          )}
          {suffix && !RightIcon && !isPassword && !loading && (
            <span className="text-sm text-gray-500">{suffix}</span>
          )}
        </div>
        {(error || helperText) && (
          <p className={cn(
            "mt-1.5 text-xs",
            error ? "text-red-600" : "text-gray-500"
          )}>
            {error || helperText}
          </p>
        )}
      </div>
    );
  }

  // Standard label mode
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className={cn(
            "absolute left-3 top-1/2 -translate-y-1/2 transition-colors",
            getIconColor(),
            loading && "opacity-50"
          )}>
            {loading ? (
              <Loader2 size={iconSizes[size]} className="animate-spin" />
            ) : (
              <Icon size={iconSizes[size]} />
            )}
          </div>
        )}
        <input
          ref={ref}
          type={inputType}
          autoComplete={resolvedAutoComplete}
          disabled={disabled}
          required={required}
          className={cn(
            "w-full border rounded-lg transition-all duration-200",
            "focus:outline-none focus:ring-2 focus:border-transparent",
            "text-gray-900 placeholder:text-gray-400",
            sizeClasses[size],
            getBorderColor(),
            getRingColor(),
            Icon && "pl-10",
            (RightIcon || suffix || isPassword) && "pr-10",
            prefix && "pl-10",
            prefix && suffix && "px-16",
            disabled && "bg-gray-50 cursor-not-allowed opacity-60",
            className
          )}
          onChange={onChange}
          {...props}
        />

        {/* Right side icons */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              {showPassword ? <EyeOff size={iconSizes[size]} /> : <Eye size={iconSizes[size]} />}
            </button>
          )}
          {RightIcon && !isPassword && (
            <RightIcon size={iconSizes[size]} className={getIconColor()} />
          )}
          {suffix && !RightIcon && !isPassword && (
            <span className="text-sm text-gray-500">{suffix}</span>
          )}
        </div>

        {/* Prefix */}
        {prefix && (
          <div className="absolute left-10 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
            {prefix}
          </div>
        )}
      </div>

      {(error || helperText) && (
        <p className={cn(
          "mt-1.5 text-xs",
          error ? "text-red-600" : "text-gray-500"
        )}>
          {error || helperText}
        </p>
      )}
    </div>
  );
});

FormInput.displayName = 'FormInput';

export default FormInput;
