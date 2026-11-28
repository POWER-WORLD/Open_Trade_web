import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, Check, Search, X, AlertCircle } from 'lucide-react';

type SelectSize = 'sm' | 'default' | 'lg';

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'size'> {
  label?: string;
  error?: string;
  success?: boolean;
  helperText?: string;
  options?: (SelectOption | string)[];
  placeholder?: string;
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
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedValue, setSelectedValue] = useState<string>(String(props.value ?? props.defaultValue ?? ''));
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlId = (props.id || props.name) as string | undefined;

  useEffect(() => {
    if (!multiple) {
      setSelectedValue(String(props.value ?? props.defaultValue ?? ''));
    }
  }, [multiple, props.value, props.defaultValue]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Normalize option
  const normalizeOption = (option: SelectOption | string): SelectOption =>
    typeof option === 'string' ? { value: option, label: option } : option;

  // Filter options based on search
  const filteredOptions = options.filter((option) => {
    const normalized = normalizeOption(option);
    return normalized.label.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Get selected label(s)
  const getSelectedLabel = (): string => {
    if (multiple && selectedValues.length > 0) {
      if (selectedValues.length === 1) {
        const option = options.find(opt =>
          normalizeOption(opt).value === selectedValues[0]
        );
        return option ? normalizeOption(option).label : placeholder;
      }
      return `${selectedValues.length} selected`;
    }

    const option = options.find(opt =>
      normalizeOption(opt).value === selectedValue
    );
    return option ? normalizeOption(option).label : placeholder;
  };

  const handleSelect = (optionValue: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter(v => v !== optionValue)
        : [...selectedValues, optionValue];
      setSelectedValues(newValues);
      if (onChange) {
        onChange({ target: { value: newValues, name: props.name } });
      }
    } else {
      setSelectedValue(optionValue);
      if (onChange) {
        onChange({ target: { value: optionValue, name: props.name } });
      }
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedValue('');
    setSelectedValues([]);
    if (onClear) {
      onClear({ target: { value: '', name: props.name } });
    }
    if (onChange) {
      onChange({ target: { value: '', name: props.name } });
    }
  };

  const sizeClasses: Record<SelectSize, string> = {
    sm: 'py-1.5 text-xs',
    default: 'py-2.5 text-sm',
    lg: 'py-3 text-base'
  };

  const getBorderColor = (): string => {
    if (error) return 'border-red-500 focus:ring-red-500 focus:border-red-500';
    if (success) return 'border-green-500 focus:ring-green-500 focus:border-green-500';
    if (isOpen) return 'border-blue-500 focus:ring-blue-500 focus:border-blue-500';
    return 'border-gray-300 hover:border-gray-400 focus:ring-blue-500 focus:border-blue-500';
  };

  const isSelected = (optionValue: string): boolean => {
    if (multiple) {
      return selectedValues.includes(optionValue);
    }
    return optionValue === selectedValue;
  };

  return (
    <div className={cn('w-full relative', wrapperClassName, className)} ref={containerRef}>
      {label && (
        <label
          htmlFor={controlId}
          className={cn(
            'block text-sm font-medium text-gray-700 mb-1.5',
            labelClassName
          )}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Select Trigger */}
      <div className="relative">
        <button
          type="button"
          ref={ref}
          id={controlId}
          disabled={disabled}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          className={cn(
            'w-full appearance-none rounded-xl border bg-white pl-4 pr-10 py-2.5 text-sm text-left shadow-sm transition-all',
            'focus:outline-none focus:ring-2 focus:border-transparent',
            'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500',
            'flex items-center justify-between',
            sizeClasses[size],
            getBorderColor(),
            selectClassName
          )}
        >
          <span className={cn(
            "truncate pr-2",
            !selectedValue && !selectedValues.length && "text-gray-400"
          )}>
            {getSelectedLabel()}
          </span>

          <div className="flex items-center gap-1">
            {/* Clear button */}
            {clearable && (selectedValue || selectedValues.length > 0) && !disabled && (
              <X
                size={14}
                className="text-gray-400 hover:text-gray-600 mr-1"
                onClick={handleClear}
              />
            )}
            <ChevronDown
              className={cn(
                'text-gray-400 transition-transform duration-200',
                iconClassName,
                isOpen && 'rotate-180'
              )}
              size={18}
            />
          </div>
        </button>

        {/* Dropdown */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
            {/* Search Input */}
            {searchable && (
              <div className="p-2 border-b border-gray-100">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            )}

            {/* Options List */}
            <div className="max-h-60 overflow-y-auto py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500 text-center">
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
                      onClick={() => handleSelect(normalizedOption.value)}
                      className={cn(
                        'w-full px-4 py-2.5 text-sm text-left flex items-center justify-between transition-colors',
                        selected
                          ? 'bg-blue-50 text-blue-700'
                          : 'hover:bg-gray-50 text-gray-700'
                      )}
                    >
                      <span className="truncate">{normalizedOption.label}</span>
                      {selected && <Check size={16} className="text-blue-600 flex-shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Error/Helper Text */}
      {error && (
        <div className="mt-1.5 flex items-center gap-1">
          <AlertCircle size={14} className="text-red-500" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
      {!error && helperText && (
        <p className="mt-1.5 text-xs text-gray-500">{helperText}</p>
      )}
    </div>
  );
});

FormSelect.displayName = 'FormSelect';

export default FormSelect;
