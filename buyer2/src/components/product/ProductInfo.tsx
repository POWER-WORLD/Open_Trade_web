"use client";

import type { ReactNode } from "react";

type ProductInfoProps = {
  productName: string;
  shortDescription: string;
  rating: number;
  reviewsCount: number;
  currentPriceLabel: string;
  originalPriceLabel: string | null;
  discountPercent: number;
  inStock: boolean;
  stockQuantity: number;
  shippingSummary: string;
  deliveryEstimate: string;
  returnPolicySummary: string;
  children?: ReactNode;
};

export function ProductInfo({
  productName,
  shortDescription,
  rating,
  reviewsCount,
  currentPriceLabel,
  originalPriceLabel,
  discountPercent,
  inStock,
  stockQuantity,
  shippingSummary,
  deliveryEstimate,
  returnPolicySummary,
  children,
}: ProductInfoProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{productName}</h1>
        <p className="text-sm leading-6 text-slate-600">{shortDescription}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
          <i className="fa-solid fa-star text-xs" />
          {(rating || 0).toFixed(1)}
        </span>
        <span>{(reviewsCount || 0).toLocaleString()} reviews</span>
      </div>

      <div className="space-y-1">
        <div className="flex items-end gap-2">
          <p className="text-3xl font-bold text-slate-900">{currentPriceLabel}</p>
          {originalPriceLabel ? <p className="pb-1 text-sm text-slate-500 line-through">{originalPriceLabel}</p> : null}
          {discountPercent > 0 ? <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">-{discountPercent}%</span> : null}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
        <p className="font-medium text-slate-800">{inStock ? "In stock" : "Out of stock"}</p>
        <p>{inStock ? `${stockQuantity} units available` : "Currently unavailable"}</p>
      </div>

      {children}

      <ul className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
        <li className="flex items-start gap-2"><i className="fa-solid fa-truck-fast mt-0.5 text-slate-400" />{shippingSummary}</li>
        <li className="flex items-start gap-2"><i className="fa-regular fa-clock mt-0.5 text-slate-400" />{deliveryEstimate}</li>
        <li className="flex items-start gap-2"><i className="fa-solid fa-rotate-left mt-0.5 text-slate-400" />{returnPolicySummary}</li>
      </ul>
    </section>
  );
}
