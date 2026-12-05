"use client";

import { memo, type ReactNode } from "react";
import { AppIcon } from "@/components/ui/AppIcon";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";

type ProductInfoProps = {
  productName: string;
  shortDescription: string;
  rating: number;
  reviewsCount: number;
  currentPriceLabel: string;
  originalPriceLabel: string | null;
  discountPercent: number;
  inStock: boolean;
  stockQuantity: number;
  shippingSummary: string;
  deliveryEstimate: string;
  returnPolicySummary: string;
  warrantyInfo?: string;
  brand?: string;
  categories?: string[];
  children?: ReactNode;
};

export const ProductInfo = memo(function ProductInfo({
  productName,
  shortDescription,
  rating,
  reviewsCount,
  currentPriceLabel,
  originalPriceLabel,
  discountPercent,
  inStock,
  stockQuantity,
  shippingSummary,
  deliveryEstimate,
  returnPolicySummary,
  warrantyInfo,
  brand,
  categories,
  children,
}: ProductInfoProps) {
  const isLowStock = inStock && stockQuantity <= 5 && stockQuantity > 0;
  const categoriesLabel = normalizeTaxonomyValues(categories).join(", ");

  return (
    <section
      aria-label="Product purchase details"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* Categories / Brand Eyebrow */}
      {(brand || categoriesLabel) && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {brand && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
              {brand}
            </span>
          )}
          {categoriesLabel && (
            <span className="text-slate-400">/ {categoriesLabel}</span>
          )}
        </div>
      )}

      {/* Title & Description */}
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {productName}
        </h1>
        {shortDescription && (
          <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
            {shortDescription}
          </p>
        )}
      </div>

      {/* Ratings & Reviews Bar */}
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200/60">
          <AppIcon name="star" className="text-amber-500 text-[11px]" />
          <span>{(rating || 0).toFixed(1)}</span>
        </div>
        <a
          href="#product-reviews"
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900 hover:underline"
        >
          {(reviewsCount || 0).toLocaleString()} {(reviewsCount === 1 ? "customer rating" : "customer ratings")}
        </a>
        <span className="text-slate-300">|</span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
          <AppIcon name="shield-check" className="text-emerald-600" />
          Verified Authentic
        </span>
      </div>

      {/* Price & Discount Showcase */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-1">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-3xl font-extrabold text-slate-900">
            {currentPriceLabel}
          </span>
          {originalPriceLabel && (
            <span className="text-sm font-medium text-slate-500 line-through">
              {originalPriceLabel}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
              Save {discountPercent}%
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          Inclusive of all applicable taxes.
        </p>
      </div>

      {/* Stock Availability Pill */}
      <div
        className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
          !inStock
            ? "border-rose-200 bg-rose-50/60 text-rose-800"
            : isLowStock
            ? "border-amber-200 bg-amber-50/60 text-amber-800"
            : "border-emerald-200 bg-emerald-50/60 text-emerald-800"
        }`}
      >
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            !inStock
              ? "bg-rose-500"
              : isLowStock
              ? "bg-amber-500 animate-pulse"
              : "bg-emerald-500"
          }`}
        />
        <span>
          {!inStock
            ? "Currently Out of Stock"
            : isLowStock
            ? `Only ${stockQuantity} unit${stockQuantity === 1 ? "" : "s"} left - order soon`
            : `In Stock (${stockQuantity} units available)`}
        </span>
      </div>

      {/* Purchase Actions (Quantity Stepper, Add to Cart, Buy Now) */}
      {children}

      {/* Key Guarantees & Delivery Highlights */}
      <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <AppIcon name="truck-fast" className="text-[10px]" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Shipping</p>
            <p className="text-slate-500 leading-snug">{shippingSummary || "Standard delivery"}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <AppIcon name="clock" className="text-[10px]" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Estimated Delivery</p>
            <p className="text-slate-500 leading-snug">{deliveryEstimate || "2-4 business days"}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <AppIcon name="rotate-left" className="text-[10px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Returns &amp; Replacement</p>
            <p className="text-slate-500 leading-snug">{returnPolicySummary || "7-day easy return policy"}</p>
          </div>
        </div>

        {warrantyInfo && (
          <div className="flex items-start gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
              <AppIcon name="shield-check" className="text-[10px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-slate-800">Warranty Coverage</p>
              <p className="text-slate-500 leading-snug">{warrantyInfo}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});

ProductInfo.displayName = "ProductInfo";
