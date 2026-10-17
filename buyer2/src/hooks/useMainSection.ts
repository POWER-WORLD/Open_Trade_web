"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export type MainSectionType = "shops" | "products" | "providers" | "services";

export type MainSectionSortOption = {
  value: string;
  label: string;
};

export type MainSectionCategoryOption = {
  value: string;
  label: string;
};

type UseMainSectionOptions<T> = {
  activeType: MainSectionType;
  dataList: T[];
  defaultItemsPerPage?: number;
  sortOptions?: MainSectionSortOption[];
  categoryOptions?: MainSectionCategoryOption[];
  supportsCategoryFilter?: boolean;
  supportsPriceFilter?: boolean;
  supportsAvailabilityFilter?: boolean;
  getSearchText?: (item: T) => string;
  getCategory?: (item: T) => string | undefined;
  getPrice?: (item: T) => number | undefined;
  getRating?: (item: T) => number | undefined;
  getAvailability?: (item: T) => boolean | undefined;
};

const TITLES: Record<MainSectionType, string> = {
  shops: "All Shops",
  products: "All Products",
  providers: "All Providers",
  services: "All Services",
};

const NOUNS: Record<MainSectionType, string> = {
  shops: "shops",
  products: "products",
  providers: "providers",
  services: "services",
};

const DEFAULT_SORT_OPTIONS: MainSectionSortOption[] = [
  { value: "relevance", label: "Relevance" },
  { value: "rating_high", label: "Rating" },
  { value: "price_low_high", label: "Price: Low to High" },
  { value: "price_high_low", label: "Price: High to Low" },
  { value: "name_az", label: "Name: A to Z" },
];

export function useMainSection<T>({
  activeType,
  dataList,
  defaultItemsPerPage = 10,
  sortOptions = DEFAULT_SORT_OPTIONS,
  categoryOptions,
  supportsCategoryFilter = false,
  supportsPriceFilter = false,
  supportsAvailabilityFilter = false,
  getSearchText,
  getCategory,
  getPrice,
  getRating,
  getAvailability,
}: UseMainSectionOptions<T>) {
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") ?? "";
  });
  const [sortBy, setSortBy] = useState(sortOptions[0]?.value ?? "relevance");
  const [activeCategory, setActiveCategory] = useState(() => {
    if (typeof window === "undefined") return "all";
    return new URLSearchParams(window.location.search).get("category") ?? "all";
  });
  const [minRating, setMinRating] = useState(() => {
    if (typeof window === "undefined") return 0;
    const r = Number(new URLSearchParams(window.location.search).get("rating"));
    return Number.isFinite(r) && r > 0 ? r : 0;
  });
  const [priceMin, setPriceMin] = useState(() => {
    if (typeof window === "undefined") return 0;
    const p = Number(new URLSearchParams(window.location.search).get("minPrice"));
    return Number.isFinite(p) && p > 0 ? p : 0;
  });
  const [priceMax, setPriceMax] = useState(() => {
    if (typeof window === "undefined") return 0;
    const p = Number(new URLSearchParams(window.location.search).get("maxPrice"));
    return Number.isFinite(p) && p > 0 ? p : 0;
  });
  const [availableOnly, setAvailableOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [maxItemsPerPage, setMaxItemsPerPage] = useState(defaultItemsPerPage);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("q");
      if (q !== null) setSearchQuery(q);

      const cat = params.get("category");
      if (cat !== null) setActiveCategory(cat);

      const r = Number(params.get("rating"));
      if (Number.isFinite(r) && r >= 0) setMinRating(r);

      const pMin = Number(params.get("minPrice"));
      if (Number.isFinite(pMin) && pMin >= 0) setPriceMin(pMin);

      const pMax = Number(params.get("maxPrice"));
      if (Number.isFinite(pMax) && pMax >= 0) setPriceMax(pMax);
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const resolvedSearchText = useCallback(
    (item: T) => {
      if (getSearchText) {
        return getSearchText(item);
      }

      return JSON.stringify(item);
    },
    [getSearchText],
  );

  const resolvedRating = useCallback(
    (item: T) => {
      if (getRating) {
        return getRating(item) ?? 0;
      }

      return 0;
    },
    [getRating],
  );

  const resolvedCategory = useCallback(
    (item: T) => {
      if (getCategory) {
        return getCategory(item) ?? "";
      }

      return "";
    },
    [getCategory],
  );

  const resolvedPrice = useCallback(
    (item: T) => {
      if (getPrice) {
        return getPrice(item);
      }

      return undefined;
    },
    [getPrice],
  );

  const resolvedAvailability = useCallback(
    (item: T) => {
      if (getAvailability) {
        return getAvailability(item) ?? false;
      }

      return false;
    },
    [getAvailability],
  );

  const filteredAndSorted = useMemo(
    () =>
      dataList
        .filter((item) => {
          if (searchQuery) {
            const q = searchQuery.trim().toLowerCase();
            const haystack = resolvedSearchText(item).toLowerCase();
            if (!haystack.includes(q)) {
              return false;
            }
          }

          if (minRating > 0 && resolvedRating(item) < minRating) {
            return false;
          }

          if (supportsCategoryFilter && activeCategory !== "all") {
            const category_key = resolvedCategory(item).trim().toLowerCase();
            if (!category_key || category_key !== activeCategory) {
              return false;
            }
          }

          if (supportsPriceFilter) {
            const price = resolvedPrice(item);
            if (typeof price === "number") {
              if (priceMin > 0 && price < priceMin) {
                return false;
              }
              if (priceMax > 0 && price > priceMax) {
                return false;
              }
            }
          }

          if (supportsAvailabilityFilter && availableOnly && !resolvedAvailability(item)) {
            return false;
          }

          return true;
        })
        .sort((a, b) => {
          if (sortBy === "rating_high") {
            return resolvedRating(b) - resolvedRating(a);
          }

          if (sortBy === "price_low_high") {
            return (resolvedPrice(a) ?? Number.MAX_SAFE_INTEGER) - (resolvedPrice(b) ?? Number.MAX_SAFE_INTEGER);
          }

          if (sortBy === "price_high_low") {
            return (resolvedPrice(b) ?? 0) - (resolvedPrice(a) ?? 0);
          }

          if (sortBy === "name_az") {
            return resolvedSearchText(a).localeCompare(resolvedSearchText(b));
          }

          return 0;
        }),
    [
      activeCategory,
      availableOnly,
      dataList,
      minRating,
      priceMax,
      priceMin,
      searchQuery,
      sortBy,
      supportsAvailabilityFilter,
      supportsCategoryFilter,
      supportsPriceFilter,
      resolvedAvailability,
      resolvedCategory,
      resolvedPrice,
      resolvedRating,
      resolvedSearchText,
    ],
  );

  const cardsPerPage = useMemo(() => {
    return Math.max(1, maxItemsPerPage || defaultItemsPerPage);
  }, [defaultItemsPerPage, maxItemsPerPage]);

  const totalCount = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / cardsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * cardsPerPage;
  const pageItems = filteredAndSorted.slice(pageStart, pageStart + cardsPerPage);

  const showingStart = totalCount === 0 ? 0 : pageStart + 1;
  const showingEnd = pageStart + pageItems.length;

  const resolvedCategoryOptions = supportsCategoryFilter
    ? [
        { value: "all", label: "All Categories" },
        ...(categoryOptions ??
          Array.from(new Set(dataList.map((item) => resolvedCategory(item).trim().toLowerCase()).filter(Boolean))).map((value) => ({
            value,
            label: value
              .split(/[_\s]+/)
              .filter(Boolean)
              .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
              .join(" "),
          }))),
      ]
    : [];

  return {
    title: TITLES[activeType],
    noun: NOUNS[activeType],
    breadcrumbs: ["Home", TITLES[activeType].replace(/^All\s+/, "")],
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    sortOptions,
    activeCategory,
    setActiveCategory,
    categoryOptions: resolvedCategoryOptions,
    minRating,
    setMinRating,
    supportsCategoryFilter,
    availableOnly,
    setAvailableOnly,
    supportsPriceFilter,
    supportsAvailabilityFilter,
    priceMin,
    setPriceMin,
    priceMax,
    setPriceMax,
    currentPage: safePage,
    setCurrentPage,
    itemsPerPage: cardsPerPage,
    maxItemsPerPage,
    setItemsPerPage: setMaxItemsPerPage,
    totalCount,
    totalPages,
    showingStart,
    showingEnd,
    pageItems,
  };
}
