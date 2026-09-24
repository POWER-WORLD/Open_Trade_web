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

/** ShopCardSkeleton — same as ProductCardSkeleton with a 2-col stats row. */
export function ShopCardSkeleton() {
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
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-1.5">
              <SkeletonBlock rounded="md" className="mx-auto h-4 w-12" />
              <SkeletonBlock rounded="md" className="mx-auto h-2.5 w-16" />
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

/** DetailPageSkeleton — for individual product / service detail pages. */
export function DetailPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-6 px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <SkeletonBlock rounded="2xl" className="aspect-square w-full" />
          <div className="flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <SkeletonBlock key={i} rounded="xl" className="h-16 w-16 shrink-0" />
            ))}
          </div>
        </div>
        <div className="space-y-4 lg:col-span-7">
          <SkeletonBlock rounded="md" className="h-3 w-28" />
          <SkeletonBlock rounded="lg" className="h-8 w-full" />
          <SkeletonBlock rounded="lg" className="h-8 w-3/4" />
          <div className="flex items-center gap-3">
            <SkeletonBlock rounded="md" className="h-4 w-24" />
            <SkeletonBlock rounded="md" className="h-4 w-16" />
          </div>
          <SkeletonBlock rounded="lg" className="h-10 w-32" />
          <div className="space-y-2">
            <SkeletonBlock rounded="md" className="h-3 w-full" />
            <SkeletonBlock rounded="md" className="h-3 w-full" />
            <SkeletonBlock rounded="md" className="h-3 w-4/5" />
          </div>
          <div className="flex gap-3 pt-2">
            <SkeletonBlock rounded="xl" className="h-12 flex-1" />
            <SkeletonBlock rounded="xl" className="h-12 w-12 shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
