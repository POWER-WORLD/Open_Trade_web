/**
 * SkeletonLoader — Enterprise loading state primitives & composite skeletons.
 *
 * Implements accessible, responsive loading placeholders with WCAG 2.1 compliance
 * (role="status", aria-live="polite", aria-label, sr-only fallback), smooth shimmer
 * animation overlays, and zero cumulative layout shift (CLS).
 */
"use client";

import { memo, type HTMLAttributes } from "react";
import {
  DENSE_CARD_LIST_CLASS,
  SERVICE_CARD_GRID_CLASS,
  SHOP_CARD_GRID_CLASS,
} from "@/constants/cardLayout";

// ─── Atomic Skeleton Block Primitive ─────────────────────────────────────────

export type SkeletonBlockProps = HTMLAttributes<HTMLDivElement> & {
  className?: string;
  rounded?: "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";
  shimmer?: boolean;
};

const RADIUS_MAP: Record<NonNullable<SkeletonBlockProps["rounded"]>, string> = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  full: "rounded-full",
};

export const SkeletonBlock = memo(function SkeletonBlock({
  className = "",
  rounded = "lg",
  shimmer = true,
  ...rest
}: SkeletonBlockProps) {
  const radiusClass = RADIUS_MAP[rounded] || "rounded-lg";

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-slate-100/90 border border-slate-200/60 ${radiusClass} ${
        shimmer ? "shimmer-effect" : "animate-pulse"
      } ${className}`}
      {...rest}
    />
  );
});

// ─── Circular Spinner (Inline Actions & Spinners) ────────────────────────────

export type CircularSpinnerProps = {
  sizeClass?: string;
  colorClass?: string;
  className?: string;
  label?: string;
};

export const CircularSpinner = memo(function CircularSpinner({
  sizeClass = "h-5 w-5",
  colorClass = "border-amber-500",
  className = "",
  label = "Loading…",
}: CircularSpinnerProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <span
        className={`${sizeClass} ${colorClass} animate-spin rounded-full border-2 border-t-transparent`}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
});

// ─── Text Skeleton Variant ───────────────────────────────────────────────────

export type TextSkeletonProps = {
  lines?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  lastLineWidth?: "full" | "three-quarters" | "two-thirds" | "half";
  className?: string;
  shimmer?: boolean;
};

const TEXT_HEIGHT_MAP: Record<NonNullable<TextSkeletonProps["size"]>, string> = {
  xs: "h-2.5",
  sm: "h-3.5",
  md: "h-4",
  lg: "h-5",
  xl: "h-6",
};

const LAST_LINE_WIDTH_MAP: Record<NonNullable<TextSkeletonProps["lastLineWidth"]>, string> = {
  full: "w-full",
  "three-quarters": "w-3/4",
  "two-thirds": "w-2/3",
  half: "w-1/2",
};

export const TextSkeleton = memo(function TextSkeleton({
  lines = 3,
  size = "md",
  lastLineWidth = "three-quarters",
  className = "",
  shimmer = true,
}: TextSkeletonProps) {
  const heightClass = TEXT_HEIGHT_MAP[size] || "h-4";
  const lastWidthClass = LAST_LINE_WIDTH_MAP[lastLineWidth] || "w-3/4";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading text content"
      className={`flex flex-col gap-2.5 ${className}`}
    >
      <span className="sr-only">Loading content...</span>
      {Array.from({ length: Math.max(1, lines) }, (_, index) => {
        const isLast = index === lines - 1;
        const widthClass = isLast && lines > 1 ? lastWidthClass : "w-full";

        return (
          <SkeletonBlock
            key={index}
            shimmer={shimmer}
            className={`${heightClass} ${widthClass}`}
            rounded="md"
          />
        );
      })}
    </div>
  );
});

// ─── Avatar Skeleton Variant ─────────────────────────────────────────────────

export type AvatarSkeletonProps = {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  shape?: "circle" | "squircle";
  withText?: boolean;
  className?: string;
  shimmer?: boolean;
};

const AVATAR_SIZE_MAP: Record<NonNullable<AvatarSkeletonProps["size"]>, { box: string; roundedSquircle: string }> = {
  xs: { box: "h-6 w-6", roundedSquircle: "rounded-lg" },
  sm: { box: "h-8 w-8", roundedSquircle: "rounded-xl" },
  md: { box: "h-10 w-10", roundedSquircle: "rounded-2xl" },
  lg: { box: "h-12 w-12", roundedSquircle: "rounded-2xl" },
  xl: { box: "h-16 w-16", roundedSquircle: "rounded-3xl" },
  "2xl": { box: "h-20 w-20", roundedSquircle: "rounded-3xl" },
};

export const AvatarSkeleton = memo(function AvatarSkeleton({
  size = "md",
  shape = "circle",
  withText = false,
  className = "",
  shimmer = true,
}: AvatarSkeletonProps) {
  const sizeConfig = AVATAR_SIZE_MAP[size] || AVATAR_SIZE_MAP.md;
  const radius = shape === "circle" ? "full" : "2xl";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading avatar"
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <span className="sr-only">Loading user profile...</span>
      <SkeletonBlock
        shimmer={shimmer}
        rounded={radius}
        className={`${sizeConfig.box} flex-shrink-0`}
      />
      {withText ? (
        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <SkeletonBlock shimmer={shimmer} className="h-4 w-28" rounded="sm" />
          <SkeletonBlock shimmer={shimmer} className="h-3 w-16" rounded="sm" />
        </div>
      ) : null}
    </div>
  );
});

// ─── Card Skeleton Variant ───────────────────────────────────────────────────

export type CardSkeletonProps = {
  variant?: "product" | "shop" | "service" | "provider" | "compact" | "block";
  className?: string;
  shimmer?: boolean;
};

export const CardSkeleton = memo(function CardSkeleton({
  variant = "product",
  className = "",
  shimmer = true,
}: CardSkeletonProps) {
  if (variant === "block") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading card"
        className={`h-[360px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 ${
          shimmer ? "shimmer-effect" : "animate-pulse"
        } ${className}`}
      >
        <span className="sr-only">Loading item details...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading card content"
      className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs ${className}`}
    >
      <span className="sr-only">Loading item card...</span>

      {/* 1. Media + single badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <SkeletonBlock shimmer={shimmer} className="h-full w-full border-0" rounded="none" />
        <SkeletonBlock shimmer={shimmer} className="absolute left-3 top-3 h-5 w-16 bg-white/80" rounded="full" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {/* 2. Seller / categories line */}
        <SkeletonBlock shimmer={shimmer} className="h-3.5 w-24" rounded="md" />

        {/* 3. Title */}
        <div className="space-y-1.5">
          <SkeletonBlock shimmer={shimmer} className="h-4 w-5/6" rounded="md" />
          <SkeletonBlock shimmer={shimmer} className="h-4 w-2/3" rounded="md" />
        </div>

        {/* 4. Rating */}
        <SkeletonBlock shimmer={shimmer} className="h-3.5 w-24" rounded="md" />

        {/* 5. Price / metric */}
        <SkeletonBlock shimmer={shimmer} className="h-5 w-24" rounded="md" />

        {/* 6. Primary action */}
        <SkeletonBlock shimmer={shimmer} className="mt-auto h-10 w-full" rounded="xl" />
      </div>
    </div>
  );
});

// ─── Specialized Card Skeleton Primitives ───────────────────────────────────

/** ProductCardSkeleton — structured skeleton representing a loading product card. */
export const ProductCardSkeleton = memo(function ProductCardSkeleton({ className = "" }: { className?: string }) {
  return <CardSkeleton variant="product" className={className} />;
});

/** ShopCardSkeleton — structured 5-6 element skeleton representing a loading shop card. */
export const ShopCardSkeleton = memo(function ShopCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading shop"
      className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs ${className}`}
    >
      <span className="sr-only">Loading shop storefront...</span>
      {/* 1. Cover media + badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <SkeletonBlock shimmer className="h-full w-full border-0" rounded="none" />
        <SkeletonBlock shimmer className="absolute left-3 top-3 h-5 w-20 bg-white/80" rounded="full" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {/* 2. Store name */}
        <SkeletonBlock shimmer className="h-4 w-3/4" rounded="md" />
        {/* 3. Categories + location */}
        <SkeletonBlock shimmer className="h-3.5 w-4/5" rounded="md" />
        {/* 4. Rating */}
        <SkeletonBlock shimmer className="h-3.5 w-24" rounded="md" />
        {/* 5. Key metric */}
        <SkeletonBlock shimmer className="h-4 w-28" rounded="md" />
        {/* 6. Primary CTA */}
        <SkeletonBlock shimmer className="mt-auto h-10 w-full" rounded="xl" />
      </div>
    </div>
  );
});

/** ProviderCardSkeleton — structured 5-6 element skeleton representing a loading service provider card. */
export const ProviderCardSkeleton = memo(function ProviderCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading service provider"
      className={`flex h-full w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs ${className}`}
    >
      <span className="sr-only">Loading provider profile...</span>
      {/* 1. Cover media + badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <SkeletonBlock shimmer className="h-full w-full border-0" rounded="none" />
        <SkeletonBlock shimmer className="absolute left-3 top-3 h-5 w-24 bg-white/80" rounded="full" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {/* 2. Provider name */}
        <SkeletonBlock shimmer className="h-4 w-3/4" rounded="md" />
        {/* 3. Categories + location */}
        <SkeletonBlock shimmer className="h-3.5 w-4/5" rounded="md" />
        {/* 4. Rating */}
        <SkeletonBlock shimmer className="h-3.5 w-24" rounded="md" />
        {/* 5. Key metric */}
        <SkeletonBlock shimmer className="h-4 w-28" rounded="md" />
        {/* 6. Primary CTA */}
        <SkeletonBlock shimmer className="mt-auto h-10 w-full" rounded="xl" />
      </div>
    </div>
  );
});

/** ServiceCardSkeleton — structured skeleton representing a loading service card. */
export const ServiceCardSkeleton = memo(function ServiceCardSkeleton({ className = "" }: { className?: string }) {
  return <CardSkeleton variant="service" className={className} />;
});

// ─── Card Grid Loader ────────────────────────────────────────────────────────

export type CardGridSkeletonProps = {
  count?: number;
  variant?: "product" | "shop" | "provider" | "service";
  gridClassName?: string;
};

export const CardGridSkeleton = memo(function CardGridSkeleton({
  count = 8,
  variant = "product",
  gridClassName = "",
}: CardGridSkeletonProps) {
  const resolvedGridClass =
    variant === "shop"
      ? `grid ${SHOP_CARD_GRID_CLASS}`
      : variant === "service"
      ? `grid ${SERVICE_CARD_GRID_CLASS}`
      : DENSE_CARD_LIST_CLASS;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading catalog items"
      className={`${resolvedGridClass} ${gridClassName}`.trim()}
    >
      <span className="sr-only">Loading items...</span>
      {Array.from({ length: count }, (_, idx) => {
        if (variant === "shop") return <ShopCardSkeleton key={idx} />;
        if (variant === "provider") return <ProviderCardSkeleton key={idx} />;
        if (variant === "service") return <ServiceCardSkeleton key={idx} />;
        return <ProductCardSkeleton key={idx} />;
      })}
    </div>
  );
});

// ─── Table Skeleton Variant ──────────────────────────────────────────────────

export type TableSkeletonProps = {
  rows?: number;
  cols?: number;
  showHeader?: boolean;
  className?: string;
  shimmer?: boolean;
};

export const TableSkeleton = memo(function TableSkeleton({
  rows = 5,
  cols = 4,
  showHeader = true,
  className = "",
  shimmer = true,
}: TableSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading table data"
      className={`w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs ${className}`}
    >
      <span className="sr-only">Loading table records...</span>
      {showHeader ? (
        <div className="grid grid-flow-col auto-cols-fr gap-4 border-b border-slate-200/80 bg-slate-50/80 px-4 py-3.5 sm:px-6">
          {Array.from({ length: cols }, (_, i) => (
            <SkeletonBlock key={`th-${i}`} shimmer={shimmer} className="h-4 w-3/4" rounded="sm" />
          ))}
        </div>
      ) : null}

      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div
            key={`row-${rowIdx}`}
            className="grid grid-flow-col auto-cols-fr items-center gap-4 px-4 py-3.5 sm:px-6"
          >
            {Array.from({ length: cols }, (_, colIdx) => (
              <SkeletonBlock
                key={`cell-${rowIdx}-${colIdx}`}
                shimmer={shimmer}
                className={`h-4 ${colIdx === 0 ? "w-5/6" : colIdx === cols - 1 ? "w-1/2 ml-auto" : "w-2/3"}`}
                rounded="md"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

// ─── Detail Page Skeleton Variant ────────────────────────────────────────────

export type DetailSkeletonProps = {
  variant?: "product" | "service" | "shop";
  className?: string;
};

export const DetailSkeleton = memo(function DetailSkeleton({
  variant = "product",
  className = "",
}: DetailSkeletonProps) {
  const isService = variant === "service";
  const isShop = variant === "shop";
  const label = isService
    ? "Loading service details..."
    : isShop
    ? "Loading shop storefront..."
    : "Loading item specifications...";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-6 ${className}`}
    >
      <span className="sr-only">{label}</span>

      {/* Breadcrumb row */}
      <div className="mb-5 flex items-center gap-2">
        <SkeletonBlock shimmer className="h-4 w-16" rounded="sm" />
        <SkeletonBlock shimmer className="h-3 w-3" rounded="full" />
        <SkeletonBlock shimmer className="h-4 w-24" rounded="sm" />
        <SkeletonBlock shimmer className="h-3 w-3" rounded="full" />
        <SkeletonBlock shimmer className="h-4 w-36" rounded="sm" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Media gallery column */}
        <div className="lg:col-span-6 xl:col-span-7 space-y-4">
          <SkeletonBlock
            shimmer
            className={`${isShop ? "h-64 sm:h-80" : "aspect-square max-h-[520px]"} w-full rounded-2xl`}
            rounded="2xl"
          />
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {Array.from({ length: 4 }, (_, idx) => (
              <SkeletonBlock key={idx} shimmer className="h-20 w-20 flex-shrink-0 rounded-xl" rounded="xl" />
            ))}
          </div>
        </div>

        {/* Content & purchase column */}
        <div className="lg:col-span-6 xl:col-span-5 space-y-4">
          <SkeletonBlock shimmer className="h-4 w-28" rounded="full" />
          <SkeletonBlock shimmer className="h-8 w-5/6" rounded="lg" />
          <div className="flex items-center gap-3">
            <SkeletonBlock shimmer className="h-5 w-24" rounded="md" />
            <SkeletonBlock shimmer className="h-5 w-20" rounded="md" />
          </div>

          <div className="py-4 border-y border-slate-100 space-y-2">
            <SkeletonBlock shimmer className="h-9 w-36" rounded="lg" />
            <SkeletonBlock shimmer className="h-4 w-48" rounded="sm" />
          </div>

          <TextSkeleton lines={3} size="sm" />

          {/* Action buttons */}
          <div className="grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2">
            <SkeletonBlock shimmer className="h-12 w-full rounded-xl" rounded="xl" />
            <SkeletonBlock
              shimmer
              className={`h-12 w-full rounded-xl ${isService ? "bg-amber-100/90" : ""}`}
              rounded="xl"
            />
          </div>

          {/* Seller / Service Provider card box */}
          <div className="mt-6 rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <SkeletonBlock shimmer rounded="full" className="h-12 w-12 flex-shrink-0" />
              <div className="space-y-1.5 flex-1">
                <SkeletonBlock shimmer className="h-4 w-32" rounded="sm" />
                <SkeletonBlock shimmer className="h-3 w-20" rounded="sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

// ─── Preserved & Enhanced Backwards-Compatible Aliases ───────────────────────

/** SectionHeaderSkeleton — single block representing a loading section header. */
export const SectionHeaderSkeleton = memo(function SectionHeaderSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading section header"
      className="h-20 sm:h-24 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading section header...</span>
    </div>
  );
});

/** SidebarSkeleton — single block representing a loading sidebar. */
export const SidebarSkeleton = memo(function SidebarSkeleton() {
  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Loading filters"
      className="hidden lg:col-span-2 lg:block"
    >
      <span className="sr-only">Loading filter options...</span>
      <div className="h-[560px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
    </aside>
  );
});

/** HeroBannerSkeleton — loading hero banner. */
export const HeroBannerSkeleton = memo(function HeroBannerSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Loading featured promotions"
      className="h-[280px] sm:h-[320px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading banner promotion...</span>
    </section>
  );
});

/** TrendingCarouselSkeleton — loading trending block. */
export const TrendingCarouselSkeleton = memo(function TrendingCarouselSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading trending items"
      className="h-64 sm:h-72 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading trending collection...</span>
    </div>
  );
});

/** ListingPageSkeleton — composite full listing page skeleton. */
export type ListingPageSkeletonProps = {
  hasSidebar?: boolean;
  cardVariant?: "product" | "shop" | "provider" | "service";
  showHero?: boolean;
  cardCount?: number;
};

export const ListingPageSkeleton = memo(function ListingPageSkeleton({
  hasSidebar = true,
  cardVariant = "product",
  showHero = true,
  cardCount = 10,
}: ListingPageSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading catalog"
      className="space-y-4 lg:space-y-5"
    >
      <span className="sr-only">Loading marketplace page...</span>
      {showHero && <HeroBannerSkeleton />}

      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {hasSidebar && <SidebarSkeleton />}
          <main className={`w-full min-w-0 ${hasSidebar ? "lg:col-span-10" : "lg:col-span-12"} space-y-4`}>
            <SectionHeaderSkeleton />
            <CardGridSkeleton count={cardCount} variant={cardVariant} />
          </main>
        </div>
      </div>
    </div>
  );
});

/** CartItemRowSkeleton — loading cart item row. */
export const CartItemRowSkeleton = memo(function CartItemRowSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading cart item"
      className="h-20 sm:h-24 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading cart item...</span>
    </div>
  );
});

/** OrderRowSkeleton — loading order row. */
export const OrderRowSkeleton = memo(function OrderRowSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading order item"
      className="h-36 sm:h-44 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading order details...</span>
    </div>
  );
});

/** OrderCardSkeleton — alias for OrderRowSkeleton. */
export const OrderCardSkeleton = memo(function OrderCardSkeleton() {
  return <OrderRowSkeleton />;
});

/** AccountPageHeaderSkeleton — loading account header. */
export const AccountPageHeaderSkeleton = memo(function AccountPageHeaderSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Loading account dashboard"
      className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6"
    >
      <span className="sr-only">Loading account overview...</span>
      <div className="h-36 sm:h-44 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
    </section>
  );
});

/** NotificationRowSkeleton — loading notification item. */
export const NotificationRowSkeleton = memo(function NotificationRowSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading notification"
      className="h-20 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading alert...</span>
    </div>
  );
});

/** ProductGallerySkeleton — loading product gallery. */
export const ProductGallerySkeleton = memo(function ProductGallerySkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading product images"
      className="aspect-square max-h-[500px] w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading gallery view...</span>
    </div>
  );
});

/** ProductDetailsSkeleton — loading product details layout. */
export const ProductDetailsSkeleton = memo(function ProductDetailsSkeleton() {
  return <DetailSkeleton variant="product" />;
});

/** DetailPageSkeleton — backwards-compatible alias for ProductDetailsSkeleton. */
export const DetailPageSkeleton = memo(function DetailPageSkeleton() {
  return <DetailSkeleton variant="product" />;
});

/** ShopHeaderSkeleton — loading shop banner header. */
export const ShopHeaderSkeleton = memo(function ShopHeaderSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Loading shop banner"
      className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading shop header...</span>
    </section>
  );
});

/** ShopDetailsSkeleton — layout for loading shop storefront. */
export const ShopDetailsSkeleton = memo(function ShopDetailsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading shop"
      className="space-y-5 mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6"
    >
      <span className="sr-only">Loading shop profile...</span>
      <div className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
      <CardGridSkeleton count={8} variant="product" />
    </div>
  );
});

/** ServiceDetailsSkeleton — layout for loading service details. */
export const ServiceDetailsSkeleton = memo(function ServiceDetailsSkeleton() {
  return <DetailSkeleton variant="service" />;
});

/** ProviderDetailsSkeleton — layout for loading provider profile. */
export const ProviderDetailsSkeleton = memo(function ProviderDetailsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading provider profile"
      className="space-y-5 mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6"
    >
      <span className="sr-only">Loading provider details...</span>
      <div className="h-56 sm:h-64 w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
      <CardGridSkeleton count={6} variant="service" />
    </div>
  );
});

/** ReviewSkeleton — loading reviews. */
export const ReviewSkeleton = memo(function ReviewSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading reviews"
      className="h-44 sm:h-52 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading customer feedback...</span>
    </div>
  );
});

/** UserProfileSkeleton — loading user profile. */
export const UserProfileSkeleton = memo(function UserProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading profile"
      className="h-64 sm:h-72 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading user account...</span>
    </div>
  );
});

/** CategoriesSkeleton — loading categories bar. */
export const CategoriesSkeleton = memo(function CategoriesSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading categories"
      className="h-12 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading categories...</span>
    </div>
  );
});

/** SearchResultSkeleton — search results loading. */
export const SearchResultSkeleton = memo(function SearchResultSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Searching items"
      className="space-y-4"
    >
      <span className="sr-only">Searching marketplace catalog...</span>
      <div className="h-14 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
      <CardGridSkeleton count={count} />
    </div>
  );
});

/** NavbarSkeleton — single block for navbar placeholder. */
export const NavbarSkeleton = memo(function NavbarSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading navigation"
      className="h-16 w-full bg-slate-800 shimmer-effect"
    >
      <span className="sr-only">Loading navigation menu...</span>
    </div>
  );
});

/** CheckoutSkeleton — loading checkout layout. */
export const CheckoutSkeleton = memo(function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading checkout"
      className="grid grid-cols-1 gap-6 lg:grid-cols-5"
    >
      <span className="sr-only">Loading checkout overview...</span>
      <div className="h-[480px] rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect lg:col-span-3" />
      <div className="h-[380px] rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect lg:col-span-2" />
    </div>
  );
});

/** MessagesSkeleton — loading messages container. */
export const MessagesSkeleton = memo(function MessagesSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading messages"
      className="h-[600px] w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 shimmer-effect"
    >
      <span className="sr-only">Loading conversation history...</span>
    </div>
  );
});

/** SettingsSkeleton — loading settings layout. */
export const SettingsSkeleton = memo(function SettingsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading settings"
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"
    >
      <span className="sr-only">Loading user settings...</span>
      <div className="h-[480px] rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
      <div className="h-[320px] rounded-2xl border border-slate-200/60 bg-slate-100/80 shimmer-effect" />
    </div>
  );
});

/** AccountListSkeleton — standardized skeleton for account list pages (orders, bookings, addresses, inquiries, notifications). */
export const AccountListSkeleton = memo(function AccountListSkeleton({
  count = 4,
  withHeader = true,
  className = "",
}: {
  count?: number;
  withHeader?: boolean;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading account records"
      className={`space-y-4 ${className}`.trim()}
    >
      <span className="sr-only">Loading account records...</span>
      {withHeader ? <AccountPageHeaderSkeleton /> : null}
      <div className="mx-auto w-full max-w-[1920px] space-y-3 px-3 sm:px-4 lg:px-5 xl:px-6">
        {Array.from({ length: Math.max(1, count) }, (_, idx) => (
          <SkeletonBlock
            key={`account-list-skel-${idx}`}
            shimmer
            rounded="2xl"
            className="h-28 sm:h-32 w-full"
          />
        ))}
      </div>
    </div>
  );
});
