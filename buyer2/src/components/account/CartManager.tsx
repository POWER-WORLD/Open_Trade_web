"use client";

import type { BuyerCartItem } from "@/types/account";

type CartManagerProps = {
  items: BuyerCartItem[];
  isBusy?: boolean;
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
};

export function CartManager({ items, isBusy = false, onUpdateQuantity, onRemove }: CartManagerProps) {
  const totalItems = items.reduce((sum, item) => sum + item.order_item_quantity, 0);
  const totalAmount = items.reduce((sum, item) => {
    if (item.order_item_price === null || item.order_item_price === undefined) {
      return sum;
    }

    return sum + item.order_item_price * item.order_item_quantity;
  }, 0);

  if (items.length === 0) {
    return <p className="text-sm text-slate-600">Your cart is empty.</p>;
  }

  return (
    <>
      <div className="space-y-2.5">
        {items.map((item) => (
          <article key={item.item_id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{item.order_item_name}</p>
                <p className="text-xs text-slate-500">{item.item_type}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {item.order_item_currency ?? "USD"} {item.order_item_price?.toFixed(2) ?? "0.00"} each
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy || item.order_item_quantity <= 1}
                  onClick={() => void onUpdateQuantity(item.item_id, Math.max(1, item.order_item_quantity - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  -
                </button>
                <span className="min-w-8 text-center text-sm font-semibold text-slate-900">{item.order_item_quantity}</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onUpdateQuantity(item.item_id, Math.min(99, item.order_item_quantity + 1))}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  +
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onRemove(item.item_id)}
                  className="ml-1 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Remove
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
        Total items: {totalItems} • Estimated total: USD {totalAmount.toFixed(2)}
      </div>
    </>
  );
}
