"use client";

import { memo, useCallback, useState } from "react";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { AppIcon } from "@/components/ui/AppIcon";

type ProductActionsProps = {
  inStock: boolean;
  variant?: "default" | "sticky";
  isCartBusy?: boolean;
  isBuyNowBusy?: boolean;
  isWishlistBusy?: boolean;
  isWishlisted?: boolean;
  quantity?: number;
  maxQuantity?: number;
  priceSnippet?: string;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onContactSeller?: () => void;
  onWishlist?: () => void;
  onQuantityChange?: (qty: number) => void;
};

export const ProductActions = memo(function ProductActions({
  inStock,
  variant = "default",
  isCartBusy = false,
  isBuyNowBusy = false,
  isWishlistBusy = false,
  isWishlisted = false,
  quantity: externalQuantity,
  maxQuantity = 99,
  priceSnippet,
  onAddToCart,
  onBuyNow,
  onContactSeller,
  onWishlist,
  onQuantityChange,
}: ProductActionsProps) {
  const [internalQuantity, setInternalQuantity] = useState(1);
  const currentQuantity = externalQuantity ?? internalQuantity;

  const handleDecreaseQuantity = useCallback(() => {
    if (currentQuantity > 1) {
      const next = currentQuantity - 1;
      setInternalQuantity(next);
      onQuantityChange?.(next);
    }
  }, [currentQuantity, onQuantityChange]);

  const handleIncreaseQuantity = useCallback(() => {
    if (currentQuantity < maxQuantity) {
      const next = currentQuantity + 1;
      setInternalQuantity(next);
      onQuantityChange?.(next);
    }
  }, [currentQuantity, maxQuantity, onQuantityChange]);

  // ─── Mobile Sticky Bottom Action Bar ───────────────────────────────────────
  if (variant === "sticky") {
    return (
      <div className="mx-auto flex w-full max-w-lg items-center gap-2">
        {priceSnippet && (
          <div className="min-w-0 pr-1">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Total</p>
            <p className="truncate text-base font-bold text-slate-900">{priceSnippet}</p>
          </div>
        )}

        {/* Quick Wishlist Toggle */}
        <button
          type="button"
          onClick={onWishlist}
          disabled={isWishlistBusy}
          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:border-slate-400 hover:text-rose-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isWishlistBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-700" />
          ) : (
            <AppIcon name={`${isWishlisted ? "fa-solid text-rose-500" : "fa-regular"} fa-heart text-base`} />
          )}
        </button>

        {/* Add to Cart */}
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!inStock || isCartBusy}
          aria-busy={isCartBusy}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-slate-800 bg-slate-900 px-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <AppIcon name="cart-plus" className="text-xs" />
          )}
          <span className="truncate">{isCartBusy ? "Adding..." : "Add to Cart"}</span>
        </button>

        {/* Buy Now */}
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock || isBuyNowBusy}
          aria-busy={isBuyNowBusy}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isBuyNowBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
          ) : (
            <AppIcon name="bolt" className="text-xs" />
          )}
          <span className="truncate">{isBuyNowBusy ? "Redirecting..." : "Buy Now"}</span>
        </button>
      </div>
    );
  }

  // ─── Desktop / In-Page Default Purchase Box ────────────────────────────────
  return (
    <div className="space-y-3.5 pt-2">
      {/* Quantity Stepper (when in stock) */}
      {inStock && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Quantity
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDecreaseQuantity}
              disabled={currentQuantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <AppIcon name="minus" className="text-xs" />
            </button>
            <span
              aria-live="polite"
              className="w-10 text-center text-sm font-bold text-slate-900"
            >
              {currentQuantity}
            </span>
            <button
              type="button"
              onClick={handleIncreaseQuantity}
              disabled={currentQuantity >= maxQuantity}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <AppIcon name="plus" className="text-xs" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!inStock || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-800 bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <AppIcon name="cart-plus" className="text-sm" />
          )}
          <span>{isCartBusy ? "Adding to Cart..." : "Add to Cart"}</span>
        </button>

        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock || isBuyNowBusy}
          aria-busy={isBuyNowBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {isBuyNowBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
          ) : (
            <AppIcon name="bolt" className="text-sm" />
          )}
          <span>{isBuyNowBusy ? "Processing..." : "Buy Now"}</span>
        </button>
      </div>

      {/* Secondary CTAs */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactSeller}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <AppIcon name="comment-dots" className="text-xs text-slate-500" />
          <span>Contact Seller</span>
        </button>

        <button
          type="button"
          onClick={onWishlist}
          disabled={isWishlistBusy}
          aria-busy={isWishlistBusy}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${
            isWishlisted
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
          }`}
        >
          {isWishlistBusy ? (
            <CircularSpinner sizeClass="h-3.5 w-3.5" colorClass="border-slate-700" />
          ) : (
            <AppIcon name={`${isWishlisted ? "fa-solid text-rose-500" : "fa-regular"} fa-heart text-xs`} />
          )}
          <span>{isWishlistBusy ? "Saving..." : isWishlisted ? "In Wishlist" : "Save for Later"}</span>
        </button>
      </div>
    </div>
  );
});

ProductActions.displayName = "ProductActions";
