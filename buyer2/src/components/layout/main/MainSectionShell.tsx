import type { ReactNode } from "react";

import { MainSectionCards } from "@/components/layout/main/MainSectionCards";
import { MainSectionFooter } from "@/components/layout/main/MainSectionFooter";
import { MainSectionHeader } from "@/components/layout/main/MainSectionHeader";
import { MAIN_SECTION_SHELL_MAX_WIDTH_CLASS } from "@/constants/cardLayout";
import type { MainSectionCategoryOption, MainSectionSortOption, MainSectionType } from "@/hooks/useMainSection";
import { useMainSection } from "@/hooks/useMainSection";

type MainSectionShellProps<T = unknown> = {
  header?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  mainColSpanClassName?: string;
  cardsClassName?: string;
  enableUniversal?: boolean;
  activeType?: MainSectionType;
  dataList?: T[];
  renderCard?: (item: T, index: number) => ReactNode;
  supportsCategoryFilter?: boolean;
  categoryOptions?: MainSectionCategoryOption[];
  supportsPriceFilter?: boolean;
  supportsAvailabilityFilter?: boolean;
  sortOptions?: MainSectionSortOption[];
  defaultItemsPerPage?: number;
  itemsPerPageOptions?: number[];
  getSearchText?: (item: T) => string;
  getCategory?: (item: T) => string | undefined;
  getPrice?: (item: T) => number | undefined;
  getRating?: (item: T) => number | undefined;
  getAvailability?: (item: T) => boolean | undefined;
  sidebarToggleLabel?: string;
  onToggleSidebar?: () => void;
  emptyState?: ReactNode;
  titleOverride?: string;
  breadcrumbsOverride?: string[];
  nounLabelOverride?: string;
  showCategoryFilter?: boolean;
  showRatingFilter?: boolean;
  showAvailabilityFilter?: boolean;
  headerContext?: ReactNode;
  showFilterBar?: boolean;
};

const defaultEmptyState = (
  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 lg:p-7">No results found for the selected filters.</div>
);

export function MainSectionShell<T = unknown>({
  header,
  children,
  footer,
  mainColSpanClassName = "lg:col-span-10",
  cardsClassName,
  enableUniversal = false,
  activeType,
  dataList,
  renderCard,
  supportsCategoryFilter = false,
  categoryOptions,
  supportsPriceFilter = false,
  supportsAvailabilityFilter = false,
  sortOptions,
  defaultItemsPerPage = 20,
  itemsPerPageOptions = [20, 50, 100],
  getSearchText,
  getCategory,
  getPrice,
  getRating,
  getAvailability,
  sidebarToggleLabel = "Filters",
  onToggleSidebar,
  emptyState = defaultEmptyState,
  titleOverride,
  breadcrumbsOverride,
  nounLabelOverride,
  showCategoryFilter = false,
  showRatingFilter = true,
  showAvailabilityFilter = false,
  headerContext,
  showFilterBar = false,
}: MainSectionShellProps<T>) {
  const resolvedCardsClassName = cardsClassName ? `${MAIN_SECTION_SHELL_MAX_WIDTH_CLASS} ${cardsClassName}` : MAIN_SECTION_SHELL_MAX_WIDTH_CLASS;

  const universalSection = useMainSection({
    activeType: activeType ?? "shops",
    dataList: dataList ?? [],
    defaultItemsPerPage,
    sortOptions,
    categoryOptions,
    supportsCategoryFilter,
    supportsPriceFilter,
    supportsAvailabilityFilter,
    getSearchText,
    getCategory,
    getPrice,
    getRating,
    getAvailability,
  });

  if (enableUniversal && activeType && dataList && renderCard) {
    const renderedCards = universalSection.pageItems.map((item, index) => renderCard(item, index));
    const baseBreadcrumbs = breadcrumbsOverride ?? universalSection.breadcrumbs;
    const hasPageBreadcrumb = baseBreadcrumbs.some((item) => /^Page\s+\d+$/i.test(item));
    const resolvedBreadcrumbs = hasPageBreadcrumb ? baseBreadcrumbs : [...baseBreadcrumbs, `Page ${universalSection.currentPage}`];

    const handleResetFilters = () => {
      universalSection.setSearchQuery("");
      universalSection.setSortBy(universalSection.sortOptions[0]?.value ?? "relevance");
      universalSection.setActiveCategory("all");
      universalSection.setMinRating(0);
      universalSection.setPriceMin(0);
      universalSection.setPriceMax(0);
      universalSection.setAvailableOnly(false);
      universalSection.setCurrentPage(1);
    };

    return (
      <main className={`w-full min-w-0 py-3 sm:py-4 ${mainColSpanClassName} lg:py-5`}>
        <div className="w-full min-w-0 space-y-4 lg:space-y-5">
          <MainSectionHeader
            breadcrumbs={resolvedBreadcrumbs}
            title={titleOverride ?? universalSection.title}
            totalCount={universalSection.totalCount}
            visibleStart={universalSection.showingStart}
            visibleCount={universalSection.showingEnd}
            nounLabel={nounLabelOverride ?? universalSection.noun}
            searchQuery={universalSection.searchQuery}
            onSearchQueryChange={(value) => {
              universalSection.setSearchQuery(value);
              universalSection.setCurrentPage(1);
            }}
            sortBy={universalSection.sortBy}
            onSortByChange={(value) => {
              universalSection.setSortBy(value);
              universalSection.setCurrentPage(1);
            }}
            sortOptions={universalSection.sortOptions}
            showCategoryFilter={showCategoryFilter}
            activeCategory={universalSection.activeCategory}
            categoryOptions={universalSection.categoryOptions}
            onActiveCategoryChange={(value) => {
              universalSection.setActiveCategory(value);
              universalSection.setCurrentPage(1);
            }}
            minRating={universalSection.minRating}
            onMinRatingChange={(value) => {
              universalSection.setMinRating(value);
              universalSection.setCurrentPage(1);
            }}
            showRatingFilter={showRatingFilter}
            showAvailabilityFilter={showAvailabilityFilter}
            availableOnly={universalSection.availableOnly}
            onAvailableOnlyChange={(value) => {
              universalSection.setAvailableOnly(value);
              universalSection.setCurrentPage(1);
            }}
            showPriceFilter={supportsPriceFilter}
            priceMin={universalSection.priceMin}
            onPriceMinChange={(value) => {
              universalSection.setPriceMin(value);
              universalSection.setCurrentPage(1);
            }}
            priceMax={universalSection.priceMax}
            onPriceMaxChange={(value) => {
              universalSection.setPriceMax(value);
              universalSection.setCurrentPage(1);
            }}
            onToggleSidebar={onToggleSidebar}
            sidebarToggleLabel={sidebarToggleLabel}
            contextSlot={headerContext}
            showFilterBar={showFilterBar}
            onResetFilters={handleResetFilters}
          />

          {renderedCards.length > 0 ? (
            <MainSectionCards className={resolvedCardsClassName}>
              {renderedCards}
            </MainSectionCards>
          ) : (
            emptyState
          )}

          <MainSectionFooter
            currentPage={universalSection.currentPage}
            totalPages={universalSection.totalPages}
            onPageChange={universalSection.setCurrentPage}
            itemsPerPage={universalSection.maxItemsPerPage}
            onItemsPerPageChange={(value) => {
              universalSection.setItemsPerPage(value);
              universalSection.setCurrentPage(1);
            }}
            showItemsPerPageSelector
            itemsPerPageOptions={itemsPerPageOptions}
          />
        </div>
      </main>
    );
  }

  return (
    <main className={`w-full min-w-0 py-3 sm:py-4 ${mainColSpanClassName} lg:py-5`}>
      <div className="w-full min-w-0 space-y-4 lg:space-y-5">
        <MainSectionHeader>{header}</MainSectionHeader>
        <MainSectionCards className={resolvedCardsClassName}>{children}</MainSectionCards>
        <MainSectionFooter>{footer}</MainSectionFooter>
      </div>
    </main>
  );
}
