"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useMemo, useState } from "react";

import { shouldRenderInSidebar } from "@/features/home/constants/detailFieldMap";
import type { ServiceProviderData } from "@/types/provider";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

type IndividualServiceProviderSidebarProps = {
  provider: ServiceProviderData;
};

const fallbackLogo = "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=240&q=80";
const fallbackAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&q=80";

export const IndividualServiceProviderSidebar = memo(function IndividualServiceProviderSidebar({ provider }: IndividualServiceProviderSidebarProps) {
  const [showPolicies, setShowPolicies] = useState(false);
  const logoImage = provider.provider_logo_url || fallbackLogo;
  const personalPhoto = provider.provider?.profilePhotoUrl || provider.provider?.avatar || fallbackAvatar;

  const socialLinks = useMemo(
    () =>
      [
        { key: "website", icon: "fa-chrome", href: provider.social?.website, label: "Website" },
        { key: "instagram", icon: "fa-instagram", href: provider.social?.instagram, label: "Instagram" },
        { key: "facebook", icon: "fa-facebook", href: provider.social?.facebook, label: "Facebook" },
      ].filter((item) => Boolean(item.href)),
    [provider.social?.facebook, provider.social?.instagram, provider.social?.website],
  );

  const additionalServiceAreas = useMemo(() => (provider.serviceAreas ?? []).slice(2), [provider.serviceAreas]);

  return (
    <aside className="w-full min-w-0 space-y-3">
      {shouldRenderInSidebar("identity") ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <Image src={logoImage} alt={provider.provider_name} fill className="object-cover" sizes="48px" unoptimized={shouldUnoptimizeImage(logoImage)} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-semibold text-slate-900">{provider.provider_name}</h3>
              <p className="line-clamp-1 text-xs text-slate-500">{provider.tagline || provider.provider_description}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Contact</h4>
        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          {provider.contact?.email ? <li className="flex items-start gap-2"><AppIcon name="envelope" className="mt-0.5 text-slate-400" /><span className="break-all">{provider.contact.email}</span></li> : null}
          {provider.contact?.phone ? <li className="flex items-start gap-2"><AppIcon name="phone" className="mt-0.5 text-slate-400" /><span>{provider.contact.phone}</span></li> : null}
          <li className="flex items-start gap-2"><AppIcon name="location-dot" className="mt-0.5 text-slate-400" /><span>{provider.contact?.address || "Service based"}</span></li>
          {provider.contact?.supportChannels?.length ? <li className="flex items-start gap-2"><AppIcon name="headset" className="mt-0.5 text-slate-400" /><span>{provider.contact.supportChannels.join(", ")}</span></li> : null}
          {additionalServiceAreas.length > 0 ? <li className="flex items-start gap-2"><AppIcon name="map" className="mt-0.5 text-slate-400" /><span>{additionalServiceAreas.join(", ")}</span></li> : null}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Business Details</h4>
        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
          <p><span className="font-medium text-slate-800">Registration:</span> {provider.business?.registration || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Tax ID:</span> {provider.business?.taxId || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Type:</span> {provider.business?.type || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Established:</span> {provider.business?.established || "N/A"}</p>
          {provider.business?.certifications?.length ? (
            <p><span className="font-medium text-slate-800">Certifications:</span> {provider.business.certifications.join(", ")}</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Availability</h4>
        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
          <p><span className="font-medium text-slate-800">Days:</span> {(provider.availability?.workingDays ?? []).join(", ") || "By appointment"}</p>
          {shouldRenderInSidebar("availabilitySummary") ? <p><span className="font-medium text-slate-800">Hours:</span> {provider.availability?.workingHours || "Flexible"}</p> : null}
          {shouldRenderInSidebar("responseSummary") ? <p><span className="font-medium text-slate-800">Response:</span> {provider.stats?.avgResponseTimeHours ? `~${provider.stats.avgResponseTimeHours}h` : "N/A"}</p> : null}
          {provider.availability?.emergencyAvailable ? <p><span className="font-medium text-slate-800">Emergency Support:</span> Available</p> : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <button type="button" onClick={() => setShowPolicies((prev) => !prev)} className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500">
          Policies
          <AppIcon name={`fa-solid fa-chevron-${showPolicies ? "up" : "down"} text-slate-400`} />
        </button>
        {showPolicies ? (
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
            {provider.policies?.cancellationPolicy ? <li><span className="font-medium text-slate-800">Cancellation:</span> {provider.policies.cancellationPolicy}</li> : null}
            {provider.policies?.reschedulePolicy ? <li><span className="font-medium text-slate-800">Reschedule:</span> {provider.policies.reschedulePolicy}</li> : null}
            {provider.policies?.serviceGuarantee ? <li><span className="font-medium text-slate-800">Guarantee:</span> {provider.policies.serviceGuarantee}</li> : null}
          </ul>
        ) : null}
      </section>

      {socialLinks.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Social Links</h4>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {socialLinks.map((item) => (
              <Link key={item.key} href={item.href as string} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                <AppIcon name={`fa-brands ${item.icon}`} />
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Team Expertise</h4>
        <div className="mt-2.5 flex items-start gap-2.5">
          <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
            {personalPhoto && personalPhoto !== provider.media?.logoImage ? (
              <Image src={personalPhoto} alt={provider.provider_name} fill className="object-cover" sizes="40px" unoptimized={shouldUnoptimizeImage(personalPhoto)} />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-800 text-[11px] font-bold text-white">
                {provider.provider_name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="text-xs text-slate-600">
            <p className="font-medium text-slate-800 text-[11px]">{provider.provider_name}</p>
            <p>
              {Number(provider.provider_experience || provider.provider?.experienceYears || 0) > 0
                ? `${provider.provider_experience || provider.provider?.experienceYears}+ years of service delivery experience`
                : "Verified professional service partner"}
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
});
