import { memo } from "react";

import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";

/**
 * DealCardSkeleton — loading placeholder for deal cards using unified shimmer primitive.
 */
export const DealCardSkeleton = memo(function DealCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full min-w-[280px] sm:min-w-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 shimmer-effect">
        <div className="absolute left-3 top-3 h-5 w-16 rounded-full bg-red-200/90" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <SkeletonBlock className="h-3.5 w-24" rounded="md" />
        <div className="min-h-[2.5rem] space-y-1.5">
          <SkeletonBlock className="h-4 w-full" rounded="md" />
          <SkeletonBlock className="h-4 w-3/4" rounded="md" />
        </div>
        <SkeletonBlock className="h-4 w-24" rounded="md" />
        <div className="flex items-baseline gap-2">
          <SkeletonBlock className="h-6 w-20" rounded="md" />
          <SkeletonBlock className="h-3.5 w-12" rounded="md" />
        </div>
        <div className="mt-auto pt-1.5">
          <SkeletonBlock className="h-10 w-full" rounded="xl" />
        </div>
      </div>
    </div>
  );
});

DealCardSkeleton.displayName = "DealCardSkeleton";

/**
 * NewItemCardSkeleton — 5–6 element loading placeholder for new arrival cards.
 */
export const NewItemCardSkeleton = memo(function NewItemCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full min-w-[280px] sm:min-w-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 shimmer-effect">
        <div className="absolute left-3 top-3 h-5 w-14 rounded-full bg-emerald-200/90" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <SkeletonBlock className="h-3.5 w-24" rounded="md" />
        <div className="min-h-[2.5rem] space-y-1.5">
          <SkeletonBlock className="h-4 w-full" rounded="md" />
          <SkeletonBlock className="h-4 w-2/3" rounded="md" />
        </div>
        <SkeletonBlock className="h-4 w-24" rounded="md" />
        <SkeletonBlock className="h-6 w-20" rounded="md" />
        <div className="mt-auto pt-1.5">
          <SkeletonBlock className="h-10 w-full" rounded="xl" />
        </div>
      </div>
    </div>
  );
});

NewItemCardSkeleton.displayName = "NewItemCardSkeleton";

/**
 * FeaturedShopCardSkeleton — 5–6 element loading placeholder for featured shop cards.
 */
export const FeaturedShopCardSkeleton = memo(function FeaturedShopCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full min-w-[280px] sm:min-w-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 shimmer-effect">
        <div className="absolute left-3 top-3 h-5 w-20 rounded-full bg-amber-200/90" />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <SkeletonBlock className="h-3.5 w-32" rounded="md" />
        <div className="min-h-[2.5rem] space-y-1.5">
          <SkeletonBlock className="h-4 w-4/5" rounded="md" />
        </div>
        <SkeletonBlock className="h-4 w-24" rounded="md" />
        <SkeletonBlock className="h-6 w-28" rounded="md" />
        <div className="mt-auto pt-1.5">
          <SkeletonBlock className="h-10 w-full" rounded="xl" />
        </div>
      </div>
    </div>
  );
});

FeaturedShopCardSkeleton.displayName = "FeaturedShopCardSkeleton";

/**
 * DealsRouteSkeleton — full page skeleton for /deals route.
 */
export const DealsRouteSkeleton = memo(function DealsRouteSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading hot deals..." className="space-y-4 py-5 sm:py-6 lg:py-8 bg-slate-50/60">
      <span className="sr-only">Loading hot deals...</span>
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-28 bg-red-100/80" rounded="full" />
              <SkeletonBlock className="h-8 w-56" rounded="xl" />
              <SkeletonBlock className="h-4 w-80 max-w-full" rounded="lg" />
            </div>
            <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
              <SkeletonBlock className="h-9 w-28 bg-white" rounded="lg" />
              <SkeletonBlock className="h-9 w-28" rounded="lg" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5 pt-3 border-t border-slate-100">
            <SkeletonBlock className="h-9 lg:col-span-2" rounded="xl" />
            <SkeletonBlock className="h-9" rounded="xl" />
            <SkeletonBlock className="h-9" rounded="xl" />
            <SkeletonBlock className="h-9" rounded="xl" />
          </div>
        </div>

        <div className="min-h-[20rem] rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <SkeletonBlock className="h-6 w-44" rounded="lg" />
            <SkeletonBlock className="h-5 w-16" rounded="full" />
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
 * FeaturedRouteSkeleton — full page skeleton for /featured route.
 */
export const FeaturedRouteSkeleton = memo(function FeaturedRouteSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading featured marketplace..."
      className="space-y-6 py-5 sm:py-6 lg:py-8 bg-slate-50/60"
    >
      <span className="sr-only">Loading featured marketplace...</span>
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 space-y-6 sm:space-y-8">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-2">
          <SkeletonBlock className="h-5 w-32 bg-amber-100/80" rounded="full" />
          <SkeletonBlock className="h-8 w-64" rounded="xl" />
          <SkeletonBlock className="h-4 w-96 max-w-full" rounded="lg" />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <SkeletonBlock className="h-4 w-28 bg-amber-100/80" rounded="full" />
              <SkeletonBlock className="h-6 w-44" rounded="lg" />
            </div>
            <div className="flex gap-2">
              <SkeletonBlock className="h-8 w-8" rounded="full" />
              <SkeletonBlock className="h-8 w-8" rounded="full" />
            </div>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={`feat-shop-skel-${index}`} className="min-w-[280px] sm:min-w-[300px] flex-1 shrink-0">
                <FeaturedShopCardSkeleton />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <SkeletonBlock className="h-4 w-28 bg-amber-100/80" rounded="full" />
              <SkeletonBlock className="h-6 w-44" rounded="lg" />
            </div>
            <div className="flex gap-2">
              <SkeletonBlock className="h-8 w-8" rounded="full" />
              <SkeletonBlock className="h-8 w-8" rounded="full" />
            </div>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={`feat-prod-skel-${index}`} className="min-w-[280px] sm:min-w-[300px] flex-1 shrink-0">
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
 * NewArrivalsRouteSkeleton — full page skeleton for /new route.
 */
export const NewArrivalsRouteSkeleton = memo(function NewArrivalsRouteSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading new arrivals..."
      className="space-y-4 py-5 sm:py-6 lg:py-8 bg-slate-50/60"
    >
      <span className="sr-only">Loading new arrivals...</span>
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 sm:space-y-5 sm:px-4 lg:px-5 xl:px-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-32 bg-emerald-100/80" rounded="full" />
              <SkeletonBlock className="h-8 w-60" rounded="xl" />
              <SkeletonBlock className="h-4 w-80 max-w-full" rounded="lg" />
            </div>
            <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
              <SkeletonBlock className="h-9 w-28 bg-white" rounded="lg" />
              <SkeletonBlock className="h-9 w-28" rounded="lg" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-3 border-t border-slate-100">
            <SkeletonBlock className="h-9 lg:col-span-2" rounded="xl" />
            <SkeletonBlock className="h-9" rounded="xl" />
            <SkeletonBlock className="h-9" rounded="xl" />
          </div>
        </div>

        <div className="min-h-[20rem] rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <SkeletonBlock className="h-6 w-48" rounded="lg" />
            <SkeletonBlock className="h-5 w-20" rounded="full" />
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
 * MainMarketplaceRouteSkeleton — full page skeleton for main marketplace / route segment.
 */
export const MainMarketplaceRouteSkeleton = memo(function MainMarketplaceRouteSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading marketplace..."
      className="space-y-4 lg:space-y-5"
    >
      <span className="sr-only">Loading marketplace...</span>
      <section className="relative overflow-hidden bg-gradient-to-b from-amber-50/50 via-white to-slate-50/40 border-b border-slate-200/60 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1920px] space-y-6">
          <SkeletonBlock className="h-5 w-36 bg-amber-100/80" rounded="full" />
          <SkeletonBlock className="h-10 sm:h-12 w-3/4 max-w-xl" rounded="2xl" />
          <SkeletonBlock className="h-5 w-full max-w-lg" rounded="lg" />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 max-w-2xl pt-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonBlock
                key={`hero-stat-${idx}`}
                className="h-16 bg-white/80"
                rounded="2xl"
              />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <aside className="hidden lg:col-span-2 lg:block space-y-3">
            <SkeletonBlock className="h-[480px] w-full bg-white" rounded="2xl" />
          </aside>

          <main className="w-full min-w-0 lg:col-span-10 space-y-4">
            <SkeletonBlock className="h-14 w-full bg-white" rounded="2xl" />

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
