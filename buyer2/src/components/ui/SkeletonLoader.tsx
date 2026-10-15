/**
 * SkeletonLoader — Unified single-block loading primitives.
 *
 * All complex multi-element skeleton mock-ups have been removed.
 * Whenever a component, card, section, or page is loading, only a single
 * clean block representing that loading area is rendered.
 */
"use client";

import type { HTMLAttributes } from "react";

// ─── Atomic single block primitive ──────────────────────────────────────────

type SkeletonBlockProps = HTMLAttributes<HTMLDivElement> & {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";
};

export function SkeletonBlock({
  className = "",
  rounded = "lg",
  ...rest
}: SkeletonBlockProps) {
  const radiusMap: Record<string, string> = {
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    "3xl": "rounded-3xl",
    full: "rounded-full",
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-slate-100/90 border border-slate-200/60 ${radiusMap[rounded] || "rounded-lg"} ${className}`}
      {...rest}
    />
  );
}

// ─── Circular spinner (for inline buttons / actions) ─────────────────────────

type CircularSpinnerProps = {
  sizeClass?: string;
  colorClass?: string;
  className?: string;
  label?: string;
};

export function CircularSpinner({
  sizeClass = "h-6 w-6",
  colorClass = "border-primary",
  className = "",
  label = "Loading…",
}: CircularSpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <span className={`${sizeClass} ${colorClass} animate-spin rounded-full border-2 border-t-transparent`} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

// ─── Single-block card loaders ───────────────────────────────────────────────

/** ProductCardSkeleton — single block representing a loading product card. */
export function ProductCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading product"
      className={`h-[380px] sm:h-[400px] w-full rounded-[22px] border border-slate-200/60 bg-slate-100/80 animate-pulse ${className}`}
    />
  );
}

/** ShopCardSkeleton — single block representing a loading shop card. */
export function ShopCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading shop"
      className={`h-[380px] sm:h-[400px] w-full rounded-[22px] border border-slate-200/60 bg-slate-100/80 animate-pulse ${className}`}
    />
  );
}

/** ProviderCardSkeleton — single block representing a loading service provider card. */
export function ProviderCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading provider"
      className={`h-[380px] sm:h-[400px] w-full rounded-[22px] border border-slate-200/60 bg-slate-100/80 animate-pulse ${className}`}
    />
  );
}

/** ServiceCardSkeleton — single block representing a loading service card. */
export function ServiceCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading service"
      className={`h-[380px] sm:h-[400px] w-full rounded-[22px] border border-slate-200/60 bg-slate-100/80 animate-pulse ${className}`}
    />
  );
}

// ─── Card Grid Loader ────────────────────────────────────────────────────────

type CardGridSkeletonProps = {
  count?: number;
  variant?: "product" | "shop" | "provider" | "service";
  gridClassName?: string;
};

/** CardGridSkeleton — single block representing loading items container. */
export function CardGridSkeleton({ count, variant, gridClassName = "" }: CardGridSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading items"
      className="h-[420px] sm:h-[500px] w-full rounded-[22px] border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

// ─── Single-block section loaders ────────────────────────────────────────────

/** SectionHeaderSkeleton — single block representing a loading section header. */
export function SectionHeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-20 sm:h-24 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** SidebarSkeleton — single block representing a loading sidebar. */
export function SidebarSkeleton() {
  return (
    <aside aria-hidden="true" className="hidden lg:col-span-2 lg:block">
      <div className="h-[560px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    </aside>
  );
}

/** HeroBannerSkeleton — single block representing a loading hero banner. */
export function HeroBannerSkeleton() {
  return (
    <section
      aria-hidden="true"
      className="h-[280px] sm:h-[320px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** TrendingCarouselSkeleton — single block representing a loading trending block. */
export function TrendingCarouselSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-64 sm:h-72 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

// ─── Single-block full listing page loader ───────────────────────────────────

type ListingPageSkeletonProps = {
  hasSidebar?: boolean;
  cardVariant?: "product" | "shop" | "provider" | "service";
  showHero?: boolean;
  cardCount?: number;
};

export function ListingPageSkeleton({
  hasSidebar = true,
  showHero = true,
  cardCount = 10,
}: ListingPageSkeletonProps) {
  return (
    <div className="space-y-4 lg:space-y-5">
      {showHero && (
        <div className="h-[280px] sm:h-[320px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      )}

      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {hasSidebar && (
            <div className="hidden lg:col-span-2 lg:block h-[560px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
          )}
          <main className={`w-full min-w-0 ${hasSidebar ? "lg:col-span-10" : "lg:col-span-12"} space-y-4`}>
            <div className="h-20 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
            <CardGridSkeleton count={cardCount} />
          </main>
        </div>
      </div>
    </div>
  );
}

// ─── Row & Section single-block loaders ──────────────────────────────────────

/** CartItemRowSkeleton — single block representing a loading cart item row. */
export function CartItemRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-20 sm:h-24 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** OrderRowSkeleton — single block representing a loading order row. */
export function OrderRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-36 sm:h-44 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** OrderCardSkeleton — alias for OrderRowSkeleton. */
export function OrderCardSkeleton() {
  return <OrderRowSkeleton />;
}

/** AccountPageHeaderSkeleton — single block representing a loading account header. */
export function AccountPageHeaderSkeleton() {
  return (
    <section aria-hidden="true" className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <div className="h-36 sm:h-44 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    </section>
  );
}

/** NotificationRowSkeleton — single block representing a loading notification item. */
export function NotificationRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-20 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** ProductGallerySkeleton — single block representing a loading product gallery. */
export function ProductGallerySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="aspect-square max-h-[500px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** ProductDetailsSkeleton — single block layout for loading product details. */
export function ProductDetailsSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading product details" className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-1 lg:col-span-2 h-[480px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
        <div className="h-[480px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      </div>
    </section>
  );
}

/** DetailPageSkeleton — backwards-compatible alias for ProductDetailsSkeleton. */
export function DetailPageSkeleton() {
  return <ProductDetailsSkeleton />;
}

/** ShopHeaderSkeleton — single block representing a loading shop banner header. */
export function ShopHeaderSkeleton() {
  return (
    <section
      aria-hidden="true"
      className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** ShopDetailsSkeleton — single block layout for loading shop storefront. */
export function ShopDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading shop" className="space-y-5 mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6">
      <div className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      <div className="h-96 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    </div>
  );
}

/** ServiceDetailsSkeleton — single block layout for loading service details. */
export function ServiceDetailsSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading service details" className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-1 lg:col-span-2 h-[440px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
        <div className="h-[440px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      </div>
    </section>
  );
}

/** ProviderDetailsSkeleton — single block layout for loading provider profile. */
export function ProviderDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading provider profile" className="space-y-5 mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6">
      <div className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      <div className="h-96 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    </div>
  );
}

/** ReviewSkeleton — single block representing loading reviews. */
export function ReviewSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-44 sm:h-52 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** UserProfileSkeleton — single block representing loading user profile. */
export function UserProfileSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading profile"
      className="h-64 sm:h-72 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** CategorySkeleton — single block representing loading category bar. */
export function CategorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="h-12 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** SearchResultSkeleton — single block representing search results loading. */
export function SearchResultSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Searching items" className="space-y-4">
      <div className="h-14 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      <CardGridSkeleton count={count} />
    </div>
  );
}

/** NavbarSkeleton — single block for navbar placeholder. */
export function NavbarSkeleton() {
  return (
    <div aria-hidden="true" className="h-16 w-full bg-slate-800 animate-pulse" />
  );
}

/** TableSkeleton — single block representing a loading table. */
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div
      aria-hidden="true"
      className="h-64 sm:h-80 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** CheckoutSkeleton — single block layout for loading checkout. */
export function CheckoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading checkout" className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <div className="h-[480px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse lg:col-span-3" />
      <div className="h-[380px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse lg:col-span-2" />
    </div>
  );
}

/** MessagesSkeleton — single block representing loading messages container. */
export function MessagesSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading messages"
      className="h-[600px] w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse"
    />
  );
}

/** SettingsSkeleton — single block layout for loading settings. */
export function SettingsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading settings" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="h-[480px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      <div className="h-[320px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    </div>
  );
}
