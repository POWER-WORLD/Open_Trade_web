"use client";

import { useMemo } from "react";

import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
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

const reviewerPool = ["Alex M.", "Jordan K.", "Taylor P.", "Sam R.", "Morgan L.", "Riley N."];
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
  if (service.status !== "active" || slots.length === 0) {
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
  const base = canonicalPrice > 0 ? canonicalPrice : (pricingBase > 0 ? pricingBase : Math.max(20, hourly));
  const inspectionFee = Math.max(0, service.pricing?.inspectionFee || 0);
  const durationMinutes = service.service_duration_minutes ?? service.duration?.estimatedMinutes ?? 60;
  const durationHours = Math.max(1, Math.round(durationMinutes / 60));
  const serviceFeatures = (service.features ?? []).slice(0, 4);
  const tags = service.tags ?? [];
  const commonFeatures = serviceFeatures.length > 0 ? serviceFeatures : tags.slice(0, 4).map((tag) => `${toTitleCase(tag)} support`);
  const isEmergency = Boolean(service.availability?.emergencyAvailable);

  const plans: ServicePlan[] = [
    {
      id: "starter",
      name: "Starter",
      subtitle: "Fast booking for essential tasks",
      price: base,
      priceLabel: toMoney(base, currency),
      durationLabel: `${durationHours}h turnaround`,
      features: commonFeatures.slice(0, 3),
    },
    {
      id: "standard",
      name: "Standard",
      subtitle: "Most booked package with priority support",
      price: Math.round(base + inspectionFee + base * 0.2),
      priceLabel: toMoney(Math.round(base + inspectionFee + base * 0.2), currency),
      durationLabel: `${Math.max(2, durationHours + 1)}h with quality checks`,
      features: [...commonFeatures.slice(0, 3), "Priority scheduling", "Post-service report"].slice(0, 5),
      recommended: true,
    },
    {
      id: "premium",
      name: "Premium",
      subtitle: "End-to-end execution with extended support",
      price: Math.round(base + inspectionFee + base * 0.45 + (isEmergency ? 20 : 0)),
      priceLabel: toMoney(Math.round(base + inspectionFee + base * 0.45 + (isEmergency ? 20 : 0)), currency),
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
    return (providersData ?? []).find((item) => item.provider_id === service.provider_id) ?? null;
  }, [providersData, service.provider_id]);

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
    const tags = service.tags ?? [];
    const topics = tags.length > 0 ? tags : [service.category || "service", service.subCategory || "general"];
    const ratingVal = Number(service.rating ?? 4.8);

    return reviewerPool.slice(0, 5).map((author, index) => {
      const topic = topics[index % topics.length];
      const reviewRating = Math.max(3.7, Math.min(5, ratingVal + (index % 2 === 0 ? 0.2 : -0.2)));

      return {
        id: `${service.service_id}-review-${index + 1}`,
        author,
        rating: Number(reviewRating.toFixed(1)),
        title: `${toTitleCase(topic)} quality was excellent`,
        body: "Communication was clear, the provider arrived on time, and the service output matched what was promised.",
        date: `2026-${(index + 2).toString().padStart(2, "0")}-18`,
        verifiedBooking: index !== 4,
      };
    });
  }, [service.category, service.service_id, service.rating, service.subCategory, service.tags]);

  const canonicalPrice = Number(service.service_price || 0);
  const pricingBase = Number(service.pricing?.basePrice || 0);
  const hourly = Number(service.pricing?.hourlyRate || 0);
  const baseAmount = canonicalPrice > 0 ? canonicalPrice : (pricingBase > 0 ? pricingBase : Math.max(20, hourly));
  const peakAmount = useMemo(() => Math.max(...plans.map((plan) => plan.price)), [plans]);
  const currency = service.pricing?.currency || "INR";

  const relatedServices = useMemo(() => {
    return (servicesData ?? [])
      .filter((candidate) => candidate.service_id !== service.service_id)
      .filter((candidate) => candidate.provider_id === service.provider_id || (candidate.category && candidate.category === service.category))
      .sort((a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0))
      .slice(0, 6);
  }, [service.category, service.service_id, service.provider_id, servicesData]);

  const workingHours = useMemo(() => {
    const slots = service.availability?.timeSlots ?? [];
    return provider?.availability?.workingHours ?? (slots.length > 0 ? `${slots[0]} onwards` : "By appointment");
  }, [provider?.availability?.workingHours, service.availability?.timeSlots]);
  const holidayMode = service.status !== "active" || provider?.status === "on_leave";
  const responseRate = useMemo(
    () => provider?.stats?.responseRate ?? Math.min(99, 65 + Math.round((service.rating ?? 4.5) * 6)),
    [provider?.stats?.responseRate, service.rating],
  );
  const bookingCount = service.bookingCount ?? 0;
  const realtimeAvailability = useMemo(
    () => (service.status === "active" ? `${Math.max(3, Math.round(bookingCount / 220))} new booking requests in the last hour` : "Provider is currently not taking live bookings"),
    [bookingCount, service.status],
  );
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
    () => (service.status === "active" ? "Available for booking" : "Temporarily unavailable"),
    [service.status],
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
  const coverageRadiusKm = useMemo(() => Math.max(8, (service.serviceAreas?.length ?? 0) * 6), [service.serviceAreas?.length]);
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
