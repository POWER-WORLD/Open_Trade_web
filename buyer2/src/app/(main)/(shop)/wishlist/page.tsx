"use client";

import { useCallback, useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { WatchlistManager } from "@/components/account/WatchlistManager";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import type { BuyerWatchlistItem } from "@/types/account";

type WishlistPayload = {
  items: BuyerWatchlistItem[];
  total_items: number;
};

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<WishlistPayload | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadWishlist = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError("");

    try {
      const response = await buyerApi.getWatchlist();
      setWishlist(response?.data ?? null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to load wishlist.";
      setError(message);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  const removeItem = async (itemId: string) => {
    setSuccess("");
    setError("");
    setIsSaving(true);

    try {
      setWishlist((prev) => {
        if (!prev) return prev;
        const newItems = prev.items.filter((item) => item.ref_id !== itemId && item.item_id !== itemId);
        return {
          ...prev,
          items: newItems,
          total_items: newItems.length,
        };
      });

      await buyerApi.removeWatchlistItem(itemId);
      setSuccess("Item removed from watchlist.");
      await loadWishlist(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to remove item.";
      setError(message);
      await loadWishlist(false);
    } finally {
      setIsSaving(false);
    }
  };

  const moveToCart = async (itemId: string) => {
    setSuccess("");
    setError("");
    setIsSaving(true);

    try {
      setWishlist((prev) => {
        if (!prev) return prev;
        const newItems = prev.items.filter((item) => item.ref_id !== itemId && item.item_id !== itemId);
        return {
          ...prev,
          items: newItems,
          total_items: newItems.length,
        };
      });

      await buyerApi.moveWatchlistItemToCart(itemId);
      setSuccess("Item moved to cart.");
      window.dispatchEvent(new CustomEvent("buyer:cart-updated"));
      await loadWishlist(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to move item to cart.";
      setError(message);
      await loadWishlist(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Watchlist"
        subtitle="Track saved products and services, then move them to cart when you are ready."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <WatchlistManager
            items={wishlist?.items ?? []}
            isBusy={isSaving}
            isLoading={isLoading}
            onMoveToCart={moveToCart}
            onRemove={removeItem}
          />
        </article>
      </AccountPageShell>
    </RequireAuth>
  );
}
