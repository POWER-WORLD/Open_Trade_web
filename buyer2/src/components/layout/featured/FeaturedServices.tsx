import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedServices } from "@/components/layout/featured/featuredSelection";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/types/service";
import { getServiceDetailHref } from "@/utils/detailRoutes";

type FeaturedServicesProps = {
  servicesData: ServiceData[];
};

const categoryKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function FeaturedServices({ servicesData }: FeaturedServicesProps) {
  const featuredServices = getFeaturedServices(servicesData);

  return (
    <FeaturedSection
      title="Featured Services"
      subtitle="Trending service experiences selected from top booking and satisfaction performance."
    >
      {featuredServices.map((service) => (
        <div key={service.service_id} className="transition-transform duration-200 hover:-translate-y-1">
          <ServicesCard
            service_id={service.service_id}
            provider_id={service.provider_id}
            seller_id={service.seller_id}
            service_name={service.service_name}
            service_description={service.service_description}
            service_price={service.service_price || service.pricing.basePrice}
            service_images={service.service_images}
            provider_name={`Provider ${service.provider_id.replace("provider_", "#")}`}
            href={getServiceDetailHref(service.service_id)}
            actionLabel="View Service"
            serviceTitle={service.service_name}
            serviceCategory={categoryKey(service.category)}
            description={service.service_description}
            price={service.service_price || service.pricing.basePrice}
            currency={service.pricing.currency}
            priceUnit={service.pricing.type === "hourly" ? "/hr" : "start"}
            duration={`${Math.max(1, Math.round(service.duration.estimatedMinutes / 60))}h`}
            rating={service.rating}
            reviewsCount={service.reviewsCount}
            image={service.service_images?.[0] || service.media.thumbnail}
            providerName={`Provider ${service.provider_id.replace("provider_", "#")}`}
            tags={service.tags.slice(0, 3).map((tag) => ({ name: tag, color: "indigo" }))}
            isPopular={service.bookingCount >= 2000}
            availableNow={service.status === "active" && service.availability.timeSlots.length > 0}
            fluidLayout
          />
        </div>
      ))}
    </FeaturedSection>
  );
}
