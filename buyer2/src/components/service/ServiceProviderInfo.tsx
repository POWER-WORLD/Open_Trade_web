"use client";

import Image from "next/image";

import type { ServiceProviderData } from "@/types/provider";

type ServiceProviderInfoProps = {
  provider: ServiceProviderData | null;
  fallback_provider_id: string;
  onViewProvider?: (provider: ServiceProviderData) => void;
};

export function ServiceProviderInfo({ provider, fallback_provider_id, onViewProvider }: ServiceProviderInfoProps) {
  const providerName = provider?.provider_name ?? provider?.name ?? `Provider ${fallback_provider_id.replace("provider_", "#")}`;
  const providerRating = Number(provider?.provider_rating ?? provider?.rating ?? 4.5);
  const experienceYears = provider?.provider_experience ?? provider?.stats?.yearsOfExperience ?? provider?.provider?.experienceYears ?? 0;
  const responseRate = provider?.stats?.responseRate ?? 85;
  const avatarUrl = provider?.provider_logo_url || provider?.provider?.avatar || provider?.media?.logoImage;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {avatarUrl ? (
            <div className="relative h-14 w-14 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
              <Image src={avatarUrl} alt={providerName} fill sizes="56px" className="object-cover" unoptimized loading="lazy" />
            </div>
          ) : (
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-base font-semibold text-white">
              {providerName.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-slate-900">{providerName}</h3>
            <p className="text-sm text-slate-600">{provider?.tagline ?? "Verified marketplace service partner"}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700"><i className="fa-solid fa-star text-[10px]" />{providerRating.toFixed(1)}</span>
              {Number(experienceYears) > 0 ? <span>{experienceYears} years experience</span> : <span>Verified partner</span>}
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{responseRate}% response rate</span>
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
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <i className="fa-solid fa-user text-xs" />
          View Provider
        </button>
      </div>
    </section>
  );
}
