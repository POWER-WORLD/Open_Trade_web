import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { FilterBar } from "@/components/shared/FilterBar";
import type { MainSectionCategoryOption, MainSectionSortOption } from "@/hooks/useMainSection";

export interface MainSectionHeaderProps {
  children?: ReactNode;
  className?: string;
  breadcrumbs?: string[];
  title?: string;
  totalCount?: number;
  visibleStart?: number;
  visibleCount?: number;
  nounLabel?: string;
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  sortBy?: string;
  onSortByChange?: (value: string) => void;
  sortOptions?: MainSectionSortOption[];
  showCategoryFilter?: boolean;
  activeCategory?: string;
  categoryOptions?: MainSectionCategoryOption[];
  onActiveCategoryChange?: (value: string) => void;
  minRating?: number;
  onMinRatingChange?: (value: number) => void;
  showRatingFilter?: boolean;
  showAvailabilityFilter?: boolean;
  availableOnly?: boolean;
  onAvailableOnlyChange?: (value: boolean) => void;
  showPriceFilter?: boolean;
  priceMin?: number;
  onPriceMinChange?: (value: number) => void;
  priceMax?: number;
  onPriceMaxChange?: (value: number) => void;
  onToggleSidebar?: () => void;
  sidebarToggleLabel?: string;
  contextSlot?: ReactNode;
  showFilterBar?: boolean;
  onResetFilters?: () => void;
}

export function MainSectionHeader({
  children,
  className = "",
  breadcrumbs,
  title,
  totalCount,
  visibleStart,
  visibleCount,
  nounLabel,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  sortOptions,
  showCategoryFilter,
  activeCategory,
  categoryOptions,
  onActiveCategoryChange,
  minRating,
  onMinRatingChange,
  showRatingFilter,
  showAvailabilityFilter,
  availableOnly,
  onAvailableOnlyChange,
  showPriceFilter,
  priceMin,
  onPriceMinChange,
  priceMax,
  onPriceMaxChange,
  onToggleSidebar,
  sidebarToggleLabel,
  contextSlot,
  showFilterBar = false,
  onResetFilters,
}: MainSectionHeaderProps) {
  if (!children) {
    const hasUniversalConfig =
      title &&
      typeof totalCount === "number" &&
      typeof visibleStart === "number" &&
      typeof visibleCount === "number" &&
      typeof searchQuery === "string" &&
      onSearchQueryChange &&
      typeof sortBy === "string" &&
      onSortByChange &&
      sortOptions &&
      typeof minRating === "number" &&
      onMinRatingChange;

    if (!hasUniversalConfig) {
      return null;
    }

    return (
      <header className={`w-full space-y-2.5 lg:space-y-3 ${className}`}>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <Breadcrumbs items={breadcrumbs ?? ["Home"]} />
              <h2 className="text-lg font-semibold text-slate-900 sm:text-xl lg:text-[1.15rem]">{title}</h2>
              {contextSlot ? <div className="pt-1">{contextSlot}</div> : null}
            </div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-slate-500 lg:text-[13px]">
                {totalCount === 0 ? "Showing 0 results" : `Showing ${visibleStart}-${visibleCount} of ${totalCount}`} {nounLabel ?? "results"}
              </p>
              {!showFilterBar && onToggleSidebar ? (
                <button
                  onClick={onToggleSidebar}
                  type="button"
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden"
                >
                  <i className="fa-solid fa-sliders text-[10px]" />
                  {sidebarToggleLabel ?? "Filters"}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {showFilterBar ? (
          <FilterBar
            searchQuery={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
            sortBy={sortBy}
            onSortByChange={onSortByChange}
            sortOptions={sortOptions}
            showCategoryFilter={showCategoryFilter}
            activeCategory={activeCategory}
            categoryOptions={categoryOptions}
            onActiveCategoryChange={onActiveCategoryChange}
            minRating={minRating}
            onMinRatingChange={onMinRatingChange}
            showRatingFilter={showRatingFilter}
            showAvailabilityFilter={showAvailabilityFilter}
            availableOnly={availableOnly}
            onAvailableOnlyChange={onAvailableOnlyChange}
            showPriceFilter={showPriceFilter}
            priceMin={priceMin}
            onPriceMinChange={onPriceMinChange}
            priceMax={priceMax}
            onPriceMaxChange={onPriceMaxChange}
            onToggleSidebar={onToggleSidebar}
            sidebarToggleLabel={sidebarToggleLabel}
            onResetFilters={onResetFilters}
          />
        ) : null}
      </header>
    );
  }

  return <header className={`w-full ${className}`}>{children}</header>;
}