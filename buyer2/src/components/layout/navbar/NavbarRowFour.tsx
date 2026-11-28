"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type NavbarCategory,
  seller_space_categories,
  productCategories,
  serviceCategories,
  serviceProviderCategories,
  populateCategoryCounts,
  resolveShopCategoryCounts,
  resolveProductCategoryCounts,
  resolveServiceCategoryCounts,
  resolveServiceProviderCategoryCounts,
} from "@/components/layout/navbar/navbarCategoryData";
import { useMarketplaceCatalogSafe } from "@/store/marketplaceCategoryContext";
import type { ViewType } from "@/types/navigation";
import type { ShopData } from "@/types/shop";
import type { ProductData } from "@/types/product";
import type { ServiceData } from "@/types/service";
import type { ServiceProviderData } from "@/types/provider";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NavbarRowFourProps {
  viewType: ViewType;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  categoryCounts?: Record<string, number>;
  shopsData?: ShopData[];
  productsData?: ProductData[];
  servicesData?: ServiceData[];
  providersData?: ServiceProviderData[];
}

export const NavbarRowFour = memo(function NavbarRowFour({
  viewType,
  activeCategory,
  onCategoryChange,
  categoryCounts: propCategoryCounts,
  shopsData,
  productsData,
  servicesData,
  providersData,
}: NavbarRowFourProps) {
  const catalogContext = useMarketplaceCatalogSafe();
  const contextCatalogData = catalogContext?.catalogData;
  const contextCatalogCounts = catalogContext?.catalogCounts;

  const [fetchedCategoryCounts, setFetchedCategoryCounts] = useState<Record<string, number> | null>(null);

  // Dynamically resolve category counts from props or context
  const resolvedCategoryCounts = useMemo<Record<string, number> | undefined>(() => {
    if (propCategoryCounts) {
      return propCategoryCounts;
    }

    if (viewType === "shops") {
      if (shopsData && shopsData.length > 0) {
        return resolveShopCategoryCounts(shopsData);
      }
      if (contextCatalogCounts?.shops) {
        return contextCatalogCounts.shops;
      }
      if (contextCatalogData?.shops && contextCatalogData.shops.length > 0) {
        return resolveShopCategoryCounts(contextCatalogData.shops);
      }
    } else if (viewType === "products") {
      if (productsData && productsData.length > 0) {
        return resolveProductCategoryCounts(productsData);
      }
      if (contextCatalogCounts?.products) {
        return contextCatalogCounts.products;
      }
      if (contextCatalogData?.products && contextCatalogData.products.length > 0) {
        return resolveProductCategoryCounts(contextCatalogData.products);
      }
    } else if (viewType === "serviceProviders") {
      if (providersData && providersData.length > 0) {
        return resolveServiceProviderCategoryCounts(providersData);
      }
      if (contextCatalogCounts?.serviceProviders) {
        return contextCatalogCounts.serviceProviders;
      }
      if (contextCatalogData?.providers && contextCatalogData.providers.length > 0) {
        return resolveServiceProviderCategoryCounts(contextCatalogData.providers);
      }
    } else if (viewType === "allServices") {
      if (servicesData && servicesData.length > 0) {
        return resolveServiceCategoryCounts(servicesData);
      }
      if (contextCatalogCounts?.allServices) {
        return contextCatalogCounts.allServices;
      }
      if (contextCatalogData?.services && contextCatalogData.services.length > 0) {
        return resolveServiceCategoryCounts(contextCatalogData.services);
      }
    }

    return undefined;
  }, [
    propCategoryCounts,
    viewType,
    shopsData,
    productsData,
    servicesData,
    providersData,
    contextCatalogCounts,
    contextCatalogData,
  ]);

  // Fetch /api/categories if counts are not yet resolved from props or context
  useEffect(() => {
    if (resolvedCategoryCounts) return;

    let isMounted = true;
    const fetchDynamicCategoryCounts = async () => {
      try {
        const response = await fetch("/api/categories");
        if (!response.ok) return;
        const result = await response.json();
        if (!isMounted) return;

        const data = result?.data;
        if (data) {
          if (viewType === "shops" && data.shopCounts) {
            setFetchedCategoryCounts(data.shopCounts);
          } else if (viewType === "products" && data.productCounts) {
            setFetchedCategoryCounts(data.productCounts);
          } else if (viewType === "allServices" && data.serviceCounts) {
            setFetchedCategoryCounts(data.serviceCounts);
          } else if (viewType === "serviceProviders" && data.providerCounts) {
            setFetchedCategoryCounts(data.providerCounts);
          }
        }
      } catch {
        // Fall back gracefully to honest 0 counts
      }
    };

    fetchDynamicCategoryCounts();

    return () => {
      isMounted = false;
    };
  }, [resolvedCategoryCounts, viewType]);

  const effectiveCounts = resolvedCategoryCounts ?? fetchedCategoryCounts ?? null;

  return (
    <>
      {viewType === "shops" && (
        <NavbarCategoryNav
          categories={seller_space_categories}
          countsMap={effectiveCounts}
          labelSuffix="Shops"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "products" && (
        <NavbarCategoryNav
          categories={productCategories}
          countsMap={effectiveCounts}
          labelSuffix="Products"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "serviceProviders" && (
        <NavbarCategoryNav
          categories={serviceProviderCategories}
          countsMap={effectiveCounts}
          labelSuffix="Providers"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "allServices" && (
        <NavbarCategoryNav
          categories={serviceCategories}
          countsMap={effectiveCounts}
          labelSuffix="Services"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
    </>
  );
});

interface NavbarCategoryNavProps {
  categories: NavbarCategory[];
  countsMap?: Record<string, number> | null;
  labelSuffix: string;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

function getFormattedCategorySuffix(suffix: string, countString?: string | null): string {
  if (countString === "1") {
    if (suffix === "Shops") return "Shop";
    if (suffix === "Products") return "Product";
    if (suffix === "Providers") return "Provider";
    if (suffix === "Services") return "Service";
  }
  return suffix;
}

const NavbarCategoryNav = memo(function NavbarCategoryNav({
  categories,
  countsMap,
  labelSuffix,
  activeCategory,
  onCategoryChange,
}: NavbarCategoryNavProps) {
  const dynamicCategories = useMemo(() => {
    return populateCategoryCounts(categories, countsMap);
  }, [categories, countsMap]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScrollability = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  useEffect(() => {
    checkScrollability();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener("scroll", checkScrollability, { passive: true });
    window.addEventListener("resize", checkScrollability);

    return () => {
      el.removeEventListener("scroll", checkScrollability);
      window.removeEventListener("resize", checkScrollability);
    };
  }, [dynamicCategories, checkScrollability]);

  const scroll = useCallback((direction: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -300 : 300,
      behavior: "smooth",
    });
  }, []);

  return (
    <nav
      id={`navbar-row-4-${labelSuffix.toLowerCase()}`}
      role="region"
      aria-label={`${labelSuffix} categories`}
      className="group sticky top-[var(--navbar-row4-top)] z-30 overflow-hidden border-b border-gray-200/80 bg-white/95 backdrop-blur-md py-1.5 shadow-2xs"
    >
      <div className="relative mx-auto max-w-[1920px] px-3 md:px-4 lg:px-5 xl:px-6">
        {/* Left Arrow Button */}
        <button
          type="button"
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          className={`hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-slate-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-slate-600 transition-all duration-200 translate-x-2 hover:border-amber-400 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer disabled:opacity-0 disabled:pointer-events-none ${
            canScrollLeft ? "group-hover:opacity-100" : "opacity-0"
          }`}
          aria-label={`Scroll ${labelSuffix} categories left`}
        >
          <AppIcon name="chevron-left" className="text-xs" />
        </button>

        {/* Scrollable Container */}
        <div
          ref={scrollRef}
          className="hide-scrollbar flex items-center space-x-2 overflow-x-auto px-0.5 pb-0.5 scroll-smooth overscroll-x-contain"
        >
          {dynamicCategories.map((cat) => {
            const bgGradient = cat.bgFrom ? `bg-gradient-to-br ${cat.bgFrom} ${cat.bgTo}` : "bg-amber-50";
            const iconColor = cat.iconBg ? cat.iconBg.replace("bg-", "text-") : "text-amber-600";
            const isActive = activeCategory === cat.name;

            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                aria-pressed={isActive}
                aria-label={`${cat.name} category`}
                className={`flex items-center space-x-2 sm:space-x-2.5 pr-3.5 pl-1.5 sm:pr-4 sm:pl-2 py-1 sm:py-1.5 rounded-full transition-all whitespace-nowrap border cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95 ${
                  isActive
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs border-transparent"
                    : "bg-white hover:bg-amber-50/50 text-slate-800 border-slate-200/80 hover:border-amber-300 hover:shadow-2xs"
                }`}
              >
                <div
                  className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full ${
                    isActive ? "bg-white/30 text-slate-950" : bgGradient
                  }`}
                >
                  <AppIcon name={`fa-solid ${cat.icon} text-xs sm:text-sm ${isActive ? "text-slate-950" : iconColor}`} />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-xs sm:text-sm font-semibold">{cat.name}</span>
                  {cat.count !== undefined && cat.count !== null && (
                    <span
                      className={`text-[10px] font-normal ${isActive ? "text-slate-900/80" : "text-slate-400"}`}
                    >
                      {cat.count} {getFormattedCategorySuffix(labelSuffix, cat.count)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Arrow Button */}
        <button
          type="button"
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          className={`hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-slate-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-slate-600 transition-all duration-200 -translate-x-2 hover:border-amber-400 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer disabled:opacity-0 disabled:pointer-events-none ${
            canScrollRight ? "group-hover:opacity-100" : "opacity-0"
          }`}
          aria-label={`Scroll ${labelSuffix} categories right`}
        >
          <AppIcon name="chevron-right" className="text-xs" />
        </button>
      </div>
    </nav>
  );
});
