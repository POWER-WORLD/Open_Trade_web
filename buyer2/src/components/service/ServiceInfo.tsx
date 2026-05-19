"use client";

import type { ReactNode } from "react";

type ServiceInfoProps = {
  serviceName: string;
  shortDescription: string;
  rating: number;
  reviewsCount: number;
  priceLabel: string;
  priceRangeLabel: string;
  durationLabel: string;
  serviceTypeLabel: string;
  activePackageName?: string;
  statusLabel: string;
  nextAvailableSlot: string;
  availabilityStatus: string;
  cancellationSummary: string;
  realtimeAvailability: string;
  children?: ReactNode;
};

export function ServiceInfo({
  serviceName,
  shortDescription,
  rating,
  reviewsCount,
  priceLabel,
  priceRangeLabel,
  durationLabel,
  serviceTypeLabel,
  activePackageName,
  statusLabel,
  nextAvailableSlot,
  availabilityStatus,
  cancellationSummary,
  realtimeAvailability,
  children,
}: ServiceInfoProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{statusLabel}</span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">Live Availability</span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{serviceName}</h1>
        <p className="text-sm leading-6 text-slate-600">{shortDescription}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
          <i className="fa-solid fa-star text-xs" />
          {rating.toFixed(1)}
        </span>
        <span>{reviewsCount.toLocaleString()} reviews</span>
      </div>

      <div className="space-y-1">
        <div className="flex flex-wrap items-end gap-2">
          <p className="text-3xl font-bold text-slate-900">{priceLabel}</p>
          <p className="pb-1 text-sm text-slate-500">{activePackageName ? `${activePackageName} package` : "Base package"}</p>
        </div>
        <p className="text-xs text-slate-500">Pricing range: {priceRangeLabel}</p>
      </div>

      <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 sm:grid-cols-2">
        <p className="inline-flex items-center gap-2"><i className="fa-regular fa-clock text-slate-400" />{durationLabel}</p>
        <p className="inline-flex items-center gap-2"><i className="fa-solid fa-signal text-slate-400" />{serviceTypeLabel}</p>
        <p className="inline-flex items-center gap-2"><i className="fa-solid fa-calendar-day text-slate-400" />Next slot: {nextAvailableSlot}</p>
        <p className="inline-flex items-center gap-2"><i className="fa-solid fa-shield-heart text-slate-400" />{availabilityStatus}</p>
      </div>

      {children}

      <ul className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
        <li className="flex items-start gap-2"><i className="fa-solid fa-bolt mt-0.5 text-amber-500" />{realtimeAvailability}</li>
        <li className="flex items-start gap-2"><i className="fa-solid fa-ban mt-0.5 text-slate-400" />{cancellationSummary}</li>
      </ul>
    </section>
  );
}
