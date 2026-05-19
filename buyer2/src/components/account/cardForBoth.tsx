"use client";

import { useRouter } from "next/navigation";

import { getProductDetailHref, getServiceDetailHref } from "@/utils/detailRoutes";

type CardForBothProps = {
  type: "product" | "service";
  id: string;
  title: string;
  image?: string | null;
  price?: number | null;
  currency?: string | null;
  description?: string;
  tag?: string;
  quantity?: number;
  isBusy?: boolean;
  onUpdateQuantity?: (quantity: number) => void;
  onRemove?: () => void;
};

export function CardForBoth({
  type,
  id,
  title,
  image,
  price,
  currency,
  description,
  tag,
  quantity = 1,
  isBusy = false,
  onUpdateQuantity,
  onRemove,
}: CardForBothProps) {
  const router = useRouter();

  const href = type === "product" ? getProductDetailHref(id) : getServiceDetailHref(id);

  const goToDetail = () => {
    router.push(href);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      goToDetail();
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={goToDetail}
      onKeyDown={handleKeyDown}
      className="group flex h-full cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
      aria-label={`View ${type}: ${title}`}
    >
      <div className="flex items-start gap-3">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          {image ? (
            // Dynamic cart thumbnails can originate from multiple hosts.
            // Using a plain img avoids strict next/image remote host requirements.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={title} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-semibold uppercase tracking-wide text-slate-500">
              {type}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">{title}</h3>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              {tag ?? type}
            </span>
          </div>

          <p className="mt-1 text-sm font-semibold text-slate-800">
            {currency ?? "USD"} {typeof price === "number" ? price.toFixed(2) : "0.00"}
          </p>
          <p className="mt-1 line-clamp-2 text-xs text-slate-600">{description ?? `Added ${type} item`}</p>

          <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
            <span>View details</span>
            <span aria-hidden="true">-&gt;</span>
          </div>
        </div>
      </div>

      {(onUpdateQuantity || onRemove) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {onUpdateQuantity ? (
            <div className="inline-flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                disabled={isBusy || quantity <= 1}
                onClick={() => onUpdateQuantity(Math.max(1, quantity - 1))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                -
              </button>
              <span className="min-w-6 text-center text-sm font-semibold text-slate-900">{quantity}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onUpdateQuantity(Math.min(99, quantity + 1))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                +
              </button>
            </div>
          ) : (
            <span />
          )}

          {onRemove ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
              }}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Remove
            </button>
          ) : null}
        </div>
      )}
    </article>
  );
}
