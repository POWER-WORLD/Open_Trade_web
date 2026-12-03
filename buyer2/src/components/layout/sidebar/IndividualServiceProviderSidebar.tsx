"use client";

import { memo, useMemo } from "react";

import {
  DEFAULT_SIDEBAR_LOGO_FALLBACK,
  SidebarIdentityCard,
  SidebarInfoCard,
  SidebarPartnerExpertiseCard,
  SidebarPoliciesCard,
  SidebarSocialLinksCard,
} from "@/components/layout/sidebar/SidebarProfileCards";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldRenderInSidebar } from "@/features/home/constants/detailFieldMap";
import type { ServiceProviderData } from "@/types/provider";

type IndividualServiceProviderSidebarProps = {
  provider: ServiceProviderData;
};

const fallbackAvatar =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=240&q=80";

export const IndividualServiceProviderSidebar = memo(function IndividualServiceProviderSidebar({
  provider,
}: IndividualServiceProviderSidebarProps) {
  const logoImage = provider.provider_logo_url || DEFAULT_SIDEBAR_LOGO_FALLBACK;
  const personalPhoto =
    provider.provider?.profilePhotoUrl || provider.provider?.avatar || fallbackAvatar;

  const socialLinks = useMemo(
    () => [
      { key: "website", icon: "fa-brands fa-chrome", href: provider.social?.website, label: "Website" },
      { key: "instagram", icon: "fa-brands fa-instagram", href: provider.social?.instagram, label: "Instagram" },
      { key: "facebook", icon: "fa-brands fa-facebook", href: provider.social?.facebook, label: "Facebook" },
    ],
    [provider.social?.facebook, provider.social?.instagram, provider.social?.website],
  );

  const additionalServiceAreas = useMemo(
    () => (provider.serviceAreas ?? []).slice(2),
    [provider.serviceAreas],
  );

  const experienceYears = Number(
    provider.provider_experience || provider.provider?.experienceYears || 0,
  );

  return (
    <aside className="w-full min-w-0 space-y-3">
      {shouldRenderInSidebar("identity") ? (
        <SidebarIdentityCard
          name={provider.provider_name}
          subtitle={provider.tagline || provider.provider_description}
          logoSrc={logoImage}
        />
      ) : null}

      <SidebarInfoCard title="Contact">
        <ul className="space-y-1.5 text-xs text-slate-600">
          {provider.contact?.email ? (
            <li className="flex items-start gap-2">
              <AppIcon name="envelope" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span className="break-all">{provider.contact.email}</span>
            </li>
          ) : null}
          {provider.contact?.phone ? (
            <li className="flex items-start gap-2">
              <AppIcon name="phone" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{provider.contact.phone}</span>
            </li>
          ) : null}
          <li className="flex items-start gap-2">
            <AppIcon name="location-dot" className="mt-0.5 text-slate-400" aria-hidden="true" />
            <span>{provider.contact?.address || "Service based"}</span>
          </li>
          {provider.contact?.supportChannels?.length ? (
            <li className="flex items-start gap-2">
              <AppIcon name="headset" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{provider.contact.supportChannels.join(", ")}</span>
            </li>
          ) : null}
          {additionalServiceAreas.length > 0 ? (
            <li className="flex items-start gap-2">
              <AppIcon name="map" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{additionalServiceAreas.join(", ")}</span>
            </li>
          ) : null}
        </ul>
      </SidebarInfoCard>

      <SidebarInfoCard title="Business Details">
        <div className="space-y-1 text-xs text-slate-600">
          <p><span className="font-medium text-slate-800">Registration:</span> {provider.business?.registration || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Tax ID:</span> {provider.business?.taxId || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Type:</span> {provider.business?.type || "N/A"}</p>
          <p><span className="font-medium text-slate-800">Established:</span> {provider.business?.established || "N/A"}</p>
          {provider.business?.certifications?.length ? (
            <p><span className="font-medium text-slate-800">Certifications:</span> {provider.business.certifications.join(", ")}</p>
          ) : null}
        </div>
      </SidebarInfoCard>

      <SidebarInfoCard title="Availability">
        <div className="space-y-1 text-xs text-slate-600">
          <p><span className="font-medium text-slate-800">Days:</span> {(provider.availability?.workingDays ?? []).join(", ") || "By appointment"}</p>
          {shouldRenderInSidebar("availabilitySummary") ? (
            <p><span className="font-medium text-slate-800">Hours:</span> {provider.availability?.workingHours || "Flexible"}</p>
          ) : null}
          {shouldRenderInSidebar("responseSummary") ? (
            <p><span className="font-medium text-slate-800">Response:</span> {provider.stats?.avgResponseTimeHours ? `~${provider.stats.avgResponseTimeHours}h` : "N/A"}</p>
          ) : null}
          {provider.availability?.emergencyAvailable ? (
            <p><span className="font-medium text-slate-800">Emergency Support:</span> Available</p>
          ) : null}
        </div>
      </SidebarInfoCard>

      <SidebarPoliciesCard
        policies={[
          { label: "Cancellation", value: provider.policies?.cancellationPolicy },
          { label: "Reschedule", value: provider.policies?.reschedulePolicy },
          { label: "Guarantee", value: provider.policies?.serviceGuarantee },
        ]}
      />

      <SidebarSocialLinksCard links={socialLinks} />

      <SidebarPartnerExpertiseCard
        title="Team Expertise"
        name={provider.provider_name}
        avatarSrc={personalPhoto !== provider.media?.logoImage ? personalPhoto : ""}
        summary={
          experienceYears > 0
            ? `${experienceYears}+ years of service delivery experience`
            : "Verified professional service partner"
        }
      />
    </aside>
  );
});
