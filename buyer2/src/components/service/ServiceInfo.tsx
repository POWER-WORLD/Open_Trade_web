"use client";

import { memo, type ReactNode } from "react";
import { AppIcon } from "@/components/ui/AppIcon";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";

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
  categories?: string[];
  children?: ReactNode;
};

export const ServiceInfo = memo(function ServiceInfo({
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
  categories,
  children,
}: ServiceInfoProps) {
  const isActive = statusLabel.toLowerCase() === "active";
  const categoriesLabel = normalizeTaxonomyValues(categories).join(", ");

  return (
    <section
      aria-label="Service details and booking"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* Categories / Status Eyebrow */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
            isActive
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
          {statusLabel}
        </span>
        {categoriesLabel && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            {categoriesLabel}
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 border border-blue-200/60">
          <AppIcon name="bolt" className="text-[10px]" />
          Instant Booking
        </span>
      </div>

      {/* Title & Short Description */}
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {serviceName}
        </h1>
        {shortDescription && (
          <p className="text-sm leading-relaxed text-slate-600 line-clamp-3">
            {shortDescription}
          </p>
        )}
      </div>

      {/* Ratings & Reviews Bar */}
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200/60">
          <AppIcon name="star" className="text-amber-500 text-[11px]" />
          <span>{Number(rating || 0) > 0 ? Number(rating).toFixed(1) : "0.0"}</span>
        </div>
        <a
          href="#service-reviews"
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900 hover:underline"
        >
          {Number(reviewsCount || 0) === 0 ? "0 reviews" : `${Number(reviewsCount).toLocaleString()} client reviews`}
        </a>
        <span className="text-slate-300">|</span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
          <AppIcon name="shield-check" className="text-emerald-600" />
          Verified Professional
        </span>
      </div>

      {/* Price & Package Range Banner */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 space-y-1">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-3xl font-extrabold text-slate-900">
            {priceLabel}
          </span>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            {activePackageName ? `${activePackageName} Package` : "Base Package"}
          </span>
        </div>
        {priceRangeLabel && (
          <p className="text-[11px] text-slate-500">
            Package range: {priceRangeLabel}
          </p>
        )}
      </div>

      {/* Service Schedule Highlights */}
      <div className="grid gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs text-slate-700 sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <AppIcon name="clock" className="text-slate-400 text-sm" />
          <span>Duration: <strong className="text-slate-900">{durationLabel}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <AppIcon name="location-dot" className="text-slate-400 text-sm" />
          <span>Mode: <strong className="text-slate-900">{serviceTypeLabel}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <AppIcon name="calendar-check" className="text-slate-400 text-sm" />
          <span>Next slot: <strong className="text-emerald-700">{nextAvailableSlot}</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <AppIcon name="shield-heart" className="text-slate-400 text-sm" />
          <span>{availabilityStatus}</span>
        </div>
      </div>

      {/* Interactive Actions (Book Now, Add to Work Cart, Save, Contact) */}
      {children}

      {/* Guarantees & Realtime Status */}
      <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <AppIcon name="bolt" className="text-[10px]" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Real-Time Dispatch</p>
            <p className="text-slate-500 leading-snug">{realtimeAvailability}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <AppIcon name="ban" className="text-[10px]" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Cancellation Policy</p>
            <p className="text-slate-500 leading-snug">{cancellationSummary}</p>
          </div>
        </div>
      </div>
    </section>
  );
});

ServiceInfo.displayName = "ServiceInfo";
