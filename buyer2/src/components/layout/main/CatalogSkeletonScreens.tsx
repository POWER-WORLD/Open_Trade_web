import { memo } from "react";

import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";

/**
 * Realistic single Deal Card Skeleton with badge, pricing, and button placeholders.
 */
export const DealCardSkeleton = memo(function DealCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between h-full rounded-[20px] border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4"
    >
      <div>
        {/* Image thumbnail placeholder with Deal discount badge */}
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-slate-100 animate-pulse">
          <div className="absolute left-2.5 top-2.5 h-5 w-16 rounded-full bg-red-200/90" />
        </div>

        {/* Brand / Store row */}
        <div className="mt-3 flex items-center justify-between">
          <div className="h-3 w-20 rounded-md bg-slate-200/80 animate-pulse" />
          <div className="h-3 w-10 rounded-md bg-amber-100 animate-pulse" />
        </div>

        {/* Title (2 lines) */}
        <div className="mt-2 space-y-1.5">
          <div className="h-4 w-full rounded-md bg-slate-200 animate-pulse" />
          <div className="h-4 w-3/4 rounded-md bg-slate-200 animate-pulse" />
        </div>
      </div>

      {/* Pricing & CTA */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-baseline gap-2">
          <div className="h-5 w-16 rounded-md bg-slate-300 animate-pulse" />
          <div className="h-3.5 w-12 rounded-md bg-slate-200 animate-pulse" />
        </div>
        <div className="mt-1.5 h-3 w-28 rounded-md bg-slate-100 animate-pulse" />
        <div className="mt-3 h-8 w-full rounded-xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
});

DealCardSkeleton.displayName = "DealCardSkeleton";

/**
 * Realistic single New Item Card Skeleton with "NEW" badge.
 */
export const NewItemCardSkeleton = memo(function NewItemCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between h-full rounded-[20px] border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4"
    >
      <div>
        {/* Image thumbnail placeholder with NEW badge */}
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-slate-100 animate-pulse">
          <div className="absolute left-2.5 top-2.5 h-5 w-12 rounded-full bg-emerald-200/90" />
        </div>

        {/* Store Name */}
        <div className="mt-3 flex items-center justify-between">
          <div className="h-3 w-24 rounded-md bg-slate-200/80 animate-pulse" />
          <div className="h-3 w-8 rounded-md bg-amber-100 animate-pulse" />
        </div>

        {/* Title */}
        <div className="mt-2 space-y-1.5">
          <div className="h-4 w-full rounded-md bg-slate-200 animate-pulse" />
          <div className="h-4 w-2/3 rounded-md bg-slate-200 animate-pulse" />
        </div>
      </div>

      {/* Pricing & CTA */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="h-5 w-20 rounded-md bg-slate-300 animate-pulse" />
        <div className="mt-1.5 h-3 w-32 rounded-md bg-slate-100 animate-pulse" />
        <div className="mt-3 h-8 w-full rounded-xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
});

NewItemCardSkeleton.displayName = "NewItemCardSkeleton";

/**
 * Realistic Shop Card Skeleton for Featured Sections.
 */
export const FeaturedShopCardSkeleton = memo(function FeaturedShopCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col justify-between h-full rounded-[20px] border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4"
    >
      <div>
        {/* Shop banner & avatar */}
        <div className="relative h-28 w-full rounded-xl bg-slate-100 overflow-hidden animate-pulse">
          <div className="absolute -bottom-3 left-3 h-12 w-12 rounded-full border-2 border-white bg-slate-200" />
        </div>

        {/* Shop Name & Verified Badge */}
        <div className="mt-4 flex items-center gap-2">
          <div className="h-4 w-32 rounded-md bg-slate-200 animate-pulse" />
          <div className="h-3.5 w-3.5 rounded-full bg-amber-200 animate-pulse" />
        </div>

        {/* Description */}
        <div className="mt-2 space-y-1">
          <div className="h-3 w-full rounded-md bg-slate-100 animate-pulse" />
          <div className="h-3 w-4/5 rounded-md bg-slate-100 animate-pulse" />
        </div>
      </div>

      {/* Stats row & CTA */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="h-3 w-16 rounded-md bg-slate-200 animate-pulse" />
          <div className="h-3 w-16 rounded-md bg-slate-200 animate-pulse" />
        </div>
        <div className="mt-3 h-8 w-full rounded-xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
});

FeaturedShopCardSkeleton.displayName = "FeaturedShopCardSkeleton";

/**
 * Full page skeleton for /deals route.
 */
export const DealsRouteSkeleton = memo(function DealsRouteSkeleton() {
  return (
    <div role="status" aria-label="Loading hot deals..." className="space-y-4 py-5 sm:py-6 lg:py-8 bg-slate-50/60">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        {/* Deals Header Surface Skeleton */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-5 w-28 rounded-full bg-red-100 animate-pulse" />
              <div className="h-8 w-56 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-4 w-80 rounded-lg bg-slate-100 animate-pulse" />
            </div>
            {/* Tab pill placeholders */}
            <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
              <div className="h-9 w-28 rounded-lg bg-white shadow-xs animate-pulse" />
              <div className="h-9 w-28 rounded-lg bg-slate-200/50 animate-pulse" />
            </div>
          </div>

          {/* Filter Bar skeleton row */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5 pt-3 border-t border-slate-100">
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse lg:col-span-2" />
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        {/* Deals Card Grid Skeleton */}
        <div className="min-h-[20rem] rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-5 w-16 rounded-full bg-slate-100 animate-pulse" />
          </div>

          <div className={`grid ${PRODUCT_CARD_GRID_CLASS}`}>
            {Array.from({ length: 10 }).map((_, index) => (
              <DealCardSkeleton key={`deal-skel-${index}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

DealsRouteSkeleton.displayName = "DealsRouteSkeleton";

/**
 * Full page skeleton for /featured route.
 */
export const FeaturedRouteSkeleton = memo(function FeaturedRouteSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading featured marketplace..."
      className="space-y-6 py-5 sm:py-6 lg:py-8 bg-slate-50/60"
    >
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 space-y-6 sm:space-y-8">
        {/* Featured Header Banner Skeleton */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-2">
          <div className="h-5 w-32 rounded-full bg-amber-100 animate-pulse" />
          <div className="h-8 w-64 rounded-xl bg-slate-200 animate-pulse" />
          <div className="h-4 w-96 rounded-lg bg-slate-100 animate-pulse" />
        </div>

        {/* Section 1: Featured Shops */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="h-4 w-28 rounded-full bg-amber-100 animate-pulse" />
              <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
              <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`feat-shop-skel-${index}`} className="w-64 sm:w-72 shrink-0">
                <FeaturedShopCardSkeleton />
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Featured Products */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="h-4 w-28 rounded-full bg-amber-100 animate-pulse" />
              <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
              <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`feat-prod-skel-${index}`} className="w-64 sm:w-72 shrink-0">
                <DealCardSkeleton />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

FeaturedRouteSkeleton.displayName = "FeaturedRouteSkeleton";

/**
 * Full page skeleton for /new route.
 */
export const NewArrivalsRouteSkeleton = memo(function NewArrivalsRouteSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading new arrivals..."
      className="space-y-4 py-5 sm:py-6 lg:py-8 bg-slate-50/60"
    >
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        {/* Header Surface Skeleton */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-5 w-32 rounded-full bg-emerald-100 animate-pulse" />
              <div className="h-8 w-60 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-4 w-80 rounded-lg bg-slate-100 animate-pulse" />
            </div>
            {/* Tab pill placeholders */}
            <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
              <div className="h-9 w-28 rounded-lg bg-white shadow-xs animate-pulse" />
              <div className="h-9 w-28 rounded-lg bg-slate-200/50 animate-pulse" />
            </div>
          </div>

          {/* Filter Bar skeleton row */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-3 border-t border-slate-100">
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse lg:col-span-2" />
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        {/* New Arrivals Grid Skeleton */}
        <div className="min-h-[20rem] rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="h-6 w-48 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-5 w-20 rounded-full bg-slate-100 animate-pulse" />
          </div>

          <div className={`grid ${PRODUCT_CARD_GRID_CLASS}`}>
            {Array.from({ length: 10 }).map((_, index) => (
              <NewItemCardSkeleton key={`new-skel-${index}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

NewArrivalsRouteSkeleton.displayName = "NewArrivalsRouteSkeleton";

/**
 * Full page skeleton for main marketplace / route segment.
 */
export const MainMarketplaceRouteSkeleton = memo(function MainMarketplaceRouteSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading marketplace..."
      className="space-y-4 lg:space-y-5"
    >
      {/* Hero Banner Skeleton */}
      <section className="relative overflow-hidden bg-gradient-to-b from-amber-50/50 via-white to-slate-50/40 border-b border-slate-200/60 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1920px] space-y-6">
          <div className="h-5 w-36 rounded-full bg-amber-100 animate-pulse" />
          <div className="h-10 sm:h-12 w-3/4 max-w-xl rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-5 w-full max-w-lg rounded-lg bg-slate-100 animate-pulse" />

          {/* Trust metric strip skeleton */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 max-w-2xl pt-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`hero-stat-${idx}`}
                className="h-16 rounded-2xl border border-slate-200/70 bg-white/80 p-3 animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Main Grid Area: Sidebar + Catalog Grid */}
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Sidebar Skeleton (desktop) */}
          <aside className="hidden lg:col-span-2 lg:block space-y-3">
            <div className="h-[480px] w-full rounded-2xl border border-slate-200/70 bg-white p-4 shadow-2xs animate-pulse" />
          </aside>

          {/* Main Section */}
          <main className="w-full min-w-0 lg:col-span-10 space-y-4">
            {/* Header / Breadcrumb skeleton */}
            <div className="h-14 w-full rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-2xs animate-pulse" />

            {/* Cards Grid Skeleton */}
            <div className={`grid ${PRODUCT_CARD_GRID_CLASS}`}>
              {Array.from({ length: 10 }).map((_, index) => (
                <DealCardSkeleton key={`main-card-skel-${index}`} />
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
});

MainMarketplaceRouteSkeleton.displayName = "MainMarketplaceRouteSkeleton";
