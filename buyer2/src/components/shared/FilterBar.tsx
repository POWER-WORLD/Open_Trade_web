import type { MainSectionCategoryOption, MainSectionSortOption, MainSectionViewMode } from "@/hooks/useMainSection";

type FilterBarProps = {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  sortBy: string;
  onSortByChange: (value: string) => void;
  sortOptions: MainSectionSortOption[];
  showCategoryFilter?: boolean;
  activeCategory?: string;
  categoryOptions?: MainSectionCategoryOption[];
  onActiveCategoryChange?: (value: string) => void;
  minRating: number;
  onMinRatingChange: (value: number) => void;
  showRatingFilter?: boolean;
  showAvailabilityFilter?: boolean;
  availableOnly?: boolean;
  onAvailableOnlyChange?: (value: boolean) => void;
  showPriceFilter?: boolean;
  priceMin?: number;
  priceMax?: number;
  onPriceMinChange?: (value: number) => void;
  onPriceMaxChange?: (value: number) => void;
  onToggleSidebar?: () => void;
  sidebarToggleLabel?: string;
  viewMode: MainSectionViewMode;
  onViewModeChange: (value: MainSectionViewMode) => void;
};

export function FilterBar({
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  sortOptions,
  showCategoryFilter = false,
  activeCategory = "all",
  categoryOptions = [],
  onActiveCategoryChange,
  minRating,
  onMinRatingChange,
  showRatingFilter = true,
  showAvailabilityFilter = false,
  availableOnly = false,
  onAvailableOnlyChange,
  showPriceFilter = false,
  priceMin = 0,
  priceMax = 0,
  onPriceMinChange,
  onPriceMaxChange,
  onToggleSidebar,
  sidebarToggleLabel = "Filters",
  viewMode,
  onViewModeChange,
}: FilterBarProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-3.5 lg:p-3.5">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-6">
        <label className="block xl:col-span-2">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Search</span>
          <div className="group relative">
            <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 transition-colors group-focus-within:text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Search by name, tag, or category"
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-700 outline-none shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-slate-200"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchQueryChange("")}
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <i className="fa-solid fa-xmark text-[11px]" />
              </button>
            ) : null}
          </div>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sort</span>
          <select
            value={sortBy}
            onChange={(event) => onSortByChange(event.target.value)}
            className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {showCategoryFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Category</span>
            <select
              value={activeCategory}
              onChange={(event) => onActiveCategoryChange?.(event.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
            >
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showRatingFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Min Rating</span>
            <select
              value={minRating}
              onChange={(event) => onMinRatingChange(Number(event.target.value))}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
            >
              {[0, 3, 4, 4.5].map((rating) => (
                <option key={rating} value={rating}>
                  {rating === 0 ? "Any" : `${rating}+ stars`}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {showAvailabilityFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Availability</span>
            <select
              value={availableOnly ? "in_stock" : "all"}
              onChange={(event) => onAvailableOnlyChange?.(event.target.value === "in_stock")}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
            >
              <option value="all">All</option>
              <option value="in_stock">In Stock</option>
            </select>
          </label>
        ) : null}

        <div className="flex items-end gap-2 md:col-start-2 xl:col-start-6">
          {onToggleSidebar ? (
            <button
              onClick={onToggleSidebar}
              type="button"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden"
            >
              <i className="fa-solid fa-sliders text-[11px]" />
              {sidebarToggleLabel}
            </button>
          ) : null}

          <div className="ml-auto inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={`inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition ${viewMode === "grid" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              <i className="fa-solid fa-grip mr-1 text-[10px]" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition ${viewMode === "list" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              <i className="fa-solid fa-list mr-1 text-[10px]" />
              List
            </button>
          </div>
        </div>
      </div>

      {showPriceFilter ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:max-w-sm">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Min Price</span>
            <input
              type="number"
              min={0}
              placeholder="Min"
              value={Number.isFinite(priceMin) && priceMin > 0 ? priceMin : ""}
              onChange={(event) => onPriceMinChange?.(Number(event.target.value || 0))}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Max Price</span>
            <input
              type="number"
              min={0}
              placeholder="No limit"
              value={Number.isFinite(priceMax) && priceMax > 0 ? priceMax : ""}
              onChange={(event) => onPriceMaxChange?.(Number(event.target.value || 0))}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
