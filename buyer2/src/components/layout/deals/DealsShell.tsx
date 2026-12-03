"use client";

import { memo, useCallback, useId, useState } from "react";

import { DealsOnProducts } from "@/components/layout/deals/DealsOnProducts";
import { DealsOnServices } from "@/components/layout/deals/DealsOnServices";
import { DEFAULT_DEALS_FILTERS } from "@/components/layout/deals/dealsFilterTypes";
import type { DealsFilterState, DealsSortBy } from "@/components/layout/deals/dealsFilterTypes";
import type { ProductData } from "@/types/product";
import type { ServiceData } from "@/types/service";
import { AppIcon } from "@/components/ui/AppIcon";

export interface DealsShellProps {
  productsData: ProductData[];
  servicesData: ServiceData[];
  className?: string;
}

export type DealsTab = "products" | "services";

export const DealsShell = memo(function DealsShell({ productsData, servicesData, className = "" }: DealsShellProps) {
  const [activeTab, setActiveTab] = useState<DealsTab>("products");
  const [filters, setFilters] = useState<DealsFilterState>(DEFAULT_DEALS_FILTERS);

  const searchInputId = useId();
  const discountSelectId = useId();
  const ratingSelectId = useId();
  const sortSelectId = useId();

  const availabilityLabel = activeTab === "products" ? "In stock only" : "Available now only";

  const updateSortBy = useCallback((value: string) => {
    setFilters((current) => ({
      ...current,
      sortBy: value as DealsSortBy,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_DEALS_FILTERS });
  }, []);

  const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setFilters((current) => ({ ...current, searchQuery: value }));
  }, []);

  const handleClearSearch = useCallback(() => {
    setFilters((current) => ({ ...current, searchQuery: "" }));
  }, []);

  const handleDiscountChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(event.target.value);
    setFilters((current) => ({ ...current, minDiscount: value }));
  }, []);

  const handleRatingChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(event.target.value);
    setFilters((current) => ({ ...current, minRating: value }));
  }, []);

  const handleToggleAvailability = useCallback(() => {
    setFilters((current) => ({ ...current, showAvailableOnly: !current.showAvailableOnly }));
  }, []);

  const handleSelectTabProducts = useCallback(() => setActiveTab("products"), []);
  const handleSelectTabServices = useCallback(() => setActiveTab("services"), []);

  return (
    <section
      role="region"
      aria-label="Marketplace Deals"
      className={`bg-slate-50/60 py-5 sm:py-6 lg:py-8 ${className}`.trim()}
    >
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        {/* Header & Control Surface */}
        <header className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-red-300/80 bg-gradient-to-r from-red-50 to-orange-50 px-3 py-0.5 text-xs font-black uppercase tracking-wider text-red-900 shadow-2xs">
                <AppIcon name="bolt" className="text-red-600 text-xs" aria-hidden="true" />
                <span>Massive Savings</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-[2rem]">
                Today&apos;s Hot Deals
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-600 max-w-2xl leading-relaxed">
                Unlock exclusive limited-time discounts starting at 40% off across top-rated products and professional services.
              </p>
            </div>

            {/* Accessible Tab Switcher */}
            <div
              role="tablist"
              aria-label="Deals Category Tabs"
              className="inline-flex rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 shadow-2xs"
            >
              <button
                type="button"
                role="tab"
                id="tab-deal-products"
                aria-controls="panel-deal-products"
                aria-selected={activeTab === "products"}
                onClick={handleSelectTabProducts}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "products"
                    ? "bg-white text-slate-950 shadow-xs border border-slate-200/60"
                    : "text-slate-600 hover:text-slate-950 hover:bg-white/50"
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500`}
              >
                <AppIcon name="box" className="text-xs text-amber-500" aria-hidden="true" />
                <span>Product Deals</span>
              </button>
              <button
                type="button"
                role="tab"
                id="tab-deal-services"
                aria-controls="panel-deal-services"
                aria-selected={activeTab === "services"}
                onClick={handleSelectTabServices}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "services"
                    ? "bg-white text-slate-950 shadow-xs border border-slate-200/60"
                    : "text-slate-600 hover:text-slate-950 hover:bg-white/50"
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500`}
              >
                <AppIcon name="screwdriver-wrench" className="text-xs text-amber-500" aria-hidden="true" />
                <span>Service Deals</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6 pt-3 border-t border-slate-100">
            {/* Search Input */}
            <div className="relative block sm:col-span-2 lg:col-span-2">
              <label
                htmlFor={searchInputId}
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Search Offers
              </label>
              <div className="relative">
                <AppIcon
                  name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                  aria-hidden="true" />
                <input
                  id={searchInputId}
                  type="text"
                  value={filters.searchQuery}
                  onChange={handleSearchChange}
                  placeholder={
                    activeTab === "products"
                      ? "Search discounted products by name or brand..."
                      : "Search discounted services by title or skill..."
                  }
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-xs sm:text-sm text-slate-700 outline-none transition focus:border-amber-400 focus:bg-white focus:ring-2 focus:ring-amber-400/30"
                />
                {filters.searchQuery ? (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={handleClearSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <AppIcon name="xmark" className="text-xs" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Min Discount Select */}
            <div>
              <label
                htmlFor={discountSelectId}
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Min Discount
              </label>
              <select
                id={discountSelectId}
                value={filters.minDiscount}
                onChange={handleDiscountChange}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
              >
                {[40, 50, 60, 70, 80].map((option) => (
                  <option key={option} value={option}>
                    {option}%+ OFF
                  </option>
                ))}
              </select>
            </div>

            {/* Min Rating Select */}
            <div>
              <label
                htmlFor={ratingSelectId}
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Min Rating
              </label>
              <select
                id={ratingSelectId}
                value={filters.minRating}
                onChange={handleRatingChange}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
              >
                <option value={0}>Any Rating</option>
                <option value={3}>3.0+ Stars</option>
                <option value={4}>4.0+ Stars</option>
                <option value={4.5}>4.5+ Stars</option>
              </select>
            </div>

            {/* Sort & Quick Toggles */}
            <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-2">
              <div className="min-w-[140px] flex-1">
                <label
                  htmlFor={sortSelectId}
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  Sort By
                </label>
                <select
                  id={sortSelectId}
                  value={filters.sortBy}
                  onChange={(event) => updateSortBy(event.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 outline-none transition hover:border-slate-300 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
                >
                  <option value="discount_desc">Biggest Discount</option>
                  <option value="rating_desc">Top Rated</option>
                  <option value="price_low_high">Price: Low to High</option>
                  <option value="price_high_low">Price: High to Low</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleToggleAvailability}
                aria-pressed={filters.showAvailableOnly}
                className={`h-9 shrink-0 rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  filters.showAvailableOnly
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-2xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {availabilityLabel}
              </button>

              <button
                type="button"
                onClick={resetFilters}
                className="h-9 shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <AppIcon name="rotate-left" className="mr-1 text-[11px]" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        </header>

        {/* Tab Panels */}
        <section
          role="tabpanel"
          id={`panel-deal-${activeTab}`}
          aria-labelledby={`tab-deal-${activeTab}`}
          className="min-h-[16rem] rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs transition-all duration-300"
        >
          {activeTab === "products" ? (
            <DealsOnProducts productsData={productsData} filters={filters} onResetFilters={resetFilters} />
          ) : (
            <DealsOnServices servicesData={servicesData} filters={filters} onResetFilters={resetFilters} />
          )}
        </section>
      </div>
    </section>
  );
});

export default DealsShell;
