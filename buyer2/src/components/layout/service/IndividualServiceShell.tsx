"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { ServiceActions } from "@/components/service/ServiceActions";
import { ServiceAvailability } from "@/components/service/ServiceAvailability";
import { ServiceBookingModal } from "@/components/service/ServiceBookingModal";
import type { BookingFormData } from "@/components/service/ServiceBookingModal";
import { ServiceDetailsTabs } from "@/components/service/ServiceDetailsTabs";
import { ServiceInfo } from "@/components/service/ServiceInfo";
import { ServiceMedia } from "@/components/service/ServiceMedia";
import { ServicePackages } from "@/components/service/ServicePackages";
import { ServiceProviderInfo } from "@/components/service/ServiceProviderInfo";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { useServiceDetail } from "@/hooks/useServiceDetail";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";

type IndividualServiceShellProps = {
  selectedServiceId: string | null;
  servicesData?: ServiceData[];
  providersData?: ServiceProviderData[];
  onBackToListing: () => void;
  onSelectService?: (service: ServiceData) => void;
  onViewProvider?: (provider: ServiceProviderData) => void;
};

type ServiceDetailContentProps = {
  service: ServiceData;
  servicesData?: ServiceData[];
  providersData?: ServiceProviderData[];
  onBackToListing: () => void;
  onSelectService?: (service: ServiceData) => void;
  onViewProvider?: (provider: ServiceProviderData) => void;
};

function ServiceDetailContent({ service, servicesData, providersData, onBackToListing, onSelectService, onViewProvider }: ServiceDetailContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const detail = useServiceDetail(service, servicesData, providersData);
  const [selectedPlanId, setSelectedPlanId] = useState(detail.plans[0]?.id ?? "");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [isSaveBusy, setIsSaveBusy] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);

  const selectedPlan = useMemo(() => {
    return detail.plans.find((plan) => plan.id === selectedPlanId) ?? detail.plans[0] ?? null;
  }, [detail.plans, selectedPlanId]);

  const categoryLabel = (service.category || service.service_category_id || "Service").replace(/[_-]+/g, " ");
  const isBookable = service.status === "active";
  const selectedPlanPrice = selectedPlan?.price ?? service.service_price ?? service.pricing?.basePrice ?? 0;

  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || `/service/${service.service_id}`;
    setActionError("Please login to continue");
    setAuthNotice("Please login to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  };

  const addServiceToCart = async () => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return false;
    }

    setIsCartBusy(true);
    try {
      await buyerApi.addCartItem({
        item_type: "service",
        item_id: service.service_id,
        title: service.service_name,
        quantity: 1,
        unit_price: selectedPlanPrice,
        currency: service.pricing?.currency || "INR",
        thumbnail: service.service_images?.[0] || service.media?.thumbnail,
      });

      setActionSuccess("Service added to work cart.");
      return true;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add service to cart.";
      setActionError(message);
      return false;
    } finally {
      setIsCartBusy(false);
    }
  };

  const handleAddToWorkCart = () => {
    void addServiceToCart();
  };

  // Opens modal — no cart add, no navigation
  const handleBookNow = () => {
    if (!ensureAuthenticated()) return;
    setShowBookingModal(true);
  };

  // Called when user confirms booking details in modal
  const handleBookingConfirm = (data: BookingFormData) => {
    setShowBookingModal(false);
    const sellerId = service.seller_id || detail.provider?.seller_id || "";

    const params = new URLSearchParams({
      bookingMode: "true",
      serviceId: service.service_id,
      service_id: service.service_id,
      providerId: service.provider_id,
      provider_id: service.provider_id,
      sellerId,
      seller_id: sellerId,
      title: service.service_name,
      service_name: service.service_name,
      thumbnail: service.service_images?.[0] || service.media?.thumbnail || "",
      price: String(data.planPrice),
      service_price: String(data.planPrice),
      currency: service.pricing?.currency || "INR",
      planId: data.planId,
      planName: data.planName,
      bookingDate: data.bookingDate,
      booking_date: data.bookingDate,
      timeSlot: data.timeSlot,
      time_slot: data.timeSlot,
      serviceType: data.serviceType,
      serviceLocation: data.serviceLocation,
      contactPhone: data.contactPhone,
      specialInstructions: data.specialInstructions,
    });

    router.push(`/checkout?${params.toString()}`);
  };

  const handleSave = () => {
    void (async () => {
      setActionError("");
      setActionSuccess("");

      if (!ensureAuthenticated()) {
        return;
      }

      setIsSaveBusy(true);
      try {
        await buyerApi.addWishlistItem({
          item_type: "service",
          item_id: service.service_id,
          title: service.service_name,
          thumbnail: service.service_images?.[0] || service.media?.thumbnail,
        });

        setActionSuccess("Service saved to wishlist.");
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "Unable to save service.";
        setActionError(message);
      } finally {
        setIsSaveBusy(false);
      }
    })();
  };

  const handleContactProvider = () => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return;
    }

    const receiverId = service.seller_id || detail.provider?.seller_id || "";

    if (!receiverId) {
      setActionError("Provider identity is unavailable for direct chat.");
      return;
    }

    const params = new URLSearchParams({
      receiverId,
      receiver_id: receiverId,
      contextType: "service",
      context_type: "service",
      contextId: service.service_id,
      context_id: service.service_id,
      contextTitle: service.service_name,
      context_title: service.service_name,
      contextSubtitle: selectedPlan?.priceLabel ?? detail.basePriceLabel,
      contextImage: service.service_images?.[0] || service.media?.thumbnail || "",
      contextUrl: `/service/${service.service_id}`,
    });

    router.push(`/messages?${params.toString()}`);
  };

  return (
    <section className="border-y border-slate-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto w-full max-w-[1920px] space-y-4 px-3 py-4 pb-20 sm:px-4 lg:px-5 lg:py-5 lg:pb-7 xl:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToListing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400"
          >
            <i className="fa-solid fa-arrow-left text-xs" />
            Back to Services
          </button>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Service ID: {service.id}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <div className="md:col-span-1 lg:col-span-2">
            <ServiceMedia images={detail.galleryImages} serviceName={service.service_name} />
          </div>

          <div className="space-y-3.5 md:col-span-1 lg:col-span-1 lg:space-y-4">
            <ServiceInfo
              serviceName={service.service_name}
              shortDescription={detail.shortDescription}
              rating={service.rating ?? 0}
              reviewsCount={service.reviewsCount ?? 0}
              priceLabel={selectedPlan?.priceLabel ?? detail.basePriceLabel}
              priceRangeLabel={detail.priceRangeLabel}
              durationLabel={detail.durationLabel}
              serviceTypeLabel={detail.serviceTypeLabel}
              activePackageName={selectedPlan?.name}
              statusLabel={service.status === "active" ? "Active" : "Paused"}
              nextAvailableSlot={detail.nextAvailableSlot}
              availabilityStatus={detail.availabilityLabel}
              cancellationSummary={detail.cancellationPolicy}
              realtimeAvailability={detail.realtimeAvailability}
            >
              <ServiceActions
                isBookable={isBookable}
                isCartBusy={isCartBusy}
                isSaveBusy={isSaveBusy}
                onAddToWorkCart={handleAddToWorkCart}
                onBookNow={handleBookNow}
                onContactProvider={handleContactProvider}
                onSave={handleSave}
              />
            </ServiceInfo>

            <section className="grid gap-3 sm:grid-cols-2">
              <article className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Service Category</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{categoryLabel}</p>
              </article>
              <article className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Coverage</p>
                <p className="mt-1 text-sm font-medium text-slate-800">{detail.coverageRadiusKm} km radius</p>
              </article>
            </section>
          </div>
        </div>

        <ServiceProviderInfo provider={detail.provider} fallbackProviderId={service.provider_id} onViewProvider={onViewProvider} />

        <ServicePackages plans={detail.plans} selectedPlanId={selectedPlanId} onSelectPlan={setSelectedPlanId} />

        <ServiceDetailsTabs
          description={service.service_description}
          includedItems={detail.includedItems}
          requirements={detail.requirements}
          processSteps={detail.processSteps}
        />

        <ServiceAvailability
          calendarDays={detail.calendarDays}
          workingHours={detail.workingHours}
          emergencyAvailable={detail.emergencyAvailable}
          holidayMode={detail.holidayMode}
        />

        <EntityReviewsSection
          entityType="service"
          entityId={service.service_id}
          shopId={service.provider_id}
          sellerId={detail.provider?.seller_id ?? service.seller_id ?? ""}
        />

        <ResponseAlert message={actionError} variant="error" />
        <ResponseAlert message={actionSuccess} variant="success" />

        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Policies and Guarantees</h3>
          <div className="mt-3.5 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Cancellation</p>
              <p className="mt-1 text-sm text-slate-800">{detail.cancellationPolicy}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Refund</p>
              <p className="mt-1 text-sm text-slate-800">{detail.refundPolicy}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Guarantee</p>
              <p className="mt-1 text-sm text-slate-800">{detail.serviceGuarantee}</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Reschedule</p>
              <p className="mt-1 text-sm text-slate-800">{detail.reschedulePolicy}</p>
            </article>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Location and Coverage</h3>
          <p className="mt-1 text-sm text-slate-600">
            Service radius: {detail.coverageRadiusKm} km
            {detail.isOnlineAvailable ? " - Also available online" : " - On-site coverage"}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {detail.coverageAreas.map((area) => (
              <span key={area} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                {area}
              </span>
            ))}
          </div>
        </section>

        {detail.relatedServices.length > 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4 lg:p-4">
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Compare Similar Services</h3>
                <p className="text-sm text-slate-600">Explore other services from this provider or category.</p>
              </div>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {detail.relatedServices.map((relatedService) => (
                <button
                  key={relatedService.service_id}
                  type="button"
                  onClick={() => onSelectService?.(relatedService)}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-left transition hover:border-slate-300"
                >
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                    <Image src={relatedService.service_images?.[0] || relatedService.media?.thumbnail || "/assets/images/placeholder-product.svg"} alt={relatedService.service_name || "Service"} fill sizes="56px" className="object-cover" unoptimized loading="lazy" />
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-medium text-slate-900">{relatedService.service_name}</p>
                    <p className="line-clamp-1 text-xs text-slate-500">{relatedService.category}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-2.5 backdrop-blur md:hidden">
        <ServiceActions
          isBookable={isBookable}
          variant="sticky"
          isCartBusy={isCartBusy}
          isSaveBusy={isSaveBusy}
          onAddToWorkCart={handleAddToWorkCart}
          onBookNow={handleBookNow}
          onContactProvider={handleContactProvider}
          onSave={handleSave}
        />
      </div>

      {/* Booking Modal — full fields including package picker */}
      {showBookingModal && (
        <ServiceBookingModal
          serviceName={service.service_name || service.name || "Service"}
          servicePrice={selectedPlan?.price ?? service.service_price ?? service.pricing?.basePrice ?? 0}
          serviceCurrency={service.pricing?.currency || "INR"}
          serviceThumbnail={service.service_images?.[0] || service.media?.thumbnail || ""}
          plans={detail.plans}
          initialPlanId={selectedPlan?.id}
          availableTimeSlots={service.availability?.timeSlots || []}
          onClose={() => setShowBookingModal(false)}
          onConfirm={handleBookingConfirm}
        />
      )}
    </section>
  );
}

export function IndividualServiceShell({ selectedServiceId, servicesData, providersData, onBackToListing, onSelectService, onViewProvider }: IndividualServiceShellProps) {
  const selectedService = (servicesData ?? []).find((service) => service.service_id === selectedServiceId || service.id === selectedServiceId) ?? null;

  if (!selectedService) {
    return (
      <section className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 lg:px-5 xl:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center lg:p-7">
          <p className="text-sm text-slate-600">Service details are unavailable right now.</p>
          <button
            type="button"
            onClick={onBackToListing}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400"
          >
            <i className="fa-solid fa-arrow-left text-xs" />
            Back to listing
          </button>
        </div>
      </section>
    );
  }

  return (
    <ServiceDetailContent
      key={selectedService.service_id}
      service={selectedService}
      servicesData={servicesData}
      providersData={providersData}
      onBackToListing={onBackToListing}
      onSelectService={onSelectService}
      onViewProvider={onViewProvider}
    />
  );
}

