"use client";

import { memo } from "react";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { AppIcon } from "@/components/ui/AppIcon";

type ServiceActionsProps = {
  isBookable: boolean;
  variant?: "default" | "sticky";
  isCartBusy?: boolean;
  isBookBusy?: boolean;
  isSaveBusy?: boolean;
  isSaved?: boolean;
  priceSnippet?: string;
  onBookNow?: () => void;
  onAddToWorkCart?: () => void;
  onContactProvider?: () => void;
  onSave?: () => void;
  onCompare?: () => void;
};

export const ServiceActions = memo(function ServiceActions({
  isBookable,
  variant = "default",
  isCartBusy = false,
  isBookBusy = false,
  isSaveBusy = false,
  isSaved = false,
  priceSnippet,
  onBookNow,
  onAddToWorkCart,
  onContactProvider,
  onSave,
  onCompare,
}: ServiceActionsProps) {
  // ─── Mobile Sticky Bottom Action Bar ───────────────────────────────────────
  if (variant === "sticky") {
    return (
      <div className="mx-auto flex w-full max-w-lg items-center gap-2">
        {priceSnippet && (
          <div className="min-w-0 pr-1">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Starting</p>
            <p className="truncate text-base font-bold text-slate-900">{priceSnippet}</p>
          </div>
        )}

        {/* Quick Wishlist / Save */}
        <button
          type="button"
          onClick={onSave}
          disabled={isSaveBusy}
          aria-label={isSaved ? "Remove from saved services" : "Save service"}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:border-slate-400 hover:text-rose-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaveBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-700" />
          ) : (
            <AppIcon name={`${isSaved ? "fa-solid text-rose-500" : "fa-regular"} fa-heart text-base`} />
          )}
        </button>

        {/* Add to Work Cart */}
        <button
          type="button"
          onClick={onAddToWorkCart}
          disabled={!isBookable || isCartBusy}
          aria-busy={isCartBusy}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-slate-800 bg-slate-900 px-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <AppIcon name="briefcase" className="text-xs" />
          )}
          <span className="truncate">{isCartBusy ? "Adding..." : "Add to Cart"}</span>
        </button>

        {/* Book Now */}
        <button
          type="button"
          onClick={onBookNow}
          disabled={!isBookable || isBookBusy}
          aria-busy={isBookBusy}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isBookBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
          ) : (
            <AppIcon name="calendar-check" className="text-xs" />
          )}
          <span className="truncate">{isBookBusy ? "Opening..." : "Book Now"}</span>
        </button>
      </div>
    );
  }

  // ─── Desktop / In-Page Default Actions ─────────────────────────────────────
  return (
    <div className="space-y-3 pt-2">
      {/* Primary CTAs */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onBookNow}
          disabled={!isBookable || isBookBusy}
          aria-busy={isBookBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {isBookBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
          ) : (
            <AppIcon name="calendar-check" className="text-sm" />
          )}
          <span>{isBookBusy ? "Opening Schedule..." : "Book Service Now"}</span>
        </button>

        <button
          type="button"
          onClick={onAddToWorkCart}
          disabled={!isBookable || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-800 bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <AppIcon name="briefcase" className="text-sm" />
          )}
          <span>{isCartBusy ? "Adding..." : "Add to Work Cart"}</span>
        </button>
      </div>

      {/* Secondary CTAs */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactProvider}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <AppIcon name="comment-dots" className="text-xs text-slate-500" />
          <span>Contact Provider</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={isSaveBusy}
          aria-busy={isSaveBusy}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 ${
            isSaved
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
          }`}
        >
          {isSaveBusy ? (
            <CircularSpinner sizeClass="h-3.5 w-3.5" colorClass="border-slate-700" />
          ) : (
            <AppIcon name={`${isSaved ? "fa-solid text-rose-500" : "fa-regular"} fa-heart text-xs`} />
          )}
          <span>{isSaveBusy ? "Saving..." : isSaved ? "Saved" : "Save Service"}</span>
        </button>
      </div>

      {onCompare && (
        <button
          type="button"
          onClick={onCompare}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <AppIcon name="scale-balanced" className="text-xs" />
          <span>Compare With Similar Services</span>
        </button>
      )}
    </div>
  );
});

ServiceActions.displayName = "ServiceActions";
