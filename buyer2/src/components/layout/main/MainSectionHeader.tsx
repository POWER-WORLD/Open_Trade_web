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
  searchQuery = "",
  onSearchQueryChange,
  sortBy = "",
  onSortByChange,
  sortOptions = [],
  showCategoryFilter = false,
  activeCategory = "all",
  categoryOptions = [],
  onActiveCategoryChange,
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
    return <header className={`w-full ${className}`}>{children}</header>;
  }

  const breadcrumbsList = breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : ["Home"];

  return (
    <header className={`w-full ${className}`}>
      {showFilterBar && onSearchQueryChange && onSortByChange && onMinRatingChange ? (
        <FilterBar
          breadcrumbs={breadcrumbsList}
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
      ) : (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition-all sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Breadcrumbs items={breadcrumbsList} />

            {onToggleSidebar ? (
              <button
                onClick={onToggleSidebar}
                type="button"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 lg:hidden"
              >
                <i className="fa-solid fa-sliders text-[10px]" />
                {sidebarToggleLabel}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}

export default MainSectionHeader;