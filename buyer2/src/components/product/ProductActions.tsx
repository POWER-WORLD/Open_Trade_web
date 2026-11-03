"use client";

import { CircularSpinner } from "@/components/ui/SkeletonLoader";

type ProductActionsProps = {
  inStock: boolean;
  variant?: "default" | "sticky";
  isCartBusy?: boolean;
  isBuyNowBusy?: boolean;
  isWishlistBusy?: boolean;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onContactSeller?: () => void;
  onWishlist?: () => void;
};

export function ProductActions({
  inStock,
  variant = "default",
  isCartBusy = false,
  isBuyNowBusy = false,
  isWishlistBusy = false,
  onAddToCart,
  onBuyNow,
  onContactSeller,
  onWishlist,
}: ProductActionsProps) {
  if (variant === "sticky") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!inStock || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-800" />
          ) : (
            <i className="fa-solid fa-cart-plus text-xs" />
          )}
          <span>{isCartBusy ? "Adding..." : "Add to Cart"}</span>
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock || isBuyNowBusy}
          aria-busy={isBuyNowBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBuyNowBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <i className="fa-solid fa-bolt text-xs" />
          )}
          <span>{isBuyNowBusy ? "Processing..." : "Buy Now"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!inStock || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-800" />
          ) : (
            <i className="fa-solid fa-cart-plus text-xs" />
          )}
          <span>{isCartBusy ? "Adding to Cart..." : "Add to Cart"}</span>
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock || isBuyNowBusy}
          aria-busy={isBuyNowBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBuyNowBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <i className="fa-solid fa-bolt text-xs" />
          )}
          <span>{isBuyNowBusy ? "Processing..." : "Buy Now"}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactSeller}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950"
        >
          <i className="fa-solid fa-message text-xs" />
          Contact Seller
        </button>
        <button
          type="button"
          onClick={onWishlist}
          disabled={isWishlistBusy}
          aria-busy={isWishlistBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isWishlistBusy ? (
            <CircularSpinner sizeClass="h-3.5 w-3.5" colorClass="border-slate-700" />
          ) : (
            <i className="fa-regular fa-heart text-xs" />
          )}
          <span>{isWishlistBusy ? "Saving..." : "Wishlist"}</span>
        </button>
      </div>
    </div>
  );
}
