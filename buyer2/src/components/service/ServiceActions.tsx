"use client";

type ServiceActionsProps = {
  isBookable: boolean;
  variant?: "default" | "sticky";
  onBookNow?: () => void;
  onAddToWorkCart?: () => void;
  onContactProvider?: () => void;
  onSave?: () => void;
  onCompare?: () => void;
};

export function ServiceActions({
  isBookable,
  variant = "default",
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
          disabled={!isBookable}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-briefcase text-xs" />
          Add to Work Cart
        </button>
        <button
          type="button"
          onClick={onBookNow}
          disabled={!isBookable}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-calendar-check text-xs" />
          Book Now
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
          disabled={!isBookable}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-calendar-check text-xs" />
          Book Now
        </button>
        <button
          type="button"
          onClick={onAddToWorkCart}
          disabled={!isBookable}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-briefcase text-xs" />
          Add to Work Cart
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onContactProvider}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
        >
          <i className="fa-solid fa-message text-xs" />
          Contact Provider
        </button>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
        >
          <i className="fa-regular fa-heart text-xs" />
          Save
        </button>
      </div>

      <button
        type="button"
        onClick={onCompare}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400"
      >
        <i className="fa-solid fa-scale-balanced text-xs" />
        Compare Service
      </button>
    </div>
  );
}
