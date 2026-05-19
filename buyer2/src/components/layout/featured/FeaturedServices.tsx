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
        <div key={service.id} className="transition-transform duration-200 hover:-translate-y-1">
          <ServicesCard
            href={getServiceDetailHref(service.id)}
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
            providerName={`Provider ${service.providerId.replace("provider_", "#")}`}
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
