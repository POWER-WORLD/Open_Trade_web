"use client";

import { memo } from "react";
import type { BuyerWatchlistItem } from "@/types/account";

type WatchlistManagerProps = {
  items: BuyerWatchlistItem[];
  isBusy?: boolean;
  isLoading?: boolean;
  onMoveToCart: (itemId: string) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
};

export const WatchlistManager = memo(function WatchlistManager({
  items,
  isBusy = false,
  isLoading = false,
  onMoveToCart,
  onRemove,
}: WatchlistManagerProps) {
  if (isLoading) {
    return (
      <div className="h-44 sm:h-52 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
    );
  }

  if (items.length === 0) {
    return <p className="text-sm text-slate-600">Your watchlist is empty.</p>;
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <article key={item.item_id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{item.order_item_name}</p>
              <p className="text-xs text-slate-500">{item.item_type}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onMoveToCart(item.item_id)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Move to Cart
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onRemove(item.item_id)}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Remove
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
});

WatchlistManager.displayName = "WatchlistManager";
