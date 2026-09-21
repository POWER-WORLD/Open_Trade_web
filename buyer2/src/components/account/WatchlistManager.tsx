"use client";

import type { BuyerWatchlistItem } from "@/types/account";

type WatchlistManagerProps = {
  items: BuyerWatchlistItem[];
  isBusy?: boolean;
  isLoading?: boolean;
  onMoveToCart: (itemId: string) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
};

export function WatchlistManager({
  items,
  isBusy = false,
  isLoading = false,
  onMoveToCart,
  onRemove,
}: WatchlistManagerProps) {
  if (isLoading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <article key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2 flex-1 max-w-sm">
                <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-1/4 rounded bg-slate-200 animate-pulse" />
              </div>

              <div className="flex gap-2">
                <div className="h-8 w-24 rounded bg-slate-200 animate-pulse" />
                <div className="h-8 w-16 rounded bg-slate-200 animate-pulse" />
              </div>
            </div>
          </article>
        ))}
      </div>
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
}
