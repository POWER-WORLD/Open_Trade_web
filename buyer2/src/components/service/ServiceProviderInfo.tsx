"use client";

import Image from "next/image";
import { memo } from "react";
import type { ServiceProviderData } from "@/types/provider";
import { shouldUnoptimizeImage } from "@/utils/imageSource";
import { AppIcon } from "@/components/ui/AppIcon";

type ServiceProviderInfoProps = {
  provider: ServiceProviderData | null;
  fallback_provider_id: string;
  onViewProvider?: (provider: ServiceProviderData) => void;
};

export const ServiceProviderInfo = memo(function ServiceProviderInfo({ provider, fallback_provider_id, onViewProvider }: ServiceProviderInfoProps) {
  const providerName = provider?.provider_name ?? provider?.name ?? `Provider ${fallback_provider_id.replace("provider_", "#")}`;
  const providerRating = Number(provider?.provider_rating ?? provider?.rating ?? 0);
  const experienceYears = Number(provider?.provider_experience ?? provider?.stats?.yearsOfExperience ?? provider?.provider?.experienceYears ?? 0);
  const responseRate = Number(provider?.stats?.responseRate ?? 0);
  const avatarUrl = provider?.provider_logo_url || provider?.provider?.avatar || provider?.media?.logoImage;

  return (
    <section
      aria-label="Verified Service Partner Profile"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          {avatarUrl ? (
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <Image
                src={avatarUrl}
                alt={providerName}
                fill
                sizes="56px"
                className="object-cover"
                unoptimized={shouldUnoptimizeImage(avatarUrl)}
                loading="lazy"
              />
            </div>
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-base font-bold text-white shadow-xs">
              {providerName.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-bold text-slate-900">{providerName}</h3>
              <span
                title="Verified Professional Partner"
                className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200"
              >
                <AppIcon name="certificate" className="text-[9px]" />
                Verified Pro
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {provider?.tagline ?? "Certified professional service partner"}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                <AppIcon name="star" className="text-[10px] text-amber-500" />
                {providerRating > 0 ? providerRating.toFixed(1) : "0.0"}
              </span>
              {experienceYears > 0 && (
                <span className="text-slate-500 font-medium">
                  • {experienceYears}+ yrs experience
                </span>
              )}
              {responseRate > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <AppIcon name="bolt" className="text-[9px]" />
                  {responseRate}% response rate
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (provider) {
              onViewProvider?.(provider);
            }
          }}
          disabled={!provider}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <AppIcon name="user-tie" className="text-xs" />
          <span>View Profile</span>
        </button>
      </div>
    </section>
  );
});

ServiceProviderInfo.displayName = "ServiceProviderInfo";
