"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { memo, useCallback, useEffect, useMemo, useState } from "react";

import { ServiceActions } from "@/components/service/ServiceActions";
import { ServiceAvailability } from "@/components/service/ServiceAvailability";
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
import { shouldUnoptimizeImage } from "@/utils/imageSource";

const ServiceBookingModal = dynamic(
  () => import("@/components/service/ServiceBookingModal").then((mod) => mod.ServiceBookingModal),
  { ssr: false },
);
import { AppIcon } from "@/components/ui/AppIcon";
import { formatMoney } from "@/utils/formatters";

type IndividualServiceShellProps = {
  selected_service_id: string | null;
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

const ServiceDetailContent = memo(function ServiceDetailContent({
  service,
  servicesData,
  providersData,
  onBackToListing,
  onSelectService,
  onViewProvider,
}: ServiceDetailContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const detail = useServiceDetail(service, servicesData, providersData);
  const [selectedPlanId, setSelectedPlanId] = useState(detail.plans[0]?.id ?? "");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isCartBusy, setIsCartBusy] = useState(false);
  const [isSaveBusy, setIsSaveBusy] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    let isSubscribed = true;
    if (!isAuthenticated()) {
      setIsSaved(false);
      return;
    }

    const loadSavedStatus = async () => {
      try {
        const response = await buyerApi.getWishlist();
        const items = Array.isArray(response?.data?.items) ? response.data.items : [];
        const targetId = String(service.service_id || "").toLowerCase();
        const match = items.some((item: { item_id?: string; ref_id?: string }) => {
          const itemId = String(item.item_id || item.ref_id || "").toLowerCase();
          return Boolean(targetId && itemId === targetId);
        });
        if (isSubscribed) {
          setIsSaved(match);
        }
      } catch {
        // Non-critical initial saved state check
      }
    };

    void loadSavedStatus();

    return () => {
      isSubscribed = false;
    };
  }, [service.service_id]);

  const selectedPlan = useMemo(() => {
    return detail.plans.find((plan) => plan.id === selectedPlanId) ?? detail.plans[0] ?? null;
  }, [detail.plans, selectedPlanId]);

  const categoriesList = service.categories?.length ? service.categories : ["Service"];
  const serviceStatus = (service.service_status ?? service.status ?? "").toLowerCase();
  const isBookable = serviceStatus === "active" || serviceStatus === "published";
  const selectedPlanPrice = selectedPlan?.price ?? service.service_price ?? service.pricing?.basePrice ?? 0;

  const ensureAuthenticated = useCallback(() => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || `/service/${service.service_id}`;
    setActionError("Please sign in to schedule or save this service.");
    setAuthNotice("Please sign in to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  }, [pathname, router, service.service_id]);

  const addServiceToCart = useCallback(async () => {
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

      setActionSuccess(`Service (${selectedPlan?.name ?? "Standard"}) added to your work cart.`);
      return true;
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add service to cart.";
      setActionError(message);
      return false;
    } finally {
      setIsCartBusy(false);
    }
  }, [ensureAuthenticated, selectedPlan?.name, selectedPlanPrice, service.media?.thumbnail, service.pricing?.currency, service.service_id, service.service_images, service.service_name]);

  const handleAddToWorkCart = useCallback(() => {
    void addServiceToCart();
  }, [addServiceToCart]);

  // Opens interactive multi-step booking modal
  const handleBookNow = useCallback(() => {
    if (!ensureAuthenticated()) return;
    setShowBookingModal(true);
  }, [ensureAuthenticated]);

  // Called when booking is confirmed inside modal
  const handleBookingConfirm = useCallback((data: BookingFormData) => {
    setShowBookingModal(false);
    const seller_id = service.seller_id ?? detail.provider?.seller_id ?? "";

    const params = new URLSearchParams({
      booking_mode: "true",
      bookingMode: "true",
      service_id: service.service_id,
      provider_id: service.provider_id,
      seller_id,
      service_name: service.service_name,
      title: service.service_name,
      thumbnail: service.service_images?.[0] || service.media?.thumbnail || "",
      service_price: String(data.planPrice),
      price: String(data.planPrice),
      currency: service.pricing?.currency || "INR",
      plan_id: data.planId,
      plan_name: data.planName,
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
  }, [detail.provider?.seller_id, router, service.media?.thumbnail, service.pricing?.currency, service.provider_id, service.seller_id, service.service_id, service.service_images, service.service_name]);

  const handleSave = useCallback(() => {
    void (async () => {
      setActionError("");
      setActionSuccess("");

      if (!ensureAuthenticated()) {
        return;
      }

      setIsSaveBusy(true);
      try {
        if (isSaved) {
          await buyerApi.removeWishlistItem(service.service_id);
          setIsSaved(false);
          setActionSuccess("Service removed from your saved list.");
        } else {
          await buyerApi.addWishlistItem({
            item_type: "service",
            item_id: service.service_id,
            title: service.service_name,
            thumbnail: service.service_images?.[0] || service.media?.thumbnail,
          });
          setIsSaved(true);
          setActionSuccess("Service saved to your wishlist.");
        }
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : "Unable to update saved services.";
        setActionError(message);
      } finally {
        setIsSaveBusy(false);
      }
    })();
  }, [ensureAuthenticated, isSaved, service.media?.thumbnail, service.service_id, service.service_images, service.service_name]);

  const handleContactProvider = () => {
    setActionError("");
    setActionSuccess("");

    if (!ensureAuthenticated()) {
      return;
    }

    const receiverId = service.seller_id ?? detail.provider?.seller_id ?? "";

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
    <section className="min-h-screen border-y border-slate-200 bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="mx-auto w-full max-w-[1920px] px-3 py-4 sm:px-4 sm:py-6 lg:px-6 xl:px-8 pb-28 sm:pb-32 lg:pb-12 space-y-6">
        
        {/* Top Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToListing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AppIcon name="arrow-left" className="text-[11px]" />
            <span>Back to Services</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              SERVICE: {service.service_id}
            </span>
          </div>
        </div>

        {/* Global Notifications */}
        {actionError && <ResponseAlert message={actionError} variant="error" />}
        {actionSuccess && <ResponseAlert message={actionSuccess} variant="success" />}

        {/* ── Desktop 2-Column Responsive Layout ── */}
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
          
          {/* Left Column: Sticky Media Gallery & Provider SubCategories on Desktop */}
          <div className="lg:col-span-7 xl:col-span-7 lg:sticky lg:top-24 space-y-5">
            <ServiceMedia
              images={detail.galleryImages}
              serviceName={service.service_name}
              previewVideoUrl={(service as unknown as { video_url?: string; previewVideoUrl?: string }).video_url ?? (service.media as unknown as { previewVideoUrl?: string })?.previewVideoUrl}
            />

            {/* Provider Info Card */}
            <ServiceProviderInfo
              provider={detail.provider}
              fallback_provider_id={service.provider_id}
              onViewProvider={onViewProvider}
            />

            {/* Coverage & Verification SubCategories */}
            <div className="grid grid-cols-2 gap-3">
              <article className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Service Categories</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {categoriesList.map((entry) => entry.replace(/[_-]+/g, " ")).join(", ")}
                </p>
              </article>
              <article className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Local Coverage</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{detail.coverageRadiusKm} km radius</p>
              </article>
            </div>
          </div>

          {/* Right Column: Scrollable Content & Booking Options */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-5">
            
            {/* Primary Service Info Card */}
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
              categories={categoriesList.map((entry) => entry.replace(/[_-]+/g, " "))}
            >
              {/* Package Tier Picker */}
              <div className="pt-2">
                <ServicePackages
                  plans={detail.plans}
                  selectedPlanId={selectedPlanId}
                  onSelectPlan={setSelectedPlanId}
                />
              </div>

              {/* Service Actions (Book Now, Add to Work Cart, Save, Contact) */}
              <ServiceActions
                isBookable={isBookable}
                isCartBusy={isCartBusy}
                isSaveBusy={isSaveBusy}
                isSaved={isSaved}
                onAddToWorkCart={handleAddToWorkCart}
                onBookNow={handleBookNow}
                onContactProvider={handleContactProvider}
                onSave={handleSave}
              />
            </ServiceInfo>
          </div>
        </div>

        {/* ── Lower Full-Width Detailed Sections ── */}
        <div className="space-y-6 pt-4">
          
          {/* Accessible WAI-ARIA Tabs: Description, Included, Requirements, Process */}
          <ServiceDetailsTabs
            description={service.service_description}
            includedItems={detail.includedItems}
            requirements={detail.requirements}
            processSteps={detail.processSteps}
          />

          {/* Interactive Schedule & Availability Matrix */}
          <ServiceAvailability
            calendarDays={detail.calendarDays}
            workingHours={detail.workingHours}
            emergencyAvailable={detail.emergencyAvailable}
            holidayMode={detail.holidayMode}
          />

          {/* Customer Reviews & Feedback */}
          <div id="service-reviews" className="scroll-mt-24">
            <EntityReviewsSection
              entityType="service"
              entityId={service.service_id}
              shop_id={service.provider_id}
              seller_id={detail.provider?.seller_id ?? service.seller_id ?? ""}
            />
          </div>

          {/* Policies and Guarantees Breakdown */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              Policies, Guarantees & Terms
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Cancellation</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{detail.cancellationPolicy}</p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Refund Guarantee</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{detail.refundPolicy}</p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Quality Guarantee</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{detail.serviceGuarantee}</p>
              </article>
              <article className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Rescheduling</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{detail.reschedulePolicy}</p>
              </article>
            </div>
          </section>

          {/* Location and Coverage */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">Coverage & Operating Radius</h3>
            <p className="mt-1 text-xs text-slate-500">
              Provider operates within a {detail.coverageRadiusKm} km radius
              {detail.isOnlineAvailable ? " and also provides online remote sessions." : " for on-site services."}
            </p>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {detail.coverageAreas.map((area) => (
                <span
                  key={area}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  <AppIcon name="location-dot" className="mr-1.5 text-primary text-[10px]" />
                  {area}
                </span>
              ))}
            </div>
          </section>

          {/* Similar / Related Services */}
          {detail.relatedServices.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">Similar Services</h3>
                  <p className="text-xs text-slate-500">Explore comparable offerings in these categories</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {detail.relatedServices.map((relatedService) => (
                  <button
                    key={relatedService.service_id}
                    type="button"
                    onClick={() => onSelectService?.(relatedService)}
                    className="group flex flex-col rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-primary hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100">
                      <Image
                        src={relatedService.service_images?.[0] || relatedService.media?.thumbnail || "/images/placeholder-service.svg"}
                        alt={relatedService.service_name || "Service"}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                        className="object-cover transition-transform duration-200 group-hover:scale-105"
                        unoptimized={shouldUnoptimizeImage(relatedService.service_images?.[0] || relatedService.media?.thumbnail || "/images/placeholder-service.svg")}
                        loading="lazy"
                      />
                    </div>
                    <div className="mt-2 min-w-0">
                      <p className="line-clamp-2 text-xs font-bold text-slate-900 group-hover:text-primary">
                        {relatedService.service_name}
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-slate-800">
                        {formatMoney(
                          relatedService.service_price ?? relatedService.pricing?.basePrice ?? 0,
                          relatedService.pricing?.currency || "INR",
                        )}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ── Mobile Sticky Bottom Action Bar ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-3 py-2.5 backdrop-blur-md shadow-xl md:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ServiceActions
          isBookable={isBookable}
          variant="sticky"
          priceSnippet={selectedPlan?.priceLabel ?? detail.basePriceLabel}
          isCartBusy={isCartBusy}
          isSaveBusy={isSaveBusy}
          isSaved={isSaved}
          onAddToWorkCart={handleAddToWorkCart}
          onBookNow={handleBookNow}
          onContactProvider={handleContactProvider}
          onSave={handleSave}
        />
      </div>

      {/* ── Interactive Multi-Step Booking Modal ── */}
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
});

export const IndividualServiceShell = memo(function IndividualServiceShell({
  selected_service_id,
  servicesData,
  providersData,
  onBackToListing,
  onSelectService,
  onViewProvider,
}: IndividualServiceShellProps) {
  const selectedService =
    (servicesData ?? []).find(
      (service) => service.service_id === selected_service_id || service.id === selected_service_id
    ) ?? null;

  if (!selectedService) {
    return (
      <section className="mx-auto w-full max-w-[1920px] px-3 py-8 sm:px-4 lg:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <AppIcon name="briefcase" className="text-2xl" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">Service Unavailable</h2>
          <p className="mt-1 text-sm text-slate-600">The service you are looking for is currently unavailable or has been removed.</p>
          <button
            type="button"
            onClick={onBackToListing}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
          >
            <AppIcon name="arrow-left" className="text-[11px]" />
            Return to Services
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
});
