/**
 * SkeletonLoader — Comprehensive skeleton loading primitives.
 *
 * DESIGN RULES (enforced across the entire buyer2 platform):
 *
 *  SKELETON loading  → use when the layout of the incoming content is KNOWN ahead of time
 *    (listing cards, list rows, detail pages, account sections).
 *    The skeleton mirrors the exact shape of the real content so the user perceives
 *    zero layout-shift on load completion.
 *
 *  CIRCULAR / SPINNER → use ONLY for short, in-context, indeterminate operations whose
 *    duration is unknown and whose content area is too small/dynamic for a skeleton
 *    (button submit, search debounce, image upload, modal confirm, form save).
 *    NEVER use a spinner as a full-page loading replacement.
 *
 *  NEVER combine both patterns in the same region at the same time.
 */
"use client";

// ─── Atomic skeleton block ────────────────────────────────────────────────────

type SkeletonBlockProps = {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
};

/** Single shimmering rectangle — the atomic building block. */
export function SkeletonBlock({ className = "", rounded = "lg" }: SkeletonBlockProps) {
  const radiusMap: Record<string, string> = {
    sm: "rounded-sm",
    md: "rounded-md",
    lg: "rounded-lg",
    xl: "rounded-xl",
    "2xl": "rounded-2xl",
    full: "rounded-full",
  };

  return (
    <div
      aria-hidden="true"
      className={`animate-skeleton bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 bg-[length:400%_100%] ${radiusMap[rounded]} ${className}`}
    />
  );
}

// ─── Circular spinner ─────────────────────────────────────────────────────────

type CircularSpinnerProps = {
  /** Tailwind h-* / w-* classes — defaults to h-6 w-6 */
  sizeClass?: string;
  /** Border colour class — defaults to border-primary */
  colorClass?: string;
  /** Extra wrapper classes */
  className?: string;
  /** Accessible status label */
  label?: string;
};

/**
 * CircularSpinner — for short, indeterminate in-context operations only:
 * button loading states, search debouncing, modal submission, etc.
 */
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

// ─── Card skeletons ───────────────────────────────────────────────────────────

/**
 * ProductCardSkeleton — mirrors ProductCard / ServicesCard layout exactly.
 * (banner image → offset avatar → title → rating → price → action buttons)
 */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <SkeletonBlock rounded="sm" className="aspect-[4/3] w-full" />
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-8">
        <div className="absolute -top-5 left-4">
          <SkeletonBlock rounded="full" className="h-10 w-10" />
        </div>
        <SkeletonBlock rounded="md" className="h-4 w-3/4" />
        <SkeletonBlock rounded="md" className="h-3 w-1/2" />
        <div className="flex items-center gap-2">
          <SkeletonBlock rounded="md" className="h-3 w-20" />
          <SkeletonBlock rounded="md" className="h-3 w-12" />
        </div>
        <div className="flex items-baseline gap-2">
          <SkeletonBlock rounded="md" className="h-5 w-16" />
          <SkeletonBlock rounded="md" className="h-3 w-10" />
        </div>
        <SkeletonBlock rounded="md" className="h-3 w-32" />
        <div className="mt-auto flex gap-2 pt-1">
          <SkeletonBlock rounded="lg" className="h-9 flex-1" />
          <SkeletonBlock rounded="lg" className="h-9 w-9 shrink-0" />
        </div>
      </div>
    </div>
  );
}

/** ShopCardSkeleton — mirrors the refined glassmorphic ShopCard layout. */
export function ShopCardSkeleton() {
  return (
    <div aria-hidden="true" className="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/70 bg-white/75 shadow-sm">
      <SkeletonBlock rounded="sm" className="h-32 sm:h-36 w-full" />
      <div className="relative flex items-center gap-3 px-3.5 pt-1.5 sm:pt-2 z-10">
        <SkeletonBlock rounded="full" className="-mt-8 sm:-mt-9 h-[56px] w-[56px] sm:h-[60px] sm:w-[60px] shrink-0" />
        <div className="flex-1 space-y-1.5 flex flex-col justify-center">
          <SkeletonBlock rounded="md" className="h-4 w-3/4" />
          <SkeletonBlock rounded="md" className="h-3 w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 px-3.5 pt-2.5 pb-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2 rounded-xl border border-white/60 bg-white/60 p-2 sm:p-2.5">
            <SkeletonBlock rounded="full" className="h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
              <SkeletonBlock rounded="md" className="h-2.5 w-14" />
              <SkeletonBlock rounded="md" className="h-3.5 w-10" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-1.5 px-3.5 py-1.5">
        <SkeletonBlock rounded="md" className="h-3 w-48" />
      </div>
      <div className="mt-auto flex items-center gap-2 sm:gap-2.5 px-3.5 pb-3.5 pt-1">
        <SkeletonBlock rounded="full" className="h-9 w-9 sm:h-9.5 sm:w-9.5 shrink-0" />
        <SkeletonBlock rounded="full" className="h-9 sm:h-9.5 flex-1" />
        <SkeletonBlock rounded="full" className="h-9 w-9 sm:h-9.5 sm:w-9.5 shrink-0" />
      </div>
    </div>
  );
}

/** ProviderCardSkeleton — same as ShopCardSkeleton with a 3-col stats row. */
export function ProviderCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <SkeletonBlock rounded="sm" className="aspect-[4/3] w-full" />
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-8">
        <div className="absolute -top-5 left-4">
          <SkeletonBlock rounded="full" className="h-10 w-10" />
        </div>
        <SkeletonBlock rounded="md" className="h-4 w-3/5" />
        <SkeletonBlock rounded="md" className="h-3 w-full" />
        <SkeletonBlock rounded="md" className="h-3 w-4/5" />
        <div className="flex items-center gap-2">
          <SkeletonBlock rounded="md" className="h-3 w-20" />
          <SkeletonBlock rounded="md" className="h-3 w-14" />
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1.5">
              <SkeletonBlock rounded="md" className="mx-auto h-4 w-10" />
              <SkeletonBlock rounded="md" className="mx-auto h-2.5 w-14" />
            </div>
          ))}
        </div>
        <div className="mt-auto flex gap-2 pt-1">
          <SkeletonBlock rounded="lg" className="h-9 flex-1" />
          <SkeletonBlock rounded="lg" className="h-9 w-9 shrink-0" />
        </div>
      </div>
    </div>
  );
}

// ─── Card grid skeleton ───────────────────────────────────────────────────────

type CardGridSkeletonProps = {
  count?: number;
  variant?: "product" | "shop" | "provider" | "service";
  gridClassName?: string;
};

/** CardGridSkeleton — responsive grid of skeleton cards matching DENSE_CARD_GRID_CLASS. */
export function CardGridSkeleton({ count = 10, variant = "product", gridClassName = "" }: CardGridSkeletonProps) {
  const CardComponent =
    variant === "shop"
      ? ShopCardSkeleton
      : variant === "provider"
        ? ProviderCardSkeleton
        : ProductCardSkeleton;

  return (
    <div
      aria-busy="true"
      aria-label="Loading items"
      className={`grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 ${gridClassName}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <CardComponent key={`skeleton-card-${String(idx)}`} />
      ))}
    </div>
  );
}

// ─── Section header skeleton ──────────────────────────────────────────────────

/** SectionHeaderSkeleton — mirrors MainSectionHeader layout exactly. */
export function SectionHeaderSkeleton() {
  return (
    <header aria-hidden="true" className="w-full space-y-2.5 lg:space-y-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <SkeletonBlock rounded="md" className="h-3 w-36" />
            <SkeletonBlock rounded="md" className="h-6 w-56" />
          </div>
          <SkeletonBlock rounded="md" className="h-4 w-32" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <SkeletonBlock rounded="lg" className="h-9 min-w-[180px] max-w-xs flex-1" />
        <SkeletonBlock rounded="lg" className="h-9 w-32" />
        <SkeletonBlock rounded="lg" className="h-9 w-24" />
        <SkeletonBlock rounded="lg" className="ml-auto h-9 w-9 shrink-0" />
        <SkeletonBlock rounded="lg" className="h-9 w-9 shrink-0" />
      </div>
    </header>
  );
}

// ─── Sidebar skeleton ─────────────────────────────────────────────────────────

/** SidebarSkeleton — mirrors SidebarShell panel variant. */
export function SidebarSkeleton() {
  return (
    <aside aria-hidden="true" className="hidden lg:col-span-2 lg:block">
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <SkeletonBlock rounded="md" className="h-4 w-4" />
          <SkeletonBlock rounded="md" className="h-4 w-24" />
        </div>
        <div className="space-y-4 p-4">
          {[1, 2, 3].map((section) => (
            <div key={section} className="space-y-2.5">
              <SkeletonBlock rounded="md" className="h-3.5 w-20" />
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <SkeletonBlock rounded="sm" className="h-4 w-4 shrink-0" />
                  <SkeletonBlock rounded="md" className="h-3 flex-1" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

// ─── Hero banner skeleton ─────────────────────────────────────────────────────

/** HeroBannerSkeleton — mirrors DefaultHeroBanner height and content shape. */
export function HeroBannerSkeleton() {
  return (
    <section aria-hidden="true" className="relative min-h-[300px] overflow-hidden lg:h-[300px] xl:h-[320px]">
      <SkeletonBlock rounded="sm" className="absolute inset-0" />
      <div className="absolute inset-0 flex items-center px-6 lg:px-8">
        <div className="space-y-3">
          <SkeletonBlock rounded="xl" className="h-10 w-64 bg-slate-300/50" />
          <SkeletonBlock rounded="xl" className="h-5 w-80 bg-slate-300/40" />
          <div className="flex gap-3 pt-2">
            <SkeletonBlock rounded="lg" className="h-11 w-36 bg-slate-300/50" />
            <SkeletonBlock rounded="lg" className="h-11 w-32 bg-slate-300/40" />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Trending carousel skeleton ───────────────────────────────────────────────

/** TrendingCarouselSkeleton — mirrors the TrendingCarousel panel. */
export function TrendingCarouselSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="mb-3.5 flex items-center justify-between gap-2.5">
        <div className="space-y-1.5">
          <SkeletonBlock rounded="md" className="h-3 w-24" />
          <SkeletonBlock rounded="md" className="h-5 w-40" />
        </div>
        <div className="flex gap-2">
          <SkeletonBlock rounded="full" className="h-8 w-8" />
          <SkeletonBlock rounded="full" className="h-8 w-8" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

// ─── Full listing page skeleton ───────────────────────────────────────────────

type ListingPageSkeletonProps = {
  hasSidebar?: boolean;
  cardVariant?: "product" | "shop" | "provider" | "service";
  showHero?: boolean;
  cardCount?: number;
};

/**
 * ListingPageSkeleton — full page skeleton for hero + sidebar + header + grid + trending.
 * Used as the `loading.tsx` export for listing route segments.
 */
export function ListingPageSkeleton({
  hasSidebar = true,
  cardVariant = "product",
  showHero = true,
  cardCount = 10,
}: ListingPageSkeletonProps) {
  return (
    <div className="space-y-4 lg:space-y-5">
      {showHero && <HeroBannerSkeleton />}

      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {hasSidebar && <SidebarSkeleton />}
          <main className={`w-full min-w-0 py-3 sm:py-4 lg:py-5 ${hasSidebar ? "lg:col-span-10" : "lg:col-span-12"}`}>
            <div className="w-full min-w-0 space-y-4 lg:space-y-5">
              <SectionHeaderSkeleton />
              <CardGridSkeleton count={cardCount} variant={cardVariant} />
            </div>
          </main>
        </div>
      </div>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 sm:py-4 lg:px-5 lg:py-5 xl:px-6">
          <TrendingCarouselSkeleton />
        </div>
      </section>
    </div>
  );
}

// ─── Cart item row skeleton ───────────────────────────────────────────────────

/** CartItemRowSkeleton — mirrors CartItemRow layout. */
export function CartItemRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <SkeletonBlock rounded="lg" className="h-16 w-16 shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonBlock rounded="md" className="h-4 w-3/4" />
        <SkeletonBlock rounded="md" className="h-3 w-1/4" />
      </div>
      <SkeletonBlock rounded="lg" className="h-8 w-20 shrink-0" />
    </div>
  );
}

// ─── Order row skeleton ───────────────────────────────────────────────────────

/** OrderRowSkeleton — mirrors the order card layout on the orders page. */
export function OrderRowSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3.5">
        <div className="space-y-1.5">
          <SkeletonBlock rounded="md" className="h-3.5 w-28" />
          <SkeletonBlock rounded="md" className="h-3 w-20" />
        </div>
        <SkeletonBlock rounded="full" className="h-6 w-20" />
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-3">
          <SkeletonBlock rounded="lg" className="h-14 w-14 shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock rounded="md" className="h-4 w-2/3" />
            <SkeletonBlock rounded="md" className="h-3 w-1/3" />
          </div>
          <SkeletonBlock rounded="md" className="h-5 w-14 shrink-0" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3">
        <SkeletonBlock rounded="md" className="h-3 w-24" />
        <div className="flex gap-2">
          <SkeletonBlock rounded="lg" className="h-8 w-24" />
          <SkeletonBlock rounded="lg" className="h-8 w-20" />
        </div>
      </div>
    </div>
  );
}

// ─── Account page header skeleton ────────────────────────────────────────────

/** AccountPageHeaderSkeleton — mirrors AccountPageShell header. */
export function AccountPageHeaderSkeleton() {
  return (
    <section aria-hidden="true" className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-2.5 bg-slate-800 px-5 py-5 sm:px-7 sm:py-6">
          <SkeletonBlock rounded="md" className="h-3 w-28 bg-slate-600" />
          <SkeletonBlock rounded="lg" className="h-8 w-56 bg-slate-600" />
          <SkeletonBlock rounded="md" className="h-4 w-72 bg-slate-600" />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-slate-50 p-3 sm:p-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonBlock key={i} rounded="xl" className="h-9 w-24" />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Notification row skeleton ────────────────────────────────────────────────

/** NotificationRowSkeleton — compact icon + text row for notifications/inquiries. */
export function NotificationRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <SkeletonBlock rounded="full" className="h-9 w-9 shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonBlock rounded="md" className="h-4 w-3/4" />
        <SkeletonBlock rounded="md" className="h-3 w-full" />
        <SkeletonBlock rounded="md" className="h-3 w-1/3" />
      </div>
    </div>
  );
}

// ─── Detail page skeleton ─────────────────────────────────────────────────────

/** ProductGallerySkeleton — mirrors ProductGallery layout. */
export function ProductGallerySkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      <SkeletonBlock rounded="2xl" className="aspect-square w-full" />
      <div className="flex gap-2.5 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <SkeletonBlock key={i} rounded="xl" className="h-16 w-16 shrink-0" />
        ))}
      </div>
    </div>
  );
}

/** ProductDetailsSkeleton — exact geometric mirror of IndividualProductShell. */
export function ProductDetailsSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading product details" className="border-y border-slate-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 py-4 sm:px-4 lg:px-5 lg:py-5 xl:px-6">
        {/* Back button and metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkeletonBlock rounded="xl" className="h-9 w-36" />
          <SkeletonBlock rounded="md" className="h-4 w-28" />
        </div>

        {/* Main gallery + info grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <div className="md:col-span-1 lg:col-span-2">
            <ProductGallerySkeleton />
          </div>

          <div className="md:col-span-1 lg:col-span-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 sm:p-5">
              <SkeletonBlock rounded="md" className="h-3 w-24" />
              <SkeletonBlock rounded="lg" className="h-6 w-full" />
              <SkeletonBlock rounded="lg" className="h-6 w-4/5" />
              <div className="flex items-center gap-2">
                <SkeletonBlock rounded="md" className="h-4 w-24" />
                <SkeletonBlock rounded="md" className="h-4 w-16" />
              </div>
              <div className="flex items-baseline gap-2 pt-1">
                <SkeletonBlock rounded="lg" className="h-8 w-28" />
                <SkeletonBlock rounded="md" className="h-4 w-16" />
              </div>
              <SkeletonBlock rounded="md" className="h-4 w-32" />
              <div className="space-y-2 pt-2">
                <SkeletonBlock rounded="md" className="h-3 w-full" />
                <SkeletonBlock rounded="md" className="h-3 w-5/6" />
              </div>
              <div className="space-y-2 pt-4">
                <SkeletonBlock rounded="xl" className="h-11 w-full" />
                <SkeletonBlock rounded="xl" className="h-11 w-full" />
                <div className="flex gap-2">
                  <SkeletonBlock rounded="xl" className="h-10 flex-1" />
                  <SkeletonBlock rounded="xl" className="h-10 flex-1" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Seller Info Banner */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-3">
            <SkeletonBlock rounded="full" className="h-12 w-12 shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock rounded="md" className="h-4 w-40" />
              <SkeletonBlock rounded="md" className="h-3 w-28" />
            </div>
            <SkeletonBlock rounded="xl" className="h-9 w-28 shrink-0" />
          </div>
        </div>

        {/* Tabs section */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 space-y-3">
          <div className="flex gap-3 border-b border-slate-100 pb-3">
            <SkeletonBlock rounded="lg" className="h-8 w-28" />
            <SkeletonBlock rounded="lg" className="h-8 w-28" />
            <SkeletonBlock rounded="lg" className="h-8 w-28" />
          </div>
          <div className="space-y-2.5 pt-2">
            <SkeletonBlock rounded="md" className="h-4 w-full" />
            <SkeletonBlock rounded="md" className="h-4 w-full" />
            <SkeletonBlock rounded="md" className="h-4 w-3/4" />
          </div>
        </div>

        {/* Shipping & Policies */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <SkeletonBlock rounded="md" className="h-5 w-44 mb-3.5" />
          <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <SkeletonBlock rounded="md" className="h-3 w-20" />
                <SkeletonBlock rounded="md" className="h-4 w-32" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** DetailPageSkeleton — backwards-compatible alias for ProductDetailsSkeleton. */
export function DetailPageSkeleton() {
  return <ProductDetailsSkeleton />;
}

/** ShopHeaderSkeleton — mirrors IndividualShopProviderBanner layout. */
export function ShopHeaderSkeleton() {
  return (
    <section aria-hidden="true" className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <SkeletonBlock rounded="sm" className="h-48 sm:h-56 lg:h-64 w-full" />
      <div className="relative px-5 pb-5 pt-0 sm:px-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-16">
          <div className="flex items-end gap-4">
            <div className="rounded-full border-4 border-white shadow-lg bg-white p-1">
              <SkeletonBlock rounded="full" className="h-24 w-24 sm:h-28 sm:w-28" />
            </div>
            <div className="space-y-2 pb-1">
              <SkeletonBlock rounded="lg" className="h-6 w-48 sm:w-64" />
              <SkeletonBlock rounded="md" className="h-4 w-36" />
            </div>
          </div>
          <div className="flex gap-2 pb-1">
            <SkeletonBlock rounded="xl" className="h-10 w-28" />
            <SkeletonBlock rounded="xl" className="h-10 w-28" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4">
          <SkeletonBlock rounded="md" className="h-4 w-24" />
          <SkeletonBlock rounded="md" className="h-4 w-24" />
          <SkeletonBlock rounded="md" className="h-4 w-24" />
        </div>
      </div>
    </section>
  );
}

/** ShopDetailsSkeleton — full shop page skeleton with banner, sidebar, and products. */
export function ShopDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading shop storefront" className="space-y-4 lg:space-y-5">
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 pt-2">
        <ShopHeaderSkeleton />
      </div>

      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <SidebarSkeleton />
          <main className="w-full min-w-0 py-3 sm:py-4 lg:col-span-10 lg:py-5 space-y-4">
            <SectionHeaderSkeleton />
            <CardGridSkeleton count={8} variant="product" />
          </main>
        </div>
      </div>
    </div>
  );
}

/** ServiceDetailsSkeleton — exact mirror for IndividualServiceShell. */
export function ServiceDetailsSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading service details" className="border-y border-slate-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 py-4 sm:px-4 lg:px-5 lg:py-5 xl:px-6">
        <div className="flex items-center justify-between">
          <SkeletonBlock rounded="xl" className="h-9 w-36" />
          <SkeletonBlock rounded="md" className="h-4 w-24" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <div className="md:col-span-1 lg:col-span-2">
            <SkeletonBlock rounded="2xl" className="aspect-video w-full" />
          </div>
          <div className="md:col-span-1 lg:col-span-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <SkeletonBlock rounded="md" className="h-3 w-28" />
              <SkeletonBlock rounded="lg" className="h-6 w-full" />
              <SkeletonBlock rounded="lg" className="h-7 w-32" />
              <SkeletonBlock rounded="xl" className="h-11 w-full" />
              <SkeletonBlock rounded="xl" className="h-11 w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** ProviderDetailsSkeleton — mirrors IndividualProviderShell. */
export function ProviderDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading provider profile" className="space-y-4 lg:space-y-5">
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 pt-2">
        <ShopHeaderSkeleton />
      </div>
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <CardGridSkeleton count={6} variant="service" />
      </div>
    </div>
  );
}

/** ReviewSkeleton — mirrors individual review cards + rating summary. */
export function ReviewSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="grid gap-6 md:grid-cols-3 border-b border-slate-100 pb-5">
        <div className="space-y-2">
          <SkeletonBlock rounded="lg" className="h-10 w-24" />
          <SkeletonBlock rounded="md" className="h-4 w-32" />
        </div>
        <div className="md:col-span-2 space-y-2">
          {[5, 4, 3, 2, 1].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <SkeletonBlock rounded="md" className="h-3 w-10" />
              <SkeletonBlock rounded="full" className="h-2 flex-1" />
              <SkeletonBlock rounded="md" className="h-3 w-8" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4 pt-2">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2.5">
            <div className="flex items-center gap-3">
              <SkeletonBlock rounded="full" className="h-9 w-9 shrink-0" />
              <div className="space-y-1.5 flex-1">
                <SkeletonBlock rounded="md" className="h-4 w-32" />
                <SkeletonBlock rounded="md" className="h-3 w-20" />
              </div>
              <SkeletonBlock rounded="md" className="h-4 w-20" />
            </div>
            <SkeletonBlock rounded="md" className="h-4 w-3/4" />
            <SkeletonBlock rounded="md" className="h-3 w-full" />
            <SkeletonBlock rounded="md" className="h-3 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** UserProfileSkeleton — mirrors ProfilePage banner, activity stats, and profile form. */
export function UserProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading profile" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <SkeletonBlock rounded="full" className="h-20 w-20 shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock rounded="md" className="h-3 w-24" />
            <SkeletonBlock rounded="lg" className="h-6 w-52" />
            <SkeletonBlock rounded="md" className="h-3 w-36" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1.5 text-center">
              <SkeletonBlock rounded="md" className="mx-auto h-5 w-10" />
              <SkeletonBlock rounded="md" className="mx-auto h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** OrderCardSkeleton — alias for OrderRowSkeleton with timeline container. */
export function OrderCardSkeleton() {
  return <OrderRowSkeleton />;
}

/** CategorySkeleton — mirrors category grid / chip lists. */
export function CategorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-2.5">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonBlock key={i} rounded="xl" className="h-9 w-28" />
      ))}
    </div>
  );
}

/** SearchResultSkeleton — mirrors search results count + filter bar + grid. */
export function SearchResultSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Searching items" className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5">
        <SkeletonBlock rounded="md" className="h-4 w-36" />
        <SkeletonBlock rounded="lg" className="h-8 w-28" />
      </div>
      <CardGridSkeleton count={count} />
    </div>
  );
}

/** NavbarSkeleton — placeholder for navbar rows during critical hydration. */
export function NavbarSkeleton() {
  return (
    <div aria-hidden="true" className="w-full space-y-1 bg-dark-secondary p-3">
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-4">
        <SkeletonBlock rounded="lg" className="h-8 w-32 bg-slate-700" />
        <SkeletonBlock rounded="xl" className="h-10 flex-1 max-w-xl bg-slate-700" />
        <div className="flex gap-3">
          <SkeletonBlock rounded="lg" className="h-8 w-20 bg-slate-700" />
          <SkeletonBlock rounded="lg" className="h-8 w-20 bg-slate-700" />
        </div>
      </div>
    </div>
  );
}

/** TableSkeleton — generic data table skeleton. */
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-4 gap-4 border-b border-slate-100 bg-slate-50 p-4">
        {Array.from({ length: cols }).map((_, c) => (
          <SkeletonBlock key={c} rounded="md" className="h-4 w-20" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid grid-cols-4 gap-4 p-4">
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBlock key={c} rounded="md" className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** CheckoutSkeleton — mirrors the 2-column layout of the checkout page. */
export function CheckoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading checkout" className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Left Column (Address & Payment) */}
      <div className="space-y-5 lg:col-span-3">
        {/* Address Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5 flex items-center justify-between">
            <SkeletonBlock rounded="md" className="h-4 w-36" />
            <SkeletonBlock rounded="md" className="h-4 w-24" />
          </div>
          <div className="p-5 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-4 space-y-2">
                <SkeletonBlock rounded="md" className="h-4 w-1/3" />
                <SkeletonBlock rounded="md" className="h-3 w-1/4" />
                <SkeletonBlock rounded="md" className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        </div>

        {/* Payment Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5">
            <SkeletonBlock rounded="md" className="h-4 w-32" />
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <SkeletonBlock key={i} rounded="xl" className="h-12 w-full" />
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <SkeletonBlock rounded="lg" className="h-10 w-full" />
              <div className="grid grid-cols-2 gap-3">
                <SkeletonBlock rounded="lg" className="h-10 w-full" />
                <SkeletonBlock rounded="lg" className="h-10 w-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column (Order Summary) */}
      <div className="lg:col-span-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <SkeletonBlock rounded="md" className="h-5 w-32" />
          <div className="space-y-3 divide-y divide-slate-100">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-3 pt-3">
                <SkeletonBlock rounded="lg" className="h-14 w-14 shrink-0" />
                <div className="flex-1 space-y-2">
                  <SkeletonBlock rounded="md" className="h-4 w-3/4" />
                  <SkeletonBlock rounded="md" className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <div className="flex justify-between">
              <SkeletonBlock rounded="md" className="h-3 w-16" />
              <SkeletonBlock rounded="md" className="h-3 w-12" />
            </div>
            <div className="flex justify-between">
              <SkeletonBlock rounded="md" className="h-3 w-20" />
              <SkeletonBlock rounded="md" className="h-3 w-10" />
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <SkeletonBlock rounded="md" className="h-4 w-24" />
              <SkeletonBlock rounded="md" className="h-5 w-20" />
            </div>
          </div>
          <SkeletonBlock rounded="xl" className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

/** MessagesSkeleton — mirrors the 2-pane chat layout for messages/live chat. */
export function MessagesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading messages" className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col lg:flex-row">
        {/* Left pane: Conversations List */}
        <div className="w-full border-b border-slate-200 lg:w-[360px] lg:border-b-0 lg:border-r">
          <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4">
            <SkeletonBlock rounded="xl" className="h-9 w-full" />
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <SkeletonBlock key={i} rounded="lg" className="h-7 w-16" />
              ))}
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <SkeletonBlock rounded="md" className="h-4 w-32" />
                  <SkeletonBlock rounded="md" className="h-3 w-12" />
                </div>
                <SkeletonBlock rounded="md" className="h-3 w-48" />
                <SkeletonBlock rounded="md" className="h-2.5 w-16" />
              </div>
            ))}
          </div>
        </div>

        {/* Right pane: Chat thread */}
        <div className="flex-1 flex flex-col min-h-[500px]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/50 p-4">
            <div className="flex items-center gap-3">
              <SkeletonBlock rounded="full" className="h-10 w-10" />
              <div className="space-y-1.5">
                <SkeletonBlock rounded="md" className="h-4 w-36" />
                <SkeletonBlock rounded="md" className="h-3 w-20" />
              </div>
            </div>
            <SkeletonBlock rounded="lg" className="h-8 w-24" />
          </div>

          {/* Messages body */}
          <div className="flex-1 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <SkeletonBlock rounded="full" className="h-8 w-8 shrink-0" />
              <SkeletonBlock rounded="2xl" className="h-16 w-2/3" />
            </div>
            <div className="flex items-start justify-end gap-3">
              <SkeletonBlock rounded="2xl" className="h-12 w-1/2" />
            </div>
            <div className="flex items-start gap-3">
              <SkeletonBlock rounded="full" className="h-8 w-8 shrink-0" />
              <SkeletonBlock rounded="2xl" className="h-20 w-3/5" />
            </div>
          </div>

          {/* Input bar */}
          <div className="border-t border-slate-200 bg-slate-50/50 p-4 flex gap-3">
            <SkeletonBlock rounded="xl" className="h-10 flex-1" />
            <SkeletonBlock rounded="xl" className="h-10 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** SettingsSkeleton — mirrors Account Settings layout (profile form + danger zone). */
export function SettingsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading settings" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        {/* Personal Info Form Skeleton */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 space-y-5">
          <div className="border-b border-slate-200 pb-4 space-y-2">
            <SkeletonBlock rounded="md" className="h-6 w-48" />
            <SkeletonBlock rounded="md" className="h-3.5 w-72" />
          </div>

          {/* Avatar Skeleton */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <SkeletonBlock rounded="full" className="h-20 w-20 shrink-0" />
            <div className="space-y-2 flex-1">
              <SkeletonBlock rounded="md" className="h-4 w-28" />
              <SkeletonBlock rounded="md" className="h-3 w-48" />
              <SkeletonBlock rounded="lg" className="h-8 w-32" />
            </div>
          </div>

          {/* Input fields */}
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-1.5">
                <SkeletonBlock rounded="md" className="h-3.5 w-24" />
                <SkeletonBlock rounded="xl" className="h-10 w-full" />
              </div>
            ))}
          </div>

          <SkeletonBlock rounded="xl" className="h-10 w-36" />
        </div>

        {/* Preferences Form Skeleton */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 space-y-4">
          <SkeletonBlock rounded="md" className="h-5 w-40" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-slate-100">
                <div className="space-y-1">
                  <SkeletonBlock rounded="md" className="h-4 w-32" />
                  <SkeletonBlock rounded="md" className="h-3 w-48" />
                </div>
                <SkeletonBlock rounded="full" className="h-6 w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column Skeleton */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <SkeletonBlock rounded="md" className="h-4 w-32" />
          <SkeletonBlock rounded="md" className="h-3 w-full" />
          <SkeletonBlock rounded="md" className="h-3 w-4/5" />
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/30 p-5 shadow-sm space-y-3">
          <SkeletonBlock rounded="md" className="h-4 w-28 bg-rose-200" />
          <SkeletonBlock rounded="md" className="h-3 w-full bg-rose-100" />
          <SkeletonBlock rounded="xl" className="h-9 w-32 bg-rose-200" />
        </div>
      </div>
    </div>
  );
}

