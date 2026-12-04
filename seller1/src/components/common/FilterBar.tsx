import React from 'react';
import { ChevronDown, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  key: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  title?: string;
  placeholder?: string;
}

export interface FilterBarProps {
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  filters?: FilterField[];
  controlsTitle?: string;
  controlsSubtitle?: string;
  rightActions?: React.ReactNode;
  advancedFilters?: React.ReactNode;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  onSearchSubmit,
  filters = [],
  controlsTitle,
  controlsSubtitle,
  rightActions,
  advancedFilters,
}) => {
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit?.(event);
  };

  return (
    <div className="space-y-4">
      {/* Top Search Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {(controlsTitle || controlsSubtitle) && (
          <div>
            {controlsTitle && (
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                {controlsTitle}
              </p>
            )}
            {controlsSubtitle && (
              <p className="mt-1 text-sm text-muted-foreground">{controlsSubtitle}</p>
            )}
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          role="search"
          className="flex w-full flex-col gap-3 sm:flex-row lg:ml-auto lg:max-w-2xl"
        >
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-xl border border-input bg-card py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground transition focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <Button type="submit" className="w-full whitespace-nowrap rounded-xl sm:w-auto">
            Search
          </Button>

          {rightActions}
        </form>
      </div>

      {/* Bottom Dropdowns Filters Row */}
      {filters.length > 0 && (
        <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:gap-4">
          {filters.map((filter) => {
            const label = filter.placeholder || filter.title || `Filter by ${filter.key}`;
            return (
              <div key={filter.key} className="relative flex w-full items-center lg:w-auto">
                <Filter
                  className="pointer-events-none absolute left-3 z-10 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <select
                  aria-label={label}
                  title={label}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-input bg-card py-2.5 pl-9 pr-9 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted/50 focus:ring-2 focus:ring-ring lg:min-w-[160px]"
                >
                  {filter.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Advanced Filters Drawer/Content */}
      {advancedFilters && (
        <div className="border-t border-border pt-4">{advancedFilters}</div>
      )}
    </div>
  );
};

export default FilterBar;
