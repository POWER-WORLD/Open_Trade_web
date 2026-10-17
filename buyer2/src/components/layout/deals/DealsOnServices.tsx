import { useMemo } from "react";

import type { DealsFilterState } from "@/components/layout/deals/dealsFilterTypes";
import { SERVICE_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/types/service";
import { getServiceDetailHref } from "@/utils/detailRoutes";

type DealsOnServicesProps = {
  servicesData: ServiceData[];
  filters: DealsFilterState;
};

const DEAL_DISCOUNT_THRESHOLD = 40;

const categoryKey = (value?: string) => (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const getServiceDiscountPercent = (service: ServiceData) => {
  const rootDiscount = (service as ServiceData & { discountPercent?: number }).discountPercent;
  const pricingDiscount = service.pricing?.discountPercent;

  if (typeof rootDiscount === "number") {
    return rootDiscount;
  }

  if (typeof pricingDiscount === "number") {
    return pricingDiscount;
  }

  return 0;
};

export function DealsOnServices({ servicesData, filters }: DealsOnServicesProps) {
  const dealServices = useMemo(() => {
    const minDiscount = Math.max(DEAL_DISCOUNT_THRESHOLD, filters.minDiscount);
    const search_query = filters.searchQuery.trim().toLowerCase();

    const filtered = servicesData.filter((service) => {
      const discountPercent = getServiceDiscountPercent(service);

      if (discountPercent < minDiscount) {
        return false;
      }

      if (filters.minRating > 0 && (service.rating ?? 0) < filters.minRating) {
        return false;
      }

      if (filters.showAvailableOnly && !(service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0)) {
        return false;
      }

      if (search_query) {
        const haystack = `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${service.category || ""} ${service.subCategory || ""} ${(service.tags || []).join(" ")} ${(service.serviceAreas || []).join(" ")}`.toLowerCase();

        if (!haystack.includes(search_query)) {
          return false;
        }
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const discountA = getServiceDiscountPercent(a);
      const discountB = getServiceDiscountPercent(b);
      const baseA = a.service_price || a.pricing?.basePrice || 0;
      const baseB = b.service_price || b.pricing?.basePrice || 0;
      const priceA = baseA * (1 - discountA / 100);
      const priceB = baseB * (1 - discountB / 100);

      if (filters.sortBy === "rating_desc") {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }

      if (filters.sortBy === "price_low_high") {
        return priceA - priceB;
      }

      if (filters.sortBy === "price_high_low") {
        return priceB - priceA;
      }

      return discountB - discountA;
    });
  }, [servicesData, filters]);

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Best Deals on Services</h2>
        <p className="text-sm text-slate-600 sm:text-base">Top discounted services at 40% off or higher.</p>
      </header>

      {dealServices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">No deals available right now.</div>
      ) : (
        <div className={`grid ${SERVICE_CARD_GRID_CLASS}`}>
          {dealServices.map((service) => {
            const discountPercent = getServiceDiscountPercent(service);
            const basePrice = service.service_price || service.pricing?.basePrice || 0;
            const discountedPrice = Number((basePrice * (1 - discountPercent / 100)).toFixed(2));
            const durationMin = service.duration?.estimatedMinutes ?? service.service_duration_minutes ?? 60;

            return (
              <div key={service.service_id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <ServicesCard
                  service_id={service.service_id}
                  provider_id={service.provider_id}
                  seller_id={service.seller_id}
                  service_name={service.service_name}
                  service_description={service.service_description}
                  service_price={discountedPrice}
                  service_images={service.service_images}
                  provider_name={`Provider ${service.provider_id.replace("provider_", "#")}`}
                  href={getServiceDetailHref(service.service_id)}
                  actionLabel="View Service"
                  serviceTitle={service.service_name || service.name}
                  serviceCategory={categoryKey(service.category)}
                  description={service.service_description || service.description}
                  price={discountedPrice}
                  currency={service.pricing?.currency || "INR"}
                  priceUnit={service.pricing?.type === "hourly" ? "/hr" : "start"}
                  duration={`${Math.max(1, Math.round(durationMin / 60))}h`}
                  rating={service.rating ?? 4.5}
                  reviewsCount={service.reviewsCount ?? 0}
                  image={service.service_images?.[0] || service.media?.thumbnail}
                  providerName={`Provider ${service.provider_id.replace("provider_", "#")}`}
                  tags={(service.tags || []).slice(0, 3).map((tag) => ({ name: tag, color: "indigo" }))}
                  isPopular={(service.bookingCount ?? 0) >= 2000}
                  availableNow={service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0}
                  discountBadge={`${discountPercent}% OFF`}
                  fluidLayout
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
