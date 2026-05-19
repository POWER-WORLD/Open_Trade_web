"use client";

type ProductActionsProps = {
  inStock: boolean;
  variant?: "default" | "sticky";
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onContactSeller?: () => void;
  onWishlist?: () => void;
};

export function ProductActions({ inStock, variant = "default", onAddToCart, onBuyNow, onContactSeller, onWishlist }: ProductActionsProps) {
  if (variant === "sticky") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!inStock}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-cart-plus text-xs" />
          Add to Cart
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-bolt text-xs" />
          Buy Now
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
          disabled={!inStock}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-cart-plus text-xs" />
          Add to Cart
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={!inStock}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-bolt text-xs" />
          Buy Now
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactSeller}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
        >
          <i className="fa-solid fa-message text-xs" />
          Contact Seller
        </button>
        <button
          type="button"
          onClick={onWishlist}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
        >
          <i className="fa-regular fa-heart text-xs" />
          Wishlist
        </button>
      </div>
    </div>
  );
}
