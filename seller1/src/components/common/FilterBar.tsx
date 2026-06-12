import React from 'react';
import { Search, Filter } from 'lucide-react';

interface FilterOption {
  value: string;
  label: string;
}

interface FilterField {
  key: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  title?: string;
  placeholder?: string;
}

interface FilterBarProps {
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
    if (onSearchSubmit) {
      onSearchSubmit(event);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Search Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {(controlsTitle || controlsSubtitle) && (
          <div>
            {controlsTitle && (
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">
                {controlsTitle}
              </p>
            )}
            {controlsSubtitle && (
              <p className="mt-1 text-sm text-gray-500">{controlsSubtitle}</p>
            )}
          </div>
        )}

        <form 
          onSubmit={handleFormSubmit} 
          className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-2xl lg:ml-auto"
        >
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
            />
          </div>

          <button 
            type="submit" 
            className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto w-full whitespace-nowrap"
          >
            Search
          </button>
          
          {rightActions}
        </form>
      </div>

      {/* Bottom Dropdowns Filters Row */}
      {filters.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:gap-4 border-t border-slate-100 pt-4">
          {filters.map((filter) => (
            <div key={filter.key} className="relative flex items-center w-full lg:w-auto">
              <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                title={filter.placeholder || filter.title || `Filter by ${filter.key}`}
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
              >
                {filter.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
            </div>
          ))}
        </div>
      )}

      {/* Advanced Filters Drawer/Content */}
      {advancedFilters && (
        <div className="border-t border-slate-100 pt-4">
          {advancedFilters}
        </div>
      )}
    </div>
  );
};

export default FilterBar;
