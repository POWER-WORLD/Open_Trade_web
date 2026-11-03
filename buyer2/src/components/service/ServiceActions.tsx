"use client";

import { CircularSpinner } from "@/components/ui/SkeletonLoader";

type ServiceActionsProps = {
  isBookable: boolean;
  variant?: "default" | "sticky";
  isCartBusy?: boolean;
  isBookBusy?: boolean;
  isSaveBusy?: boolean;
  onBookNow?: () => void;
  onAddToWorkCart?: () => void;
  onContactProvider?: () => void;
  onSave?: () => void;
  onCompare?: () => void;
};

export function ServiceActions({
  isBookable,
  variant = "default",
  isCartBusy = false,
  isBookBusy = false,
  isSaveBusy = false,
  onBookNow,
  onAddToWorkCart,
  onContactProvider,
  onSave,
  onCompare,
}: ServiceActionsProps) {
  if (variant === "sticky") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAddToWorkCart}
          disabled={!isBookable || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-800" />
          ) : (
            <i className="fa-solid fa-briefcase text-xs" />
          )}
          <span>{isCartBusy ? "Adding..." : "Add to Work Cart"}</span>
        </button>
        <button
          type="button"
          onClick={onBookNow}
          disabled={!isBookable || isBookBusy}
          aria-busy={isBookBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBookBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <i className="fa-solid fa-calendar-check text-xs" />
          )}
          <span>{isBookBusy ? "Opening..." : "Book Now"}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onBookNow}
          disabled={!isBookable || isBookBusy}
          aria-busy={isBookBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isBookBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" />
          ) : (
            <i className="fa-solid fa-calendar-check text-xs" />
          )}
          <span>{isBookBusy ? "Opening Booking..." : "Book Now"}</span>
        </button>
        <button
          type="button"
          onClick={onAddToWorkCart}
          disabled={!isBookable || isCartBusy}
          aria-busy={isCartBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isCartBusy ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-800" />
          ) : (
            <i className="fa-solid fa-briefcase text-xs" />
          )}
          <span>{isCartBusy ? "Adding..." : "Add to Work Cart"}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactProvider}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950"
        >
          <i className="fa-solid fa-message text-xs" />
          Contact Provider
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSaveBusy}
          aria-busy={isSaveBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaveBusy ? (
            <CircularSpinner sizeClass="h-3.5 w-3.5" colorClass="border-slate-700" />
          ) : (
            <i className="fa-regular fa-heart text-xs" />
          )}
          <span>{isSaveBusy ? "Saving..." : "Save"}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onCompare}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-950"
      >
        <i className="fa-solid fa-scale-balanced text-xs" />
        Compare Service
      </button>
    </div>
  );
}
