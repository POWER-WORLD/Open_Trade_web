"use client";

import Image from "next/image";
import { memo } from "react";

import { AccountListSkeleton } from "@/components/ui/SkeletonLoader";
import type { BuyerWatchlistItem } from "@/types/account";
import { formatMoney } from "@/utils/formatters";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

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
    return <AccountListSkeleton count={4} />;
  }

  if (items.length === 0) {
    return <p className="text-sm text-slate-600">Your watchlist is empty.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const title = item.order_item_name || "Saved Item";
        const thumbnail = item.order_item_thumbnail || "";
        const price = item.order_item_price;
        const currency = item.order_item_currency || "INR";

        return (
          <article key={item.item_id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-start gap-3">
              {thumbnail ? (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <Image
                    src={thumbnail}
                    alt={title}
                    fill
                    sizes="56px"
                    className="object-cover"
                    unoptimized={shouldUnoptimizeImage(thumbnail)}
                  />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {item.item_type || "Item"}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-slate-900">{title}</h3>
                {typeof price === "number" && price > 0 && (
                  <p className="mt-1 text-sm font-bold text-slate-900">{formatMoney(price, currency)}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onMoveToCart(item.item_id)}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Move to Cart
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onRemove(item.item_id)}
                className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Remove
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
});

WatchlistManager.displayName = "WatchlistManager";
