   import { isValidElement, memo, useCallback, useMemo, type ReactNode } from "react";

import { MainSectionCards } from "@/components/layout/main/MainSectionCards";
import { MainSectionFooter } from "@/components/layout/main/MainSectionFooter";
import { MainSectionHeader } from "@/components/layout/main/MainSectionHeader";
import { MAIN_SECTION_SHELL_MAX_WIDTH_CLASS } from "@/constants/cardLayout";
import type { MainSectionCategoriesOption, MainSectionSortOption, MainSectionType } from "@/hooks/useMainSection";
import { useMainSection } from "@/hooks/useMainSection";
import { AppIcon } from "@/components/ui/AppIcon";

export interface MainSectionShellProps<T = unknown> {
  header?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  mainColSpanClassName?: string;
  cardsClassName?: string;
  enableUniversal?: boolean;
  activeType?: MainSectionType;
  dataList?: T[];
  renderCard?: (item: T, index: number) => ReactNode;
  supportsCategoriesFilter?: boolean;
  categoriesOptions?: MainSectionCategoriesOption[];
  supportsPriceFilter?: boolean;
  supportsAvailabilityFilter?: boolean;
  sortOptions?: MainSectionSortOption[];
  defaultItemsPerPage?: number;
  itemsPerPageOptions?: number[];
  getItemKey?: (item: T, index: number) => string | number;
  getSearchText?: (item: T) => string;
  getCategories?: (item: T) => string[] | string | undefined;
  getPrice?: (item: T) => number | undefined;
  getRating?: (item: T) => number | undefined;
  getAvailability?: (item: T) => boolean | undefined;
  sidebarToggleLabel?: string;
  onToggleSidebar?: () => void;
  emptyState?: ReactNode;
  titleOverride?: string;
  breadcrumbsOverride?: string[];
  nounLabelOverride?: string;
  showCategoriesFilter?: boolean;
  showRatingFilter?: boolean;
  showAvailabilityFilter?: boolean;
  headerContext?: ReactNode;
  showFilterBar?: boolean;
}

interface DefaultEmptyStateProps {
  onReset?: () => void;
  message?: string;
}

const DefaultEmptyState = memo(function DefaultEmptyState({
  onReset,
  message = "No matching items found for your selected filters or search terms.",
}: DefaultEmptyStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12"
    >
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50 text-amber-600 shadow-2xs">
        <AppIcon name="magnifying-glass" className="text-xl" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-slate-900 sm:text-lg">No Results Found</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-slate-500 leading-relaxed">
        {message}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <AppIcon name="rotate-left" className="text-[11px]" aria-hidden="true" />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );
});

DefaultEmptyState.displayName = "DefaultEmptyState";

function MainSectionShellBase<T = unknown>({
  header,
  children,
  footer,
  mainColSpanClassName = "lg:col-span-10",
  cardsClassName,
  enableUniversal = false,
  activeType,
  dataList,
  renderCard,
  supportsCategoriesFilter = false,
  categoriesOptions,
  supportsPriceFilter = false,
  supportsAvailabilityFilter = false,
  sortOptions,
  defaultItemsPerPage = 20,
  itemsPerPageOptions = [20, 50, 100],
  getItemKey,
  getSearchText,
  getCategories,
  getPrice,
  getRating,
  getAvailability,
  sidebarToggleLabel = "Filters",
  onToggleSidebar,
  emptyState,
  titleOverride,
  breadcrumbsOverride,
  nounLabelOverride,
  showCategoriesFilter = false,
  showRatingFilter = true,
  showAvailabilityFilter = false,
  headerContext,
  showFilterBar = false,
}: MainSectionShellProps<T>) {
  const resolvedCardsClassName = useMemo(() => {
    return cardsClassName
      ? `${MAIN_SECTION_SHELL_MAX_WIDTH_CLASS} ${cardsClassName}`
      : MAIN_SECTION_SHELL_MAX_WIDTH_CLASS;
  }, [cardsClassName]);

  const universalSection = useMainSection({
    activeType: activeType ?? "shops",
    dataList: dataList ?? [],
    defaultItemsPerPage,
    sortOptions,
    categoriesOptions,
    supportsCategoriesFilter,
    supportsPriceFilter,
    supportsAvailabilityFilter,
    getSearchText,
    getCategories,
    getPrice,
    getRating,
    getAvailability,
  });

  const {
    setSearchQuery,
    setCurrentPage,
    setSortBy,
    setActiveCategories,
    setMinRating,
    setAvailableOnly,
    setPriceMin,
    setPriceMax,
    setItemsPerPage,
    sortOptions: currentSortOptions,
  } = universalSection;

  const handleSearchQueryChange = useCallback((value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  }, [setSearchQuery, setCurrentPage]);

  const handleSortByChange = useCallback((value: string) => {
    setSortBy(value);
    setCurrentPage(1);
  }, [setSortBy, setCurrentPage]);

  const handleActiveCategoriesChange = useCallback((values: string[]) => {
    setActiveCategories(values);
    setCurrentPage(1);
  }, [setActiveCategories, setCurrentPage]);

  const handleMinRatingChange = useCallback((value: number) => {
    setMinRating(value);
    setCurrentPage(1);
  }, [setMinRating, setCurrentPage]);

  const handleAvailableOnlyChange = useCallback((value: boolean) => {
    setAvailableOnly(value);
    setCurrentPage(1);
  }, [setAvailableOnly, setCurrentPage]);

  const handlePriceMinChange = useCallback((value: number) => {
    setPriceMin(value);
    setCurrentPage(1);
  }, [setPriceMin, setCurrentPage]);

  const handlePriceMaxChange = useCallback((value: number) => {
    setPriceMax(value);
    setCurrentPage(1);
  }, [setPriceMax, setCurrentPage]);

  const handleItemsPerPageChange = useCallback((value: number) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  }, [setItemsPerPage, setCurrentPage]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSortBy(currentSortOptions[0]?.value ?? "relevance");
    setActiveCategories([]);
    setMinRating(0);
    setPriceMin(0);
    setPriceMax(0);
    setAvailableOnly(false);
    setCurrentPage(1);
  }, [
    setSearchQuery,
    setSortBy,
    currentSortOptions,
    setActiveCategories,
    setMinRating,
    setPriceMin,
    setPriceMax,
    setAvailableOnly,
    setCurrentPage,
  ]);

  const resolvedBreadcrumbs = useMemo(() => {
    const baseBreadcrumbs = breadcrumbsOverride ?? universalSection.breadcrumbs;
    const hasPageBreadcrumb = baseBreadcrumbs.some((item) => /^Page\s+\d+$/i.test(item));
    return hasPageBreadcrumb
      ? baseBreadcrumbs
      : [...baseBreadcrumbs, `Page ${universalSection.currentPage}`];
  }, [breadcrumbsOverride, universalSection.breadcrumbs, universalSection.currentPage]);

  const renderedEntries = useMemo(() => {
    if (!enableUniversal || !activeType || !dataList || !renderCard) return [];
    return universalSection.pageItems.map((item, index) => {
      const card = renderCard(item, index);
      const explicitKey = getItemKey ? getItemKey(item, index) : null;
      const elementKey = isValidElement(card) && card.key != null ? String(card.key) : null;
      return {
        key: explicitKey ?? elementKey ?? `catalog-card-item-${index}`,
        card,
      };
    });
  }, [enableUniversal, activeType, dataList, renderCard, getItemKey, universalSection.pageItems]);

  if (enableUniversal && activeType && dataList && renderCard) {
    const resolvedEmptyState =
      emptyState ?? (
        <DefaultEmptyState
          onReset={handleResetFilters}
          message="No results found matching your query or selected filters. Try adjusting your parameters or clear filters."
        />
      );

    return (
      <main
        role="main"
        className={`w-full min-w-0 py-3 sm:py-4 ${mainColSpanClassName} lg:py-5`}
      >
        <div className="w-full min-w-0 space-y-4 lg:space-y-5">
          <MainSectionHeader
            breadcrumbs={resolvedBreadcrumbs}
            title={titleOverride ?? universalSection.title}
            totalCount={universalSection.totalCount}
            visibleStart={universalSection.showingStart}
            visibleCount={universalSection.showingEnd}
            nounLabel={nounLabelOverride ?? universalSection.noun}
            searchQuery={universalSection.searchQuery}
            onSearchQueryChange={handleSearchQueryChange}
            sortBy={universalSection.sortBy}
            onSortByChange={handleSortByChange}
            sortOptions={universalSection.sortOptions}
            showCategoriesFilter={showCategoriesFilter}
            activeCategories={universalSection.activeCategories}
            categoriesOptions={universalSection.categoriesOptions}
            onActiveCategoriesChange={handleActiveCategoriesChange}
            minRating={universalSection.minRating}
            onMinRatingChange={handleMinRatingChange}
            showRatingFilter={showRatingFilter}
            showAvailabilityFilter={showAvailabilityFilter}
            availableOnly={universalSection.availableOnly}
            onAvailableOnlyChange={handleAvailableOnlyChange}
            showPriceFilter={supportsPriceFilter}
            priceMin={universalSection.priceMin}
            onPriceMinChange={handlePriceMinChange}
            priceMax={universalSection.priceMax}
            onPriceMaxChange={handlePriceMaxChange}
            onToggleSidebar={onToggleSidebar}
            sidebarToggleLabel={sidebarToggleLabel}
            contextSlot={headerContext}
            showFilterBar={showFilterBar}
            onResetFilters={handleResetFilters}
          />

          {renderedEntries.length > 0 ? (
            <MainSectionCards className={resolvedCardsClassName}>
              {renderedEntries.map((entry, index) => (
                <div
                  key={entry.key}
                  className="h-full w-full animate-fadeInUp"
                  style={{
                    animationDelay: `${Math.min(index * 30, 300)}ms`,
                    animationFillMode: "both",
                  }}
                >
                  {entry.card}
                </div>
              ))}
            </MainSectionCards>
          ) : (
            resolvedEmptyState
          )}

          <MainSectionFooter
            currentPage={universalSection.currentPage}
            totalPages={universalSection.totalPages}
            onPageChange={universalSection.setCurrentPage}
            itemsPerPage={universalSection.maxItemsPerPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            showItemsPerPageSelector
            itemsPerPageOptions={itemsPerPageOptions}
          />
        </div>
      </main>
    );
  }

  return (
    <main
      role="main"
      className={`w-full min-w-0 py-3 sm:py-4 ${mainColSpanClassName} lg:py-5`}
    >
      <div className="w-full min-w-0 space-y-4 lg:space-y-5">
        <MainSectionHeader>{header}</MainSectionHeader>
        <MainSectionCards className={resolvedCardsClassName}>{children}</MainSectionCards>
        <MainSectionFooter>{footer}</MainSectionFooter>
      </div>
    </main>
  );
}

export const MainSectionShell = memo(MainSectionShellBase) as <T = unknown>(
  props: MainSectionShellProps<T>,
) => ReactNode;

export default MainSectionShell;
