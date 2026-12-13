'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, Check, Search, X, AlertCircle } from 'lucide-react';

type SelectSize = 'sm' | 'default' | 'lg';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'size' | 'value' | 'defaultValue'> {
  label?: string;
  error?: string;
  success?: boolean;
  helperText?: string;
  options?: (SelectOption | string)[];
  placeholder?: string;
  value?: string | string[];
  defaultValue?: string | string[];
  wrapperClassName?: string;
  labelClassName?: string;
  selectClassName?: string;
  iconClassName?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  clearable?: boolean;
  multiple?: boolean;
  size?: SelectSize;
  onChange?: (event: { target: { value: string | string[]; name?: string } }) => void;
  onClear?: (event: { target: { value: string; name?: string } }) => void;
}

export const FormSelect = React.forwardRef<HTMLButtonElement, FormSelectProps>(({
  label,
  error,
  success,
  helperText,
  options = [],
  placeholder = 'Select an option',
  wrapperClassName,
  labelClassName,
  selectClassName,
  iconClassName,
  className,
  required = false,
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  clearable = false,
  multiple = false,
  size = 'default',
  onChange,
  onClear,
  value,
  defaultValue,
  id,
  name,
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedValue, setSelectedValue] = useState<string>(
    Array.isArray(value) ? '' : String(value ?? defaultValue ?? '')
  );
  const [selectedValues, setSelectedValues] = useState<string[]>(
    Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : []
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const controlId = id || name || generatedId;
  const listboxId = `${controlId}-listbox`;
  const feedbackId = `${controlId}-feedback`;

  useEffect(() => {
    if (multiple) {
      if (Array.isArray(value)) {
        setSelectedValues(value);
      }
    } else {
      setSelectedValue(String(value ?? defaultValue ?? ''));
    }
  }, [multiple, value, defaultValue]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const normalizeOption = (option: SelectOption | string): SelectOption =>
    typeof option === 'string' ? { value: option, label: option } : option;

  const filteredOptions = options.filter((option) => {
    const normalized = normalizeOption(option);
    return normalized.label.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getSelectedLabel = (): string => {
    if (multiple && selectedValues.length > 0) {
      if (selectedValues.length === 1) {
        const option = options.find((opt) => normalizeOption(opt).value === selectedValues[0]);
        return option ? normalizeOption(option).label : placeholder;
      }
      return `${selectedValues.length} selected`;
    }

    const option = options.find((opt) => normalizeOption(opt).value === selectedValue);
    return option ? normalizeOption(option).label : placeholder;
  };

  const handleSelect = (optionValue: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues, optionValue];
      setSelectedValues(newValues);
      onChange?.({ target: { value: newValues, name } });
    } else {
      setSelectedValue(optionValue);
      onChange?.({ target: { value: optionValue, name } });
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedValue('');
    setSelectedValues([]);
    onClear?.({ target: { value: '', name } });
    onChange?.({ target: { value: '', name } });
  };

  const sizeClasses: Record<SelectSize, string> = {
    sm: 'py-1.5 text-xs',
    default: 'py-2.5 text-sm',
    lg: 'py-3 text-base',
  };

  const getBorderColor = (): string => {
    if (error) return 'border-destructive focus:ring-destructive';
    if (success) return 'border-emerald-500 focus:ring-emerald-500';
    if (isOpen) return 'border-ring focus:ring-ring';
    return 'border-input hover:border-foreground/30 focus:ring-ring';
  };

  const isSelected = (optionValue: string): boolean => {
    if (multiple) {
      return selectedValues.includes(optionValue);
    }
    return optionValue === selectedValue;
  };

  return (
    <div className={cn('relative w-full', wrapperClassName, className)} ref={containerRef}>
      {label && (
        <label
          htmlFor={controlId}
          className={cn('mb-1.5 block text-sm font-medium text-foreground', labelClassName)}
        >
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}

      <div className="relative">
        <button
          type="button"
          ref={ref}
          id={controlId}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? feedbackId : undefined}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={cn(
            'flex w-full appearance-none items-center justify-between rounded-xl border bg-card py-2.5 pl-4 pr-3 text-left text-sm shadow-sm transition-all',
            'focus:border-transparent focus:outline-none focus:ring-2',
            'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
            sizeClasses[size],
            getBorderColor(),
            selectClassName
          )}
        >
          <span
            className={cn(
              'truncate pr-2',
              !selectedValue && !selectedValues.length && 'text-muted-foreground'
            )}
          >
            {getSelectedLabel()}
          </span>

          <div className="flex items-center gap-1">
            {clearable && (selectedValue || selectedValues.length > 0) && !disabled && (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear selection"
                onClick={handleClear}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleClear(e as unknown as React.MouseEvent);
                  }
                }}
                className="mr-1 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X size={14} aria-hidden="true" />
              </span>
            )}
            <ChevronDown
              className={cn(
                'text-muted-foreground transition-transform duration-200',
                iconClassName,
                isOpen && 'rotate-180'
              )}
              size={18}
              aria-hidden="true"
            />
          </div>
        </button>

        {isOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-multiselectable={multiple || undefined}
            className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
          >
            {searchable && (
              <div className="border-b border-border p-2">
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-center text-sm text-muted-foreground">
                  {searchTerm ? 'No options found' : 'No options available'}
                </div>
              ) : (
                filteredOptions.map((option) => {
                  const normalizedOption = normalizeOption(option);
                  const selected = isSelected(normalizedOption.value);

                  return (
                    <button
                      key={normalizedOption.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={normalizedOption.disabled}
                      onClick={() => !normalizedOption.disabled && handleSelect(normalizedOption.value)}
                      className={cn(
                        'flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors disabled:opacity-50',
                        selected
                          ? 'bg-primary/10 font-medium text-primary'
                          : 'text-foreground hover:bg-muted'
                      )}
                    >
                      <span className="truncate">{normalizedOption.label}</span>
                      {selected && <Check size={16} className="shrink-0 text-primary" aria-hidden="true" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div id={feedbackId} className="mt-1.5 flex items-center gap-1">
          <AlertCircle size={14} className="text-destructive" aria-hidden="true" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}
      {!error && helperText && (
        <p id={feedbackId} className="mt-1.5 text-xs text-muted-foreground">
          {helperText}
        </p>
      )}
    </div>
  );
});

FormSelect.displayName = 'FormSelect';

export default FormSelect;
