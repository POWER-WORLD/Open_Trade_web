import { memo, useMemo } from "react";

import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedServices } from "@/components/layout/featured/featuredSelection";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/types/service";
import { getServiceDetailHref } from "@/utils/detailRoutes";

export interface FeaturedServicesProps {
  servicesData: ServiceData[];
}

const categoryKey = (value?: string) =>
  (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export const FeaturedServices = memo(function FeaturedServices({ servicesData }: FeaturedServicesProps) {
  const featuredServices = useMemo(() => getFeaturedServices(servicesData), [servicesData]);

  return (
    <FeaturedSection
      title="Featured Services"
      subtitle="Trending service experiences selected from top booking completion and client satisfaction performance."
      badgeLabel="Top Services"
      wideCards
    >
      {featuredServices.map((service) => (
        <div
          key={`featured-srv-${service.service_id}`}
          className="h-full w-full transition-transform duration-200 hover:-translate-y-1"
        >
          <ServicesCard
            service_id={service.service_id}
            provider_id={service.provider_id}
            seller_id={service.seller_id}
            service_name={service.service_name}
            service_description={service.service_description}
            service_price={service.service_price || service.pricing?.basePrice}
            service_images={service.service_images}
            provider_name={`Provider ${service.provider_id.replace("provider_", "#")}`}
            href={getServiceDetailHref(service.service_id)}
            actionLabel="View Service"
            serviceTitle={service.service_name || service.name}
            serviceCategory={categoryKey(service.category)}
            description={service.service_description || service.description}
            price={service.service_price || service.pricing?.basePrice || 0}
            currency={service.pricing?.currency || "INR"}
            priceUnit={service.pricing?.type === "hourly" ? "/hr" : "start"}
            duration={`${Math.max(1, Math.round((service.duration?.estimatedMinutes ?? service.service_duration_minutes ?? 60) / 60))}h`}
            rating={service.rating ?? 0}
            reviewsCount={service.reviewsCount ?? 0}
            image={service.service_images?.[0] || service.media?.thumbnail}
            providerName={`Provider ${service.provider_id.replace("provider_", "#")}`}
            tags={(service.tags || []).slice(0, 3).map((tag) => ({ name: tag, color: "indigo" }))}
            isPopular={(service.bookingCount ?? 0) >= 2000}
            availableNow={service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0}
            fluidLayout
          />
        </div>
      ))}
    </FeaturedSection>
  );
});

export default FeaturedServices;
