/**
 * FilterBar — Universal marketplace discovery filter bar.
 *
 * Implements accessible search, categories, sort, rating, availability, and
 * price filtering controls with active filter chips and responsive mobile layout.
 */
"use client";

import { memo, useCallback, useMemo } from "react";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import type { MainSectionCategoriesOption, MainSectionSortOption } from "@/hooks/useMainSection";
import { AppIcon } from "@/components/ui/AppIcon";

export type FilterBarProps = {
  breadcrumbs?: string[];
  className?: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  sortBy: string;
  onSortByChange: (value: string) => void;
  sortOptions: MainSectionSortOption[];
  showCategoriesFilter?: boolean;
  activeCategories?: string[];
  categoriesOptions?: MainSectionCategoriesOption[];
  onActiveCategoriesChange?: (values: string[]) => void;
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
  onResetFilters?: () => void;
  currencySymbol?: string;
};

export const FilterBar = memo(function FilterBar({
  breadcrumbs,
  className = "",
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  sortOptions,
  showCategoriesFilter = false,
  activeCategories = [],
  categoriesOptions = [],
  onActiveCategoriesChange,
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
  onResetFilters,
  currencySymbol = "₹",
}: FilterBarProps) {
  const hasActiveFilters = useMemo(() => {
    return Boolean(
      searchQuery.trim() ||
        activeCategories.length > 0 ||
        minRating > 0 ||
        availableOnly ||
        (priceMin && priceMin > 0) ||
        (priceMax && priceMax > 0) ||
        (sortOptions[0] && sortBy !== sortOptions[0].value),
    );
  }, [searchQuery, activeCategories, minRating, availableOnly, priceMin, priceMax, sortBy, sortOptions]);

  const activeFilterPills = useMemo(() => {
    const pills: { id: string; label: string; onRemove: () => void }[] = [];

    if (searchQuery.trim()) {
      pills.push({
        id: "search",
        label: `"${searchQuery.trim()}"`,
        onRemove: () => onSearchQueryChange(""),
      });
    }

    for (const selectedValue of activeCategories) {
      const option = categoriesOptions.find((opt) => opt.value === selectedValue);
      pills.push({
        id: `categories-${selectedValue}`,
        label: option?.label ?? selectedValue,
        onRemove: () =>
          onActiveCategoriesChange?.(activeCategories.filter((entry) => entry !== selectedValue)),
      });
    }

    if (minRating > 0) {
      pills.push({
        id: "rating",
        label: `${minRating}★+`,
        onRemove: () => onMinRatingChange(0),
      });
    }

    if (availableOnly) {
      pills.push({
        id: "available",
        label: "Available",
        onRemove: () => onAvailableOnlyChange?.(false),
      });
    }

    if ((priceMin && priceMin > 0) || (priceMax && priceMax > 0)) {
      const minText = priceMin && priceMin > 0 ? `${currencySymbol}${priceMin}` : `${currencySymbol}0`;
      const maxText = priceMax && priceMax > 0 ? `${currencySymbol}${priceMax}` : "Any";
      pills.push({
        id: "price",
        label: `${minText} - ${maxText}`,
        onRemove: () => {
          onPriceMinChange?.(0);
          onPriceMaxChange?.(0);
        },
      });
    }

    return pills;
  }, [
    searchQuery,
    activeCategories,
    categoriesOptions,
    minRating,
    availableOnly,
    priceMin,
    priceMax,
    currencySymbol,
    onSearchQueryChange,
    onActiveCategoriesChange,
    onMinRatingChange,
    onAvailableOnlyChange,
    onPriceMinChange,
    onPriceMaxChange,
  ]);

  const handleResetAll = useCallback(() => {
    if (onResetFilters) {
      onResetFilters();
      return;
    }
    onSearchQueryChange("");
    if (sortOptions[0]) onSortByChange(sortOptions[0].value);
    onActiveCategoriesChange?.([]);
    onMinRatingChange(0);
    onAvailableOnlyChange?.(false);
    onPriceMinChange?.(0);
    onPriceMaxChange?.(0);
  }, [
    onActiveCategoriesChange,
    onAvailableOnlyChange,
    onMinRatingChange,
    onPriceMaxChange,
    onPriceMinChange,
    onResetFilters,
    onSearchQueryChange,
    onSortByChange,
    sortOptions,
  ]);

  return (
    <div
      role="search"
      aria-label="Filter and refine options"
      className={`rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition-all sm:p-4 ${className}`}
    >
      {/* Top Header Row of FilterBar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {breadcrumbs && breadcrumbs.length > 0 ? (
            <Breadcrumbs items={breadcrumbs} />
          ) : (
            <>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <AppIcon name="sliders" className="text-[11px]" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">Filter & Refine</span>
            </>
          )}
          {hasActiveFilters ? (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              Active Filters
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetAll}
              aria-label="Reset all filters"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <AppIcon name="rotate-left" className="text-[11px]" aria-hidden="true" />
              Reset Filters
            </button>
          ) : null}

          {onToggleSidebar ? (
            <button
              onClick={onToggleSidebar}
              type="button"
              aria-label={sidebarToggleLabel}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <AppIcon name="sliders" className="text-[10px]" aria-hidden="true" />
              {sidebarToggleLabel}
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Filter Inputs Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {/* Search */}
        <label className="block sm:col-span-2 xl:col-span-2">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Search</span>
          <div className="group relative">
            <AppIcon name="magnifying-glass" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 transition-colors group-focus-within:text-amber-600" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Search by keyword, tag..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 text-xs sm:text-sm text-slate-700 outline-none shadow-xs transition placeholder:text-slate-400 hover:border-slate-300 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/25 focus-visible:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => onSearchQueryChange("")}
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <AppIcon name="xmark" className="text-[11px]" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </label>

        {/* Categories (if available) */}
        {showCategoriesFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Categories</span>
            <select
              value={activeCategories[0] ?? "all"}
              onChange={(event) => {
                const nextValue = event.target.value;
                onActiveCategoriesChange?.(nextValue === "all" ? [] : [nextValue]);
              }}
              aria-label="Select categories"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 focus-visible:outline-none"
            >
              {categoriesOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {/* Sort */}
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sort By</span>
          <select
            value={sortBy}
            onChange={(event) => onSortByChange(event.target.value)}
            aria-label="Sort items by"
            className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 focus-visible:outline-none"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {/* Min Rating */}
        {showRatingFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Rating</span>
            <select
              value={minRating}
              onChange={(event) => onMinRatingChange(Number(event.target.value))}
              aria-label="Minimum rating"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 focus-visible:outline-none"
            >
              <option value={0}>Any Rating</option>
              <option value={3}>3★ & above</option>
              <option value={4}>4★ & above</option>
              <option value={4.5}>4.5★ & above</option>
            </select>
          </label>
        ) : null}

        {/* Availability */}
        {showAvailabilityFilter ? (
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Availability</span>
            <select
              value={availableOnly ? "in_stock" : "all"}
              onChange={(event) => onAvailableOnlyChange?.(event.target.value === "in_stock")}
              aria-label="Filter availability"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25 focus-visible:outline-none"
            >
              <option value="all">All Items</option>
              <option value="in_stock">Available / In Stock</option>
            </select>
          </label>
        ) : null}
      </div>

      {/* Price Filter Row */}
      {showPriceFilter ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 sm:gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Price Range:</span>
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" aria-hidden="true">{currencySymbol}</span>
              <input
                type="number"
                min={0}
                placeholder="Min"
                aria-label="Minimum price"
                value={Number.isFinite(priceMin) && priceMin > 0 ? priceMin : ""}
                onChange={(event) => onPriceMinChange?.(Number(event.target.value || 0))}
                className="h-8 w-24 rounded-lg border border-slate-200 bg-slate-50/50 pl-6 pr-2 text-xs text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:bg-white focus:ring-1 focus:ring-amber-500/25 focus-visible:outline-none"
              />
            </div>
            <span className="text-xs text-slate-400" aria-hidden="true">to</span>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" aria-hidden="true">{currencySymbol}</span>
              <input
                type="number"
                min={0}
                placeholder="Max"
                aria-label="Maximum price"
                value={Number.isFinite(priceMax) && priceMax > 0 ? priceMax : ""}
                onChange={(event) => onPriceMaxChange?.(Number(event.target.value || 0))}
                className="h-8 w-24 rounded-lg border border-slate-200 bg-slate-50/50 pl-6 pr-2 text-xs text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-500 focus:bg-white focus:ring-1 focus:ring-amber-500/25 focus-visible:outline-none"
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Active Filter Pills */}
      {activeFilterPills.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
          <span className="text-[11px] font-semibold text-slate-400">Filtering by:</span>
          {activeFilterPills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={pill.onRemove}
              aria-label={`Remove filter ${pill.label}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              title="Click to remove filter"
            >
              <span>{pill.label}</span>
              <AppIcon name="xmark" className="text-[9px] opacity-70" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
});

FilterBar.displayName = "FilterBar";
