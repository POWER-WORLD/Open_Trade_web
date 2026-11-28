"use client";

import { memo, useMemo, useState } from "react";

import type { NewFilterState } from "@/components/layout/new/newFilterTypes";
import { Pagination } from "@/components/shared/Pagination";
import { SERVICE_CARD_GRID_CLASS } from "@/constants/cardLayout";
import { ServicesCard } from "@/features/services/components/ServicesCard";
import type { ServiceData } from "@/types/service";
import { getServiceDetailHref } from "@/utils/detailRoutes";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NewServicesProps {
  servicesData: ServiceData[];
  filters: NewFilterState;
  onResetFilters?: () => void;
}

const NEW_ITEMS_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const NEW_PAGE_SIZE = 20;

const categoryKey = (value?: string) =>
  (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const isRecentlyAdded = (createdAt: string | undefined, isNew?: boolean) => {
  if (isNew) {
    return true;
  }
  if (!createdAt) {
    return false;
  }
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) {
    return false;
  }
  const delta = Math.abs(Date.now() - createdMs);
  return delta <= NEW_ITEMS_WINDOW_MS;
};

export const NewServices = memo(function NewServices({ servicesData, filters, onResetFilters }: NewServicesProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const newServices = useMemo(() => {
    const searchQuery = filters.searchQuery.trim().toLowerCase();

    // First filter by recent window
    let candidateList = servicesData.filter((service) =>
      isRecentlyAdded(service.createdAt, (service as ServiceData & { isNew?: boolean }).isNew),
    );

    // Graceful fallback to all services if mock dates are older
    if (candidateList.length === 0) {
      candidateList = [...servicesData];
    }

    const filtered = candidateList.filter((service) => {
      if (filters.minRating > 0 && (service.rating ?? 0) < filters.minRating) {
        return false;
      }

      if (
        filters.showAvailableOnly &&
        !(service.status === "active" && (service.availability?.timeSlots?.length ?? 0) > 0)
      ) {
        return false;
      }

      if (searchQuery) {
        const haystack = `${service.service_name || service.name || ""} ${service.service_description || service.description || ""} ${service.category || ""} ${service.subCategory || ""} ${(service.tags || []).join(" ")} ${(service.serviceAreas || []).join(" ")}`.toLowerCase();

        if (!haystack.includes(searchQuery)) {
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

      // Default: newest first
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  }, [servicesData, filters]);

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <h2 className="text-lg sm:text-xl font-black text-slate-900">Newly Added Services</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Freshly onboarded freelance services and specialized agency packages.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {newServices.length} {newServices.length === 1 ? "service" : "services"}
        </span>
      </header>

      {newServices.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
            <AppIcon name="sparkles" className="text-lg" aria-hidden="true" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">No New Services Found</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm text-slate-500">
            We couldn&apos;t find any new services matching your active filters.
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <AppIcon name="rotate-left" className="text-[11px]" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className={`grid ${SERVICE_CARD_GRID_CLASS} items-stretch [&>*]:min-w-0 [&>*]:w-full [&>*]:h-full [&>*]:flex [&>*]:flex-col`}>
            {newServices
              .slice((Math.min(currentPage, Math.max(1, Math.ceil(newServices.length / NEW_PAGE_SIZE))) - 1) * NEW_PAGE_SIZE, Math.min(currentPage, Math.max(1, Math.ceil(newServices.length / NEW_PAGE_SIZE))) * NEW_PAGE_SIZE)
              .map((service, index) => {
            const price = service.service_price || service.pricing?.basePrice || 0;
            const durationMin = service.duration?.estimatedMinutes ?? service.service_duration_minutes ?? 60;

            return (
              <div
                key={`new-service-${service.service_id}`}
                className="h-full w-full animate-fadeInUp transition-transform duration-200 hover:-translate-y-1"
                style={{
                  animationDelay: `${Math.min(index * 30, 300)}ms`,
                  animationFillMode: "both",
                }}
              >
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
                  rating={service.rating ?? 0}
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
          <Pagination
            currentPage={Math.min(currentPage, Math.max(1, Math.ceil(newServices.length / NEW_PAGE_SIZE)))}
            totalPages={Math.max(1, Math.ceil(newServices.length / NEW_PAGE_SIZE))}
            onPageChange={setCurrentPage}
            className="mt-4"
          />
        </>
      )}
    </section>
  );
});

export default NewServices;
