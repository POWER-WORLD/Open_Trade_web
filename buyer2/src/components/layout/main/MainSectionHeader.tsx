import { memo, type ReactNode } from "react";

import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { FilterBar } from "@/components/shared/FilterBar";
import type { MainSectionCategoriesOption, MainSectionSortOption } from "@/hooks/useMainSection";
import { AppIcon } from "@/components/ui/AppIcon";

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
  showCategoriesFilter?: boolean;
  activeCategories?: string[];
  categoriesOptions?: MainSectionCategoriesOption[];
  onActiveCategoriesChange?: (values: string[]) => void;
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

export const MainSectionHeader = memo(function MainSectionHeader({
  children,
  className = "",
  breadcrumbs,
  title,
  totalCount,
  visibleStart,
  visibleCount,
  nounLabel = "items",
  searchQuery = "",
  onSearchQueryChange,
  sortBy = "",
  onSortByChange,
  sortOptions = [],
  showCategoriesFilter = false,
  activeCategories = [],
  categoriesOptions = [],
  onActiveCategoriesChange,
  minRating = 0,
  onMinRatingChange,
  showRatingFilter = true,
  showAvailabilityFilter = false,
  availableOnly = false,
  onAvailableOnlyChange,
  showPriceFilter = false,
  priceMin = 0,
  onPriceMinChange,
  priceMax = 0,
  onPriceMaxChange,
  onToggleSidebar,
  sidebarToggleLabel = "Filters",
  contextSlot,
  showFilterBar = false,
  onResetFilters,
}: MainSectionHeaderProps) {
  if (children) {
    return <header className={`w-full ${className}`.trim()}>{children}</header>;
  }

  const breadcrumbsList = breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : ["Home"];

  return (
    <header className={`w-full space-y-3 ${className}`.trim()}>
      {showFilterBar && onSearchQueryChange && onSortByChange && onMinRatingChange ? (
        <FilterBar
          breadcrumbs={breadcrumbsList}
          searchQuery={searchQuery}
          onSearchQueryChange={onSearchQueryChange}
          sortBy={sortBy}
          onSortByChange={onSortByChange}
          sortOptions={sortOptions}
          showCategoriesFilter={showCategoriesFilter}
          activeCategories={activeCategories}
          categoriesOptions={categoriesOptions}
          onActiveCategoriesChange={onActiveCategoriesChange}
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
      ) : (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition-all sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Breadcrumbs items={breadcrumbsList} />
              {title ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                    {title}
                  </h1>
                  {typeof totalCount === "number" ? (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 border border-slate-200">
                      {totalCount.toLocaleString()} {nounLabel}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {contextSlot}

              {onToggleSidebar ? (
                <button
                  onClick={onToggleSidebar}
                  type="button"
                  aria-label={`Toggle ${sidebarToggleLabel}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 lg:hidden"
                >
                  <AppIcon name="sliders" className="text-xs text-amber-500" aria-hidden="true" />
                  <span>{sidebarToggleLabel}</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Screen reader announcement for listing count */}
      {typeof totalCount === "number" && typeof visibleStart === "number" && typeof visibleCount === "number" ? (
        <div aria-live="polite" className="sr-only">
          Showing {visibleStart} to {visibleCount} of {totalCount} {nounLabel}
        </div>
      ) : null}
    </header>
  );
});

MainSectionHeader.displayName = "MainSectionHeader";

export default MainSectionHeader;
