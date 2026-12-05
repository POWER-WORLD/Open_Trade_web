"use client";

import { memo, useCallback, useMemo, useState } from "react";

import { HeroBannerShell } from "@/components/layout/hero/HeroBannerShell";
import { MainAreaShell } from "@/components/layout/main/MainAreaShell";
import { MainSectionShell } from "@/components/layout/main/MainSectionShell";
import { IndividualServiceProviderSidebar } from "@/components/layout/sidebar/IndividualServiceProviderSidebar";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { IndividualShopProviderBanner } from "@/features/home/components/IndividualShopProviderBanner";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import { SERVICE_CARD_GRID_CLASS } from "@/constants/cardLayout";
import type { ServiceData } from "@/lib/serviceData";
import type { ServiceProviderData } from "@/types/provider";
import { getServiceDetailHref } from "@/utils/detailRoutes";
import { formatTaxonomyLabel, normalizeTaxonomyValues, toTaxonomyKey } from "@/utils/taxonomy";

type IndividualProviderShellProps = {
  provider: ServiceProviderData;
  servicesData?: ServiceData[];
  onBackToBrowse: () => void;
  onSelectService: (service: ServiceData) => void;
};

const getSearchText = (service: ServiceData) =>
  `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${(service.tags || []).join(" ")} ${normalizeTaxonomyValues(service.categories).join(" ")} ${normalizeTaxonomyValues(service.subcategories).join(" ")}`;

const getCategories = (service: ServiceData) => normalizeTaxonomyValues(service.categories);

const getRating = (service: ServiceData) => service.rating ?? 0;

const getPrice = (service: ServiceData) => service.service_price || service.pricing?.basePrice || 0;

const getAvailability = (service: ServiceData) =>
  service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0;

export const IndividualProviderShell = memo(function IndividualProviderShell({
  provider,
  servicesData,
  onBackToBrowse,
  onSelectService,
}: IndividualProviderShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleOpenMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(true);
  }, []);

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false);
  }, []);

  const providerScopedServices = useMemo(() => {
    if (!servicesData?.length) {
      return [];
    }

    const targetProviderId = String(provider.provider_id || provider.id || "").toLowerCase();
    const targetSellerId = String(provider.seller_id || "").toLowerCase();

    return servicesData.filter((service) => {
      const sProviderId = String(service.provider_id || "").toLowerCase();
      const sSellerId = String(service.seller_id || "").toLowerCase();
      const matchesProvider = Boolean(targetProviderId && sProviderId && sProviderId === targetProviderId);
      const matchesSeller = Boolean(targetSellerId && sSellerId && sSellerId === targetSellerId);
      return matchesProvider || matchesSeller;
    });
  }, [provider.provider_id, provider.id, provider.seller_id, servicesData]);

  const providerServiceCategories = useMemo(
    () =>
      Array.from(
        new Set(
          providerScopedServices
            .flatMap((service) => normalizeTaxonomyValues(service.categories))
            .map(toTaxonomyKey),
        ),
      )
        .filter(Boolean)
        .map((value) => ({ value, label: formatTaxonomyLabel(value) })),
    [providerScopedServices],
  );

  const renderCard = useCallback(
    (service: ServiceData) => (
      <ServicesCard
        key={service.service_id}
        service_id={service.service_id}
        provider_id={provider.provider_id}
        seller_id={provider.seller_id}
        service_name={service.service_name}
        service_description={service.service_description}
        service_price={service.service_price}
        service_images={service.service_images}
        provider_name={provider.provider_name}
        provider_logo_url={provider.provider_logo_url}
        href={getServiceDetailHref(service.service_id)}
        onBook={() => onSelectService(service)}
        actionLabel="View Service"
        serviceTitle={service.service_name || service.name}
        categories={service.categories}
        subcategories={service.subcategories}
        description={service.service_description || service.description}
        price={service.service_price || service.pricing?.basePrice || 0}
        currency={service.pricing?.currency || "INR"}
        priceUnit={service.pricing?.type === "hourly" ? "/hr" : "start"}
        duration={`${Math.max(1, Math.round((service.duration?.estimatedMinutes ?? service.service_duration_minutes ?? 60) / 60))}h`}
        rating={service.rating ?? 0}
        reviewsCount={service.reviewsCount ?? 0}
        image={service.service_images?.[0] || service.media?.thumbnail}
        providerName={provider.provider_name}
        providerAvatarImage={provider.provider_logo_url || provider.media?.logoImage || provider.provider?.avatar}
        tags={(service.tags || []).slice(0, 3).map((tag) => ({ name: tag, color: "amber" }))}
        isPopular={(service.bookingCount ?? 0) >= 2000}
        availableNow={service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0}
      />
    ),
    [provider, onSelectService],
  );

  return (
    <>
      <HeroBannerShell>
        <IndividualShopProviderBanner viewMode="providerDetail" entity={provider} backHref="/providers" onBackToBrowse={onBackToBrowse} />
      </HeroBannerShell>

      <MainAreaShell>
        <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={handleCloseMobileSidebar} title="Provider Overview" icon="fa-solid fa-user-tie">
          <IndividualServiceProviderSidebar provider={provider} />
        </SidebarShell>

        <MainSectionShell
          enableUniversal
          showFilterBar
          activeType="services"
          dataList={providerScopedServices}
          cardsClassName={SERVICE_CARD_GRID_CLASS}
          supportsCategoriesFilter
          categoriesOptions={providerServiceCategories}
          supportsPriceFilter
          supportsAvailabilityFilter
          showCategoriesFilter={providerServiceCategories.length > 0}
          showRatingFilter
          showAvailabilityFilter
          titleOverride={`Services by ${provider.provider_name}`}
          breadcrumbsOverride={["Home", "Service Providers", provider.provider_name]}
          nounLabelOverride="services"
          defaultItemsPerPage={20}
          sidebarToggleLabel="Provider Overview"
          onToggleSidebar={handleOpenMobileSidebar}
          getSearchText={getSearchText}
          getCategories={getCategories}
          getRating={getRating}
          getPrice={getPrice}
          getAvailability={getAvailability}
          emptyState={<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 lg:p-7">No services available for this provider.</div>}
          renderCard={renderCard}
        />
      </MainAreaShell>
       {/* service provider review */}
      <div className="mx-auto w-full max-w-[1920px] px-4 pb-6 sm:px-5 lg:px-6 xl:px-7">
        <EntityReviewsSection
          entityType="provider"
          entityId={provider.provider_id}
          shop_id={provider.provider_id}
          seller_id={provider.seller_id}
        />
      </div>
    </>
  );
});
