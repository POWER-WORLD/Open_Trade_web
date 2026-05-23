"use client";

import { useMemo, useState } from "react";
import Image from "next/image";

import { HeroBannerShell } from "@/components/layout/hero/HeroBannerShell";
import { MainAreaShell } from "@/components/layout/main/MainAreaShell";
import { MainSectionShell } from "@/components/layout/main/MainSectionShell";
import { IndividualServiceProviderSidebar } from "@/components/layout/sidebar/IndividualServiceProviderSidebar";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { IndividualShopProviderBanner } from "@/features/home/components/IndividualShopProviderBanner";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/lib/serviceData";
import type { ServiceProviderData } from "@/types/provider";
import { getServiceDetailHref } from "@/utils/detailRoutes";

type IndividualProviderShellProps = {
  provider: ServiceProviderData;
  servicesData?: ServiceData[];
  onBackToBrowse: () => void;
  onSelectService: (service: ServiceData) => void;
};

const categoryKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function IndividualProviderShell({ provider, servicesData, onBackToBrowse, onSelectService }: IndividualProviderShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const providerScopedServices = useMemo(() => {
    if (!servicesData?.length) {
      return [];
    }

    return servicesData.filter((service) => service.providerId === provider.id);
  }, [provider.id, servicesData]);

  const providerServiceCategories = useMemo(
    () => Array.from(new Set(providerScopedServices.map((service) => categoryKey(service.category))))
      .filter(Boolean)
      .map((value) => ({ value, label: value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) })),
    [providerScopedServices],
  );

  return (
    <>
      <HeroBannerShell>
        <IndividualShopProviderBanner viewMode="providerDetail" entity={provider} backHref="/providers" onBackToBrowse={onBackToBrowse} />
      </HeroBannerShell>

      <MainAreaShell>
        <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Provider Overview" icon="fa-solid fa-user-tie">
          <IndividualServiceProviderSidebar provider={provider} />
        </SidebarShell>

        <MainSectionShell
          enableUniversal
          activeType="services"
          dataList={providerScopedServices}
          cardsClassName="gap-3"
          supportsCategoryFilter
          categoryOptions={providerServiceCategories}
          supportsPriceFilter
          supportsAvailabilityFilter
          showCategoryFilter
          showRatingFilter
          showAvailabilityFilter
          titleOverride={`Services by ${provider.name}`}
          breadcrumbsOverride={["Home", "Service Providers", provider.name]}
          nounLabelOverride="services"
          defaultItemsPerPage={20}
          sidebarToggleLabel="Provider Overview"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          getSearchText={(service) => `${service.name} ${service.description} ${service.tags.join(" ")} ${service.category} ${service.subCategory}`}
          getCategory={(service) => categoryKey(service.category)}
          getRating={(service) => service.rating}
          getPrice={(service) => service.pricing.basePrice}
          getAvailability={(service) => service.status === "active" && service.availability.timeSlots.length > 0}
          emptyState={<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 lg:p-7">No services available for this provider.</div>}
          headerContext={
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              {provider.provider?.avatar ? (
                <div className="relative h-7 w-7 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                  <Image src={provider.provider.avatar} alt={provider.name} fill sizes="28px" className="object-cover" unoptimized />
                </div>
              ) : (
                <div className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-indigo-600 text-[10px] font-semibold text-white">
                  {provider.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{(provider.rating ?? 0).toFixed(1)}</span> rating · {provider.stats?.servicesCount ?? providerScopedServices.length} services · {provider.stats?.yearsOfExperience ?? "N/A"} yrs experience
              </p>
            </div>
          }
          renderCard={(service) => (
            <ServicesCard
              key={service.id}
              href={getServiceDetailHref(service.id)}
              onBook={() => onSelectService(service)}
              actionLabel="View Service"
              serviceTitle={service.name}
              serviceCategory={categoryKey(service.category)}
              description={service.description}
              price={service.pricing.basePrice}
              currency={service.pricing.currency}
              priceUnit={service.pricing.type === "hourly" ? "/hr" : "start"}
              duration={`${Math.max(1, Math.round(service.duration.estimatedMinutes / 60))}h`}
              rating={service.rating}
              reviewsCount={service.reviewsCount}
              image={service.media.thumbnail}
              providerName={provider.name}
              providerAvatarImage={provider.media.logoImage || provider.provider?.avatar}
              tags={service.tags.slice(0, 3).map((tag) => ({ name: tag, color: "indigo" }))}
              isPopular={service.bookingCount >= 2000}
              availableNow={service.status === "active" && service.availability.timeSlots.length > 0}
            />
          )}
        />
      </MainAreaShell>
       {/* service provider review */}
      <div className="mx-auto w-full max-w-[1920px] px-4 pb-6 sm:px-5 lg:px-6 xl:px-7">
        <EntityReviewsSection
          entityType="provider"
          entityId={provider.id}
          shopId={provider.id}
          sellerId={provider.sellerId ?? provider.sellerUserId ?? ""}
        />
      </div>
    </>
  );
}
