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

export type UseMainSectionOptions<T> = {
  activeType: MainSectionType;
  dataList?: T[];
  fetchData?: (signal: AbortSignal) => Promise<T[]>;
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

function parseUrlFilterParams(): {
  query: string;
  category: string;
  rating: number;
  minPrice: number;
  maxPrice: number;
} {
  if (typeof window === "undefined") {
    return { query: "", category: "all", rating: 0, minPrice: 0, maxPrice: 0 };
  }

  const params = new URLSearchParams(window.location.search);
  const q = params.get("q") ?? "";
  const cat = params.get("category") ?? "all";
  const r = Number(params.get("rating"));
  const pMin = Number(params.get("minPrice"));
  const pMax = Number(params.get("maxPrice"));

  return {
    query: q,
    category: cat,
    rating: Number.isFinite(r) && r > 0 ? r : 0,
    minPrice: Number.isFinite(pMin) && pMin > 0 ? pMin : 0,
    maxPrice: Number.isFinite(pMax) && pMax > 0 ? pMax : 0,
  };
}

export function useMainSection<T>({
  activeType,
  dataList = [],
  fetchData,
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
  // Single-pass initial URL parameter extraction
  const [initialParams] = useState(parseUrlFilterParams);

  const [searchQuery, setSearchQuery] = useState(initialParams.query);
  const [sortBy, setSortBy] = useState(sortOptions[0]?.value ?? "relevance");
  const [activeCategory, setActiveCategory] = useState(initialParams.category);
  const [minRating, setMinRating] = useState(initialParams.rating);
  const [priceMin, setPriceMin] = useState(initialParams.minPrice);
  const [priceMax, setPriceMax] = useState(initialParams.maxPrice);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [maxItemsPerPage, setMaxItemsPerPage] = useState(defaultItemsPerPage);

  // Async data fetching with AbortController to prevent race conditions and leaks
  const [asyncData, setAsyncData] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<Error | null>(null);

  useEffect(() => {
    if (!fetchData) {
      return;
    }

    const controller = new AbortController();
    let isMounted = true;

    queueMicrotask(() => {
      if (isMounted && !controller.signal.aborted) {
        setIsLoading(true);
        setFetchError(null);
      }
    });

    fetchData(controller.signal)
      .then((data) => {
        if (isMounted && !controller.signal.aborted) {
          setAsyncData(data);
          setIsLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (isMounted && !controller.signal.aborted) {
          setFetchError(error instanceof Error ? error : new Error(String(error)));
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [fetchData]);

  const effectiveDataList = useMemo(() => {
    return asyncData ?? dataList;
  }, [asyncData, dataList]);

  // Synchronize browser history navigation (popstate) without redundant URL parsing
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const { query, category, rating, minPrice, maxPrice } = parseUrlFilterParams();
      setSearchQuery((previous) => (previous === query ? previous : query));
      setActiveCategory((previous) => (previous === category ? previous : category));
      setMinRating((previous) => (previous === rating ? previous : rating));
      setPriceMin((previous) => (previous === minPrice ? previous : minPrice));
      setPriceMax((previous) => (previous === maxPrice ? previous : maxPrice));
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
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

  // Stage 1: Fine-grained memoization for filtering
  const filteredItems = useMemo(() => {
    const trimmedQuery = searchQuery.trim().toLowerCase();

    return effectiveDataList.filter((item) => {
      if (trimmedQuery) {
        const haystack = resolvedSearchText(item).toLowerCase();
        if (!haystack.includes(trimmedQuery)) {
          return false;
        }
      }

      if (minRating > 0 && resolvedRating(item) < minRating) {
        return false;
      }

      if (supportsCategoryFilter && activeCategory !== "all") {
        const categoryKey = resolvedCategory(item).trim().toLowerCase();
        if (!categoryKey || categoryKey !== activeCategory) {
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
    });
  }, [
    effectiveDataList,
    searchQuery,
    minRating,
    supportsCategoryFilter,
    activeCategory,
    supportsPriceFilter,
    priceMin,
    priceMax,
    supportsAvailabilityFilter,
    availableOnly,
    resolvedSearchText,
    resolvedRating,
    resolvedCategory,
    resolvedPrice,
    resolvedAvailability,
  ]);

  // Stage 2: Fine-grained memoization for sorting (re-sorts without re-filtering)
  const sortedItems = useMemo(() => {
    if (sortBy === "relevance") {
      return filteredItems;
    }

    const itemsCopy = [...filteredItems];

    if (sortBy === "rating_high") {
      return itemsCopy.sort((a, b) => resolvedRating(b) - resolvedRating(a));
    }

    if (sortBy === "price_low_high") {
      return itemsCopy.sort(
        (a, b) => (resolvedPrice(a) ?? Number.MAX_SAFE_INTEGER) - (resolvedPrice(b) ?? Number.MAX_SAFE_INTEGER),
      );
    }

    if (sortBy === "price_high_low") {
      return itemsCopy.sort((a, b) => (resolvedPrice(b) ?? 0) - (resolvedPrice(a) ?? 0));
    }

    if (sortBy === "name_az") {
      return itemsCopy.sort((a, b) => resolvedSearchText(a).localeCompare(resolvedSearchText(b)));
    }

    return itemsCopy;
  }, [filteredItems, sortBy, resolvedRating, resolvedPrice, resolvedSearchText]);

  const cardsPerPage = useMemo(() => {
    return Math.max(1, maxItemsPerPage || defaultItemsPerPage);
  }, [defaultItemsPerPage, maxItemsPerPage]);

  // Stage 3: Fine-grained memoization for pagination (slices without re-filtering or re-sorting)
  const totalCount = sortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / cardsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * cardsPerPage;

  const pageItems = useMemo(() => {
    return sortedItems.slice(pageStart, pageStart + cardsPerPage);
  }, [sortedItems, pageStart, cardsPerPage]);

  const showingStart = totalCount === 0 ? 0 : pageStart + 1;
  const showingEnd = pageStart + pageItems.length;

  const resolvedCategoryOptions = useMemo(() => {
    if (!supportsCategoryFilter) {
      return [];
    }

    if (categoryOptions && categoryOptions.length > 0) {
      return categoryOptions;
    }

    const uniqueCategories = Array.from(
      new Set(
        effectiveDataList
          .map((item) => resolvedCategory(item).trim().toLowerCase())
          .filter(Boolean),
      ),
    );

    return [
      { value: "all", label: "All Categories" },
      ...uniqueCategories.map((value) => ({
        value,
        label: value
          .split(/[_\s]+/)
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(" "),
      })),
    ];
  }, [categoryOptions, effectiveDataList, resolvedCategory, supportsCategoryFilter]);

  const title = TITLES[activeType];
  const noun = NOUNS[activeType];
  const breadcrumbs = useMemo(() => ["Home", title.replace(/^All\s+/, "")], [title]);

  return useMemo(
    () => ({
      title,
      noun,
      breadcrumbs,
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
      isLoading,
      fetchError,
    }),
    [
      title,
      noun,
      breadcrumbs,
      searchQuery,
      sortBy,
      sortOptions,
      activeCategory,
      resolvedCategoryOptions,
      minRating,
      supportsCategoryFilter,
      availableOnly,
      supportsPriceFilter,
      supportsAvailabilityFilter,
      priceMin,
      priceMax,
      safePage,
      cardsPerPage,
      maxItemsPerPage,
      totalCount,
      totalPages,
      showingStart,
      showingEnd,
      pageItems,
      isLoading,
      fetchError,
    ],
  );
}
