import { useMemo } from "react";

import type { NewFilterState } from "@/components/layout/new/newFilterTypes";
import { SERVICE_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/types/service";
import { getServiceDetailHref } from "@/utils/detailRoutes";

type NewServicesProps = {
  servicesData: ServiceData[];
  filters: NewFilterState;
};

const NEW_ITEMS_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const REFERENCE_NOW_MS = Date.now();

const categoryKey = (value?: string) => (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const isWithinLastWeek = (createdAt: string | undefined, nowMs: number) => {
  if (!createdAt) {
    return false;
  }

  const createdMs = new Date(createdAt).getTime();

  if (Number.isNaN(createdMs)) {
    return false;
  }

  const delta = nowMs - createdMs;
  return delta >= 0 && delta <= NEW_ITEMS_WINDOW_MS;
};

export function NewServices({ servicesData, filters }: NewServicesProps) {
  const newServices = useMemo(() => {
    const search_query = filters.searchQuery.trim().toLowerCase();

    const filtered = servicesData.filter((service) => {
      if (!isWithinLastWeek(service.createdAt, REFERENCE_NOW_MS)) {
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
      const priceA = a.service_price || a.pricing?.basePrice || 0;
      const priceB = b.service_price || b.pricing?.basePrice || 0;

      if (filters.sortBy === "rating_desc") {
        return (b.rating ?? 0) - (a.rating ?? 0);
      }

      if (filters.sortBy === "price_low_high") {
        return priceA - priceB;
      }

      if (filters.sortBy === "price_high_low") {
        return priceB - priceA;
      }

      return (new Date(b.createdAt || 0).getTime()) - (new Date(a.createdAt || 0).getTime());
    });
  }, [servicesData, filters]);

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Newly Added Services</h2>
        <p className="text-sm text-slate-600 sm:text-base">Fresh services added in the last 7 days.</p>
      </header>

      {newServices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">No new items available.</div>
      ) : (
        <div className={`grid ${SERVICE_CARD_GRID_CLASS}`}>
          {newServices.map((service) => {
            const price = service.service_price || service.pricing?.basePrice || 0;
            const durationMin = service.duration?.estimatedMinutes ?? service.service_duration_minutes ?? 60;

            return (
              <div key={service.service_id} className="transition-transform duration-200 hover:-translate-y-0.5">
                <ServicesCard
                  service_id={service.service_id}
                  provider_id={service.provider_id}
                  seller_id={service.seller_id}
                  service_name={service.service_name}
                  service_description={service.service_description}
                  service_price={price}
                  service_images={service.service_images}
                  provider_name={`Provider ${service.provider_id.replace("provider_", "#")}`}
                  href={getServiceDetailHref(service.service_id)}
                  actionLabel="View Service"
                  serviceTitle={service.service_name || service.name}
                  serviceCategory={categoryKey(service.category)}
                  description={service.service_description || service.description}
                  price={price}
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
                  discountBadge="NEW"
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
