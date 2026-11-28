"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError("");

    async function fetchWishlist() {
      try {
        const response = await buyerApi.getWatchlist({ signal: controller.signal });
        if (!controller.signal.aborted && isMounted) {
          setWishlist(response?.data ?? null);
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          const message =
            requestError instanceof Error ? requestError.message : "Unable to load wishlist.";
          setError(message);
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchWishlist();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [refreshTrigger]);

  const removeItem = useCallback(
    async (itemId: string) => {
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
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to remove item.";
        setError(message);
        setRefreshTrigger((prev) => prev + 1);
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const moveToCart = useCallback(
    async (itemId: string) => {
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
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to move item to cart.";
        setError(message);
        setRefreshTrigger((prev) => prev + 1);
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const wishlistItems = useMemo(() => wishlist?.items ?? [], [wishlist?.items]);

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
            items={wishlistItems}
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
