"use client";

import Image from "next/image";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

// ─── Exported Types ───────────────────────────────────────────────────────────
export type BookingPlan = {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  priceLabel: string;
  durationLabel?: string;
  recommended?: boolean;
};

export type BookingFormData = {
  planId: string;
  planName: string;
  planPrice: number;
  bookingDate: string;
  timeSlot: string;
  serviceType: "on_site" | "in_shop" | "online";
  serviceLocation: string;
  contactPhone: string;
  specialInstructions: string;
};

export type ServiceBookingModalProps = {
  serviceName: string;
  servicePrice: number;
  serviceCurrency: string;
  serviceThumbnail?: string;
  plans: BookingPlan[];
  initialPlanId?: string;
  availableTimeSlots?: string[];
  onClose: () => void;
  onConfirm: (data: BookingFormData) => void;
};

// ─── Constants & Helpers ──────────────────────────────────────────────────────
const DEFAULT_TIME_SLOTS = [
  "09:00 AM - 10:00 AM",
  "10:00 AM - 11:00 AM",
  "11:00 AM - 12:00 PM",
  "02:00 PM - 03:00 PM",
  "03:00 PM - 04:00 PM",
  "04:00 PM - 05:00 PM",
  "05:00 PM - 06:00 PM",
];

const SERVICE_TYPE_OPTIONS: {
  id: "on_site" | "in_shop" | "online";
  label: string;
  icon: string;
  sublabel: string;
}[] = [
  { id: "on_site", label: "On-Site", icon: "fa-solid fa-house-chimney", sublabel: "At your address" },
  { id: "in_shop", label: "In-Shop", icon: "fa-solid fa-store", sublabel: "Provider location" },
  { id: "online",  label: "Online",  icon: "fa-solid fa-video", sublabel: "Virtual session" },
];

function getNextDates(count = 21): { value: string; label: string; weekday: string }[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i + 1);
    return {
      value: d.toISOString().split("T")[0],
      weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
      label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", weekday: "short" }),
    };
  });
}

export function buildDefaultBookingPlans(basePrice: number, currency: string): BookingPlan[] {
  const fmt = (v: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(v);

  const safeBase = Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 0;
  const standard = safeBase > 0 ? Math.round(safeBase * 1.25) : 0;
  const premium = safeBase > 0 ? Math.round(safeBase * 1.5) : 0;

  return [
    {
      id: "basic",
      name: "Basic Plan",
      subtitle: "Standard scope, essential coverage",
      price: safeBase,
      priceLabel: fmt(safeBase),
      durationLabel: "Standard turnaround",
      recommended: false,
    },
    {
      id: "standard",
      name: "Standard Plan",
      subtitle: "Most popular — priority + quality guarantee",
      price: standard,
      priceLabel: fmt(standard),
      durationLabel: "Priority turnaround",
      recommended: true,
    },
    {
      id: "premium",
      name: "Premium Comprehensive",
      subtitle: "End-to-end service with extended warranty",
      price: premium,
      priceLabel: fmt(premium),
      durationLabel: "Full-care + warranty",
      recommended: false,
    },
  ];
}

type BookingStep = 1 | 2 | 3 | 4;

const STEPS_CONFIG = [
  { step: 1, title: "Package", icon: "fa-solid fa-box" },
  { step: 2, title: "Schedule", icon: "fa-regular fa-calendar-check" },
  { step: 3, title: "Location", icon: "fa-solid fa-location-dot" },
  { step: 4, title: "Review", icon: "fa-solid fa-circle-check" },
];

// ─── Component ────────────────────────────────────────────────────────────────
export const ServiceBookingModal = memo(function ServiceBookingModal({
  serviceName,
  servicePrice,
  serviceCurrency,
  serviceThumbnail,
  plans,
  initialPlanId,
  availableTimeSlots,
  onClose,
  onConfirm,
}: ServiceBookingModalProps) {
  const modalId = useId();
  const modalContainerRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  const timeOptions = useMemo(
    () =>
      availableTimeSlots && availableTimeSlots.length > 0
        ? availableTimeSlots
        : DEFAULT_TIME_SLOTS,
    [availableTimeSlots],
  );

  const dateOptions = useMemo(() => getNextDates(), []);

  // Wizard State
  const [currentStep, setCurrentStep] = useState<BookingStep>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [planId, setPlanId] = useState(initialPlanId ?? plans[0]?.id ?? "");
  const [bookingDate, setBookingDate] = useState(dateOptions[0]?.value ?? "");
  const [timeSlot, setTimeSlot] = useState(timeOptions[0] ?? "");
  const [serviceType, setServiceType] = useState<"on_site" | "in_shop" | "online">("on_site");
  const [serviceLocation, setServiceLocation] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activePlan = useMemo(
    () => plans.find((p) => p.id === planId) ?? plans[0] ?? null,
    [planId, plans],
  );
  const effectivePrice = activePlan?.price ?? servicePrice;
  const displayPriceLabel = activePlan?.priceLabel ?? `${serviceCurrency} ${effectivePrice.toLocaleString()}`;

  // Store previously active element and trap focus
  useEffect(() => {
    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus first focusable element inside modal
    if (modalContainerRef.current) {
      const focusables = modalContainerRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      previousActiveElementRef.current?.focus();
    };
  }, []);

  // Keyboard navigation: Escape key closes modal; Tab traps focus
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && modalContainerRef.current) {
        const focusableElements = Array.from(
          modalContainerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Per-Step Validation
  const validateStep = useCallback(
    (step: BookingStep): boolean => {
      const newErrors: Record<string, string> = {};

      if (step === 1) {
        if (plans.length > 0 && !planId) {
          newErrors.planId = "Please choose a service package.";
        }
      } else if (step === 2) {
        if (!bookingDate) {
          newErrors.bookingDate = "Please choose a service appointment date.";
        }
        if (!timeSlot) {
          newErrors.timeSlot = "Please select a preferred time slot.";
        }
      } else if (step === 3) {
        if (serviceType !== "online" && !serviceLocation.trim()) {
          newErrors.serviceLocation = "Please specify the full street or shop address.";
        }
        if (!contactPhone.trim() || contactPhone.trim().length < 8) {
          newErrors.contactPhone = "Please provide a valid contact phone number.";
        }
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    },
    [bookingDate, contactPhone, planId, plans.length, serviceLocation, serviceType, timeSlot]
  );

  const handleNext = useCallback(() => {
    if (validateStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep((prev) => (prev + 1) as BookingStep);
      }
    }
  }, [currentStep, validateStep]);

  const handleBack = useCallback(() => {
    setErrors({});
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as BookingStep);
    } else {
      onClose();
    }
  }, [currentStep, onClose]);

  const handleConfirmBooking = useCallback(() => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return;
    }

    setIsSubmitting(true);
    try {
      onConfirm({
        planId: activePlan?.id ?? "basic",
        planName: activePlan?.name ?? "Standard",
        planPrice: effectivePrice,
        bookingDate,
        timeSlot,
        serviceType,
        serviceLocation: serviceType === "online" ? "Remote / Online" : serviceLocation,
        contactPhone,
        specialInstructions,
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    activePlan?.id,
    activePlan?.name,
    bookingDate,
    contactPhone,
    effectivePrice,
    onConfirm,
    serviceLocation,
    serviceType,
    specialInstructions,
    timeSlot,
    validateStep,
  ]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`bm-title-${modalId}`}
      aria-describedby={`bm-desc-${modalId}`}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
    >
      {/* Dimmed Backdrop with Blur */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Main Modal Card */}
      <div
        ref={modalContainerRef}
        className="relative z-10 flex flex-col w-full max-w-xl max-h-[92vh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xl overflow-hidden"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {serviceThumbnail && (
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200">
                <Image
                  src={serviceThumbnail}
                  alt={serviceName || "Service"}
                  fill
                  sizes="44px"
                  className="object-cover"
                  unoptimized={shouldUnoptimizeImage(serviceThumbnail)}
                />
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                Service Booking Wizard
              </span>
              <h2
                id={`bm-title-${modalId}`}
                className="truncate text-base font-bold text-slate-900 leading-tight"
              >
                {serviceName}
              </h2>
              <p id={`bm-desc-${modalId}`} className="text-xs font-semibold text-slate-500">
                {displayPriceLabel} • {activePlan?.name ?? "Selected Plan"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <AppIcon name="xmark" className="text-sm" />
          </button>
        </div>

        {/* ── Multi-Step Progress Indicator ── */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center justify-between">
            {STEPS_CONFIG.map((stepItem, index) => {
              const isPassed = currentStep > stepItem.step;
              const isCurrent = currentStep === stepItem.step;

              return (
                <div key={stepItem.step} className="flex items-center flex-1 last:flex-none">
                  <button
                    type="button"
                    disabled={stepItem.step > currentStep}
                    onClick={() => {
                      if (stepItem.step < currentStep) {
                        setCurrentStep(stepItem.step as BookingStep);
                      }
                    }}
                    className={`flex items-center gap-1.5 text-xs font-bold transition-colors ${
                      isCurrent
                        ? "text-primary"
                        : isPassed
                        ? "text-emerald-700 cursor-pointer"
                        : "text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold ${
                        isCurrent
                          ? "bg-primary text-white shadow-xs ring-2 ring-primary/20"
                          : isPassed
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {isPassed ? <AppIcon name="check" className="text-[10px]" /> : stepItem.step}
                    </span>
                    <span className="hidden sm:inline">{stepItem.title}</span>
                  </button>

                  {index < STEPS_CONFIG.length - 1 && (
                    <div
                      className={`mx-2 h-0.5 flex-1 transition-colors ${
                        isPassed ? "bg-emerald-400" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-1 text-[11px] font-semibold text-slate-500 sm:hidden">
            Step {currentStep} of 4: {STEPS_CONFIG[currentStep - 1]?.title}
          </p>
        </div>

        {/* ── Step Content Body (Scrollable) ── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          
          {/* STEP 1: Package & Service Type */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Select Service Package</h3>
                <p className="text-xs text-slate-500">Pick the tier that fits your scope.</p>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  {plans.map((p) => {
                    const isSelected = p.id === planId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPlanId(p.id);
                          setErrors({});
                        }}
                        className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-orange-50/60 shadow-xs ring-2 ring-primary/20"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{p.name}</span>
                          {p.recommended && (
                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                              Best
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-base font-extrabold text-primary">{p.priceLabel}</p>
                        {p.durationLabel && (
                          <p className="text-[10px] text-slate-500">{p.durationLabel}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
                {errors.planId && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                    <AppIcon name="circle-exclamation" className="text-[11px]" />
                    {errors.planId}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <h3 className="text-sm font-bold text-slate-900">Service Delivery Mode</h3>
                <p className="text-xs text-slate-500">Where should this service take place?</p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {SERVICE_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setServiceType(opt.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center transition-all ${
                        serviceType === opt.id
                          ? "border-primary bg-orange-50/60 ring-2 ring-primary/20 shadow-xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <AppIcon name={`${opt.icon} text-base ${serviceType === opt.id ? "text-primary" : "text-slate-400"}`} />
                      <span className="text-xs font-bold text-slate-900">{opt.label}</span>
                      <span className="text-[10px] text-slate-500 leading-tight">{opt.sublabel}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Date & Time Schedule */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div>
                <label htmlFor="booking-date-select" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  <AppIcon name="calendar" className="mr-1.5 text-primary" />
                  Appointment Date *
                </label>
                <p className="text-xs text-slate-500 mb-2">Select an upcoming working day.</p>

                <select
                  id="booking-date-select"
                  value={bookingDate}
                  onChange={(e) => {
                    setBookingDate(e.target.value);
                    setErrors((prev) => ({ ...prev, bookingDate: "" }));
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {dateOptions.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
                {errors.bookingDate && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                    <AppIcon name="circle-exclamation" className="text-[11px]" />
                    {errors.bookingDate}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  <AppIcon name="clock" className="mr-1.5 text-primary" />
                  Preferred Time Slot *
                </label>

                <div className="grid gap-2 sm:grid-cols-2">
                  {timeOptions.map((slot) => {
                    const isSelected = slot === timeSlot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setTimeSlot(slot);
                          setErrors((prev) => ({ ...prev, timeSlot: "" }));
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <AppIcon name={`fa-regular fa-clock mr-1.5 ${isSelected ? "text-white" : "text-slate-400"}`} />
                        {slot}
                      </button>
                    );
                  })}
                </div>
                {errors.timeSlot && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                    <AppIcon name="circle-exclamation" className="text-[11px]" />
                    {errors.timeSlot}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: Location & Contact */}
          {currentStep === 3 && (
            <div className="space-y-4">
              {serviceType !== "online" && (
                <div>
                  <label htmlFor="service-location-input" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    <AppIcon name="map-location-dot" className="mr-1.5 text-primary" />
                    {serviceType === "on_site" ? "Your Service Address *" : "Preferred Shop Location *"}
                  </label>
                  <p className="text-xs text-slate-500 mb-1.5">Full address with landmark or building details.</p>
                  <input
                    id="service-location-input"
                    type="text"
                    value={serviceLocation}
                    onChange={(e) => {
                      setServiceLocation(e.target.value);
                      setErrors((prev) => ({ ...prev, serviceLocation: "" }));
                    }}
                    placeholder={
                      serviceType === "on_site"
                        ? "Street, apartment, floor, landmark, city..."
                        : "Preferred provider branch / service location..."
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {errors.serviceLocation && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                      <AppIcon name="circle-exclamation" className="text-[11px]" />
                      {errors.serviceLocation}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="contact-phone-input" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  <AppIcon name="phone" className="mr-1.5 text-primary" />
                  Contact Phone Number *
                </label>
                <p className="text-xs text-slate-500 mb-1.5">For technician dispatch and booking updates.</p>
                <input
                  id="contact-phone-input"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => {
                    setContactPhone(e.target.value);
                    setErrors((prev) => ({ ...prev, contactPhone: "" }));
                  }}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {errors.contactPhone && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                    <AppIcon name="circle-exclamation" className="text-[11px]" />
                    {errors.contactPhone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="special-instructions-input" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Special Instructions / Project Notes{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  id="special-instructions-input"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Gate code, parking notes, specific problems to diagnose, or preferences..."
                  rows={3}
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Review & Summary */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2">
                  Booking Summary
                </h3>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500">Service:</span>
                    <p className="font-bold text-slate-900 truncate">{serviceName}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Package:</span>
                    <p className="font-bold text-slate-900">{activePlan?.name ?? "Standard"}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Date:</span>
                    <p className="font-bold text-slate-900">{bookingDate}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Time Slot:</span>
                    <p className="font-bold text-slate-900">{timeSlot}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Mode:</span>
                    <p className="font-bold text-slate-900 uppercase">{serviceType.replace("_", " ")}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Phone:</span>
                    <p className="font-bold text-slate-900">{contactPhone}</p>
                  </div>
                </div>

                {serviceType !== "online" && serviceLocation && (
                  <div className="border-t border-slate-200/80 pt-2 text-xs">
                    <span className="text-slate-500">Service Location:</span>
                    <p className="font-semibold text-slate-900">{serviceLocation}</p>
                  </div>
                )}

                {specialInstructions && (
                  <div className="border-t border-slate-200/80 pt-2 text-xs">
                    <span className="text-slate-500">Notes:</span>
                    <p className="text-slate-700 italic">{specialInstructions}</p>
                  </div>
                )}
              </div>

              {/* Price Breakdown Banner */}
              <div className="rounded-2xl border border-primary/20 bg-orange-50/60 p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Total Due at Checkout</span>
                  <p className="text-xs text-slate-500">Includes all taxes and initial service assessment</p>
                </div>
                <span className="text-2xl font-black text-primary">{displayPriceLabel}</span>
              </div>

              {/* Trust badge */}
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                <AppIcon name="shield-check" className="text-emerald-600 text-sm" />
                <span>Backed by OpenedTrade 100% Quality & Dispute Resolution Guarantee</span>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer Navigation Actions ── */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={handleBack}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {currentStep === 1 ? "Cancel" : "Back"}
          </button>

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>Next Step</span>
              <AppIcon name="arrow-right" className="text-[11px]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {isSubmitting ? (
                <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
              ) : (
                <AppIcon name="calendar-check" className="text-xs" />
              )}
              <span>{isSubmitting ? "Proceeding..." : "Confirm & Proceed to Checkout"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

ServiceBookingModal.displayName = "ServiceBookingModal";
