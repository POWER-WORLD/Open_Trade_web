"use client";

import { useMemo } from "react";

import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import { normalizeTaxonomyValues } from "@/utils/taxonomy";
import {
  calculateRatingBreakdown,
  formatMoney,
  toTitleCase,
  type RatingBreakdownItem,
} from "@/utils/formatters";
import { resolveImageList, resolveImageSource } from "@/utils/imageSource";

export type ServicePlan = {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  priceLabel: string;
  durationLabel: string;
  features: string[];
  recommended?: boolean;
};

export type ServiceDetailReview = {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  verifiedBooking: boolean;
};

export type ServiceRatingBreakdown = RatingBreakdownItem;

export type ServiceCalendarDay = {
  isoDate: string;
  dateLabel: string;
  dayLabel: string;
  available: boolean;
  slotPreview: string[];
};

const dayOrder = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const toMoney = (value: number, currency: string) => formatMoney(value, currency, 0);

function buildCalendar(days: string[], timeSlots: string[]): ServiceCalendarDay[] {
  const normalized = new Set(days);
  const now = new Date();

  return Array.from({ length: 14 }).map((_, index) => {
    const current = new Date(now);
    current.setDate(now.getDate() + index);
    const dayLabel = dayOrder[current.getDay()];

    return {
      isoDate: current.toISOString(),
      dayLabel,
      dateLabel: current.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      available: normalized.has(dayLabel),
      slotPreview: normalized.has(dayLabel) ? timeSlots.slice(0, 3) : [],
    };
  });
}

function inferServiceType(service: ServiceData): string {
  const type = (service.pricing?.type ?? "").toLowerCase();
  const areas = service.serviceAreas ?? [];
  const areaText = areas.join(" ").toLowerCase();

  if (areaText.includes("remote") || areaText.includes("online") || areaText.includes("global")) {
    return "Online";
  }

  if (service.availability?.emergencyAvailable || type.includes("hourly")) {
    return "At Home";
  }

  return "In-Shop";
}

function estimateNextSlot(service: ServiceData): string {
  const slots = service.availability?.timeSlots ?? [];
  const days = service.availability?.days ?? [];
  const serviceStatus = (service.service_status ?? service.status ?? "").toLowerCase();
  if ((serviceStatus !== "active" && serviceStatus !== "published") || slots.length === 0) {
    return "No immediate slot";
  }

  const now = new Date();
  const currentDay = dayOrder[now.getDay()];
  const hasToday = days.includes(currentDay);

  if (hasToday) {
    return `Today, ${slots[0]}`;
  }

  const firstFuture = dayOrder.find((day) => days.includes(day));
  return firstFuture ? `${firstFuture}, ${slots[0]}` : "Slot details on request";
}

function buildPlans(service: ServiceData): ServicePlan[] {
  const currency = service.pricing?.currency || "INR";
  const canonicalPrice = Number(service.service_price || 0);
  const pricingBase = Number(service.pricing?.basePrice || 0);
  const hourly = Number(service.pricing?.hourlyRate || 0);
  const rawBase = canonicalPrice > 0 ? canonicalPrice : (pricingBase > 0 ? pricingBase : hourly);
  const discountPrice = Number(service.service_discount_price || 0);
  const base = discountPrice > 0 && discountPrice < rawBase ? discountPrice : rawBase;
  const inspectionFee = Math.max(0, Number(service.pricing?.inspectionFee || 0));
  const durationMinutes = Number(service.service_duration_minutes ?? service.duration?.estimatedMinutes ?? 60);
  const durationHours = Math.max(1, Math.round(durationMinutes / 60));
  const serviceFeatures = (service.features ?? []).slice(0, 4);
  const tags = service.tags ?? [];
  const commonFeatures = serviceFeatures.length > 0 ? serviceFeatures : tags.slice(0, 4).map((tag) => `${toTitleCase(tag)} support`);

  const starterPrice = base;
  const standardPrice = base > 0 ? Math.round(base + inspectionFee + base * 0.25) : 0;
  const premiumPrice = base > 0 ? Math.round(base + inspectionFee + base * 0.5) : 0;

  const plans: ServicePlan[] = [
    {
      id: "starter",
      name: "Starter",
      subtitle: "Fast booking for essential tasks",
      price: starterPrice,
      priceLabel: toMoney(starterPrice, currency),
      durationLabel: `${durationHours}h turnaround`,
      features: commonFeatures.slice(0, 3),
    },
    {
      id: "standard",
      name: "Standard",
      subtitle: "Most booked package with priority support",
      price: standardPrice,
      priceLabel: toMoney(standardPrice, currency),
      durationLabel: `${Math.max(2, durationHours + 1)}h with quality checks`,
      features: [...commonFeatures.slice(0, 3), "Priority scheduling", "Post-service report"].slice(0, 5),
      recommended: true,
    },
    {
      id: "premium",
      name: "Premium",
      subtitle: "End-to-end execution with extended support",
      price: premiumPrice,
      priceLabel: toMoney(premiumPrice, currency),
      durationLabel: `${Math.max(3, durationHours + 2)}h complete care`,
      features: [...commonFeatures.slice(0, 2), "Dedicated specialist", "Follow-up guarantee", "Flexible reschedule"],
    },
  ];

  return plans;
}

export function useServiceDetail(
  service: ServiceData,
  servicesData: ServiceData[] | undefined,
  providersData: ServiceProviderData[] | undefined,
) {
  const provider = useMemo(() => {
    const targetProviderId = String(service.provider_id || "").toLowerCase();
    const targetSellerId = String(service.seller_id || "").toLowerCase();
    return (
      (providersData ?? []).find((item) => {
        const itemProviderId = String(item.provider_id || item.id || "").toLowerCase();
        const matchesProvider = Boolean(targetProviderId && itemProviderId && itemProviderId === targetProviderId);
        const matchesSeller = Boolean(targetSellerId && item.seller_id && String(item.seller_id).toLowerCase() === targetSellerId);
        return matchesProvider || matchesSeller;
      }) ?? null
    );
  }, [providersData, service.provider_id, service.seller_id]);

  const galleryImages = useMemo(() => {
    const images = service.service_images && service.service_images.length > 0
      ? service.service_images
      : (service.media?.images ?? []);
    const thumb = service.media?.thumbnail || images[0] || "";
    return resolveImageList([resolveImageSource(thumb), ...images]).slice(0, 8);
  }, [service.media?.images, service.media?.thumbnail, service.service_images]);

  const plans = useMemo(() => buildPlans(service), [service]);

  const rawDescription = service.service_description || service.description || "";
  const shortDescription = useMemo(() => {
    if (rawDescription.length <= 180) {
      return rawDescription;
    }

    return `${rawDescription.slice(0, 177).trim()}...`;
  }, [rawDescription]);

  const includedItems = useMemo(() => {
    if ((service.features ?? []).length > 0) {
      return service.features as string[];
    }

    return (service.tags ?? []).slice(0, 6).map((tag) => `${toTitleCase(tag)} handled by trained specialists.`);
  }, [service.features, service.tags]);

  const requirements = useMemo(() => {
    if ((service.requirements ?? []).length > 0) {
      return service.requirements as string[];
    }

    return [
      "Share service location and preferred slot details before booking.",
      "Ensure workspace is accessible for technicians and tools.",
      "Provide relevant references (images/docs) for faster diagnosis.",
    ];
  }, [service.requirements]);

  const processSteps = useMemo(() => {
    if ((service.process ?? []).length > 0) {
      return service.process as string[];
    }

    return [
      "Requirement confirmation and quick consultation.",
      "Provider validates scope and confirms final quote.",
      "Service execution with progress updates.",
      "Quality review, handover, and support follow-up.",
    ];
  }, [service.process]);

  const ratingBreakdown = useMemo(
    () => calculateRatingBreakdown(service.rating ?? 0, service.reviewsCount ?? 0),
    [service.rating, service.reviewsCount],
  );

  const reviews = useMemo<ServiceDetailReview[]>(() => {
    const attachedReviews = (service as unknown as { reviews?: ServiceDetailReview[] }).reviews;
    if (Array.isArray(attachedReviews) && attachedReviews.length > 0) {
      return attachedReviews;
    }
    return [];
  }, [service]);

  const canonicalPrice = Number(service.service_price || 0);
  const pricingBase = Number(service.pricing?.basePrice || 0);
  const hourly = Number(service.pricing?.hourlyRate || 0);
  const discountPrice = Number(service.service_discount_price || 0);
  const rawBase = canonicalPrice > 0 ? canonicalPrice : (pricingBase > 0 ? pricingBase : hourly);
  const baseAmount = discountPrice > 0 && discountPrice < rawBase ? discountPrice : rawBase;
  const peakAmount = useMemo(() => Math.max(...plans.map((plan) => plan.price)), [plans]);
  const currency = service.pricing?.currency || "INR";

  const relatedServices = useMemo(() => {
    const serviceCatKeys = new Set(
      normalizeTaxonomyValues(service.categories).map((entry) => entry.toLowerCase()),
    );
    return (servicesData ?? [])
      .filter((candidate) => candidate.service_id !== service.service_id)
      .filter((candidate) => {
        const candidateCats = normalizeTaxonomyValues(candidate.categories);
        const matchesCategories = candidateCats.some((entry) => serviceCatKeys.has(entry.toLowerCase()));
        return candidate.provider_id === service.provider_id || matchesCategories;
      })
      .sort((a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0))
      .slice(0, 6);
  }, [service.categories, service.service_id, service.provider_id, servicesData]);

  const workingHours = useMemo(() => {
    const slots = service.availability?.timeSlots ?? [];
    return provider?.availability?.workingHours ?? (slots.length > 0 ? `${slots[0]} onwards` : "By appointment");
  }, [provider?.availability?.workingHours, service.availability?.timeSlots]);
  const resolvedServiceStatus = (service.service_status ?? service.status ?? "").toLowerCase();
  const isServiceActive = resolvedServiceStatus === "active" || resolvedServiceStatus === "published";
  const holidayMode = !isServiceActive || provider?.status === "on_leave";
  const responseRate = useMemo(
    () => provider?.stats?.responseRate ?? 0,
    [provider?.stats?.responseRate],
  );
  const bookingCount = Number(service.bookingCount ?? 0);
  const realtimeAvailability = useMemo(() => {
    if (!isServiceActive) {
      return "Provider is currently not taking live bookings";
    }
    if (bookingCount > 0) {
      return `${bookingCount.toLocaleString()} total bookings completed • Accepting new requests`;
    }
    return "Accepting new booking requests";
  }, [bookingCount, isServiceActive]);
  const durationMinutes = service.service_duration_minutes ?? service.duration?.estimatedMinutes ?? 60;
  const durationMaxMinutes = service.duration?.maxMinutes ?? durationMinutes * 2;

  const basePriceLabel = useMemo(() => toMoney(baseAmount, currency), [baseAmount, currency]);
  const priceRangeLabel = useMemo(
    () => `${toMoney(baseAmount, currency)} - ${toMoney(peakAmount, currency)}`,
    [baseAmount, peakAmount, currency],
  );
  const durationLabel = useMemo(
    () => `~${Math.max(1, Math.round(durationMinutes / 60))}h (${durationMaxMinutes} min max)`,
    [durationMinutes, durationMaxMinutes],
  );
  const serviceTypeLabel = useMemo(() => inferServiceType(service), [service]);
  const availabilityLabel = useMemo(
    () => (isServiceActive ? "Available for booking" : "Temporarily unavailable"),
    [isServiceActive],
  );
  const nextAvailableSlot = useMemo(() => estimateNextSlot(service), [service]);
  const calendarDays = useMemo(
    () => buildCalendar(service.availability?.days ?? [], service.availability?.timeSlots ?? []),
    [service.availability?.days, service.availability?.timeSlots],
  );

  const cancellationPolicy = provider?.policies?.cancellationPolicy ?? "Free cancellation up to 24 hours before start time.";
  const refundPolicy = "Eligible for full refund if provider does not show up or fails quality checks.";
  const serviceGuarantee = provider?.policies?.serviceGuarantee ?? "Satisfaction guarantee with one free revisit.";
  const reschedulePolicy = provider?.policies?.reschedulePolicy ?? "One free reschedule allowed up to 12 hours before service.";
  const coverageAreas = useMemo(() => service.serviceAreas ?? [], [service.serviceAreas]);
  const coverageRadiusKm = useMemo(() => {
    const count = service.serviceAreas?.length ?? 0;
    return count > 0 ? count * 5 : 0;
  }, [service.serviceAreas]);
  const isOnlineAvailable = serviceTypeLabel === "Online";
  const emergencyAvailable = Boolean(service.availability?.emergencyAvailable);

  return useMemo(
    () => ({
      provider,
      galleryImages,
      plans,
      shortDescription,
      includedItems,
      requirements,
      processSteps,
      ratingBreakdown,
      reviews,
      basePriceLabel,
      priceRangeLabel,
      durationLabel,
      serviceTypeLabel,
      availabilityLabel,
      nextAvailableSlot,
      workingHours,
      holidayMode,
      responseRate,
      calendarDays,
      cancellationPolicy,
      refundPolicy,
      serviceGuarantee,
      reschedulePolicy,
      coverageAreas,
      coverageRadiusKm,
      isOnlineAvailable,
      realtimeAvailability,
      relatedServices,
      emergencyAvailable,
    }),
    [
      provider,
      galleryImages,
      plans,
      shortDescription,
      includedItems,
      requirements,
      processSteps,
      ratingBreakdown,
      reviews,
      basePriceLabel,
      priceRangeLabel,
      durationLabel,
      serviceTypeLabel,
      availabilityLabel,
      nextAvailableSlot,
      workingHours,
      holidayMode,
      responseRate,
      calendarDays,
      cancellationPolicy,
      refundPolicy,
      serviceGuarantee,
      reschedulePolicy,
      coverageAreas,
      coverageRadiusKm,
      isOnlineAvailable,
      realtimeAvailability,
      relatedServices,
      emergencyAvailable,
    ],
  );
}
