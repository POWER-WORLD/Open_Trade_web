"use client";

import { useMemo, useState } from "react";

import { DealsOnProducts } from "@/components/layout/deals/DealsOnProducts";
import { DealsOnServices } from "@/components/layout/deals/DealsOnServices";
import { DEFAULT_DEALS_FILTERS } from "@/components/layout/deals/dealsFilterTypes";
import type { DealsFilterState, DealsSortBy } from "@/components/layout/deals/dealsFilterTypes";
import type { ProductData } from "@/types/product";
import type { ServiceData } from "@/types/service";

type DealsShellProps = {
  productsData: ProductData[];
  servicesData: ServiceData[];
};

type DealsTab = "products" | "services";

export function DealsShell({ productsData, servicesData }: DealsShellProps) {
  const [activeTab, setActiveTab] = useState<DealsTab>("products");
  const [filters, setFilters] = useState<DealsFilterState>(DEFAULT_DEALS_FILTERS);

  const sectionTitle = useMemo(
    () => (activeTab === "products" ? "DealsOnProducts" : "DealsOnServices"),
    [activeTab],
  );

  const availabilityLabel = activeTab === "products" ? "In stock only" : "Available now only";

  const updateSortBy = (value: string) => {
    setFilters((current) => ({
      ...current,
      sortBy: value as DealsSortBy,
    }));
  };

  const resetFilters = () => {
    setFilters({ ...DEFAULT_DEALS_FILTERS });
  };

  return (
    <section className="bg-slate-50 py-5 sm:py-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Marketplace Savings</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Deals</h1>
              <p className="mt-1 text-sm text-slate-600 sm:text-base">Browse high-discount offers across products and services.</p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all sm:px-4 ${
                  activeTab === "products"
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                DealsOnProducts
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("services")}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all sm:px-4 ${
                  activeTab === "services"
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                    : "text-slate-600 hover:bg-white hover:text-slate-900"
                }`}
              >
                DealsOnServices
              </button>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <label className="relative block lg:col-span-2">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Search</span>
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-[34px] text-xs text-slate-400" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(event) => {
                  const value = event.target.value;
                  setFilters((current) => ({ ...current, searchQuery: value }));
                }}
                placeholder={activeTab === "products" ? "Search product deals" : "Search service deals"}
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-slate-200"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Min Discount</span>
              <select
                value={filters.minDiscount}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setFilters((current) => ({ ...current, minDiscount: value }));
                }}
                className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              >
                {[40, 50, 60, 70, 80].map((option) => (
                  <option key={option} value={option}>
                    {option}%+
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Min Rating</span>
              <select
                value={filters.minRating}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setFilters((current) => ({ ...current, minRating: value }));
                }}
                className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
              >
                {[0, 3, 4, 4.5].map((option) => (
                  <option key={option} value={option}>
                    {option === 0 ? "Any" : `${option}+ stars`}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Sort</span>
                <select
                  value={filters.sortBy}
                  onChange={(event) => updateSortBy(event.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none transition focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                >
                  <option value="discount_desc">Biggest Discount</option>
                  <option value="rating_desc">Top Rated</option>
                  <option value="price_low_high">Price: Low to High</option>
                  <option value="price_high_low">Price: High to Low</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilters((current) => ({ ...current, showAvailableOnly: !current.showAvailableOnly }));
                }}
                className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${filters.showAvailableOnly ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
              >
                {availabilityLabel}
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300"
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        <section className="min-h-[16rem] rounded-2xl border border-slate-200 bg-white p-3.5 transition-all duration-300 sm:p-4">
          <div key={sectionTitle} className="transition-opacity duration-200">
            {activeTab === "products" ? (
              <DealsOnProducts productsData={productsData} filters={filters} />
            ) : (
              <DealsOnServices servicesData={servicesData} filters={filters} />
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
