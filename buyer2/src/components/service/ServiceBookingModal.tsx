"use client";

import { useState, useCallback } from "react";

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
  /** Plans shown in the package picker. Required — pass real plans or defaults built from price. */
  plans: BookingPlan[];
  /** Pre-selected plan id (e.g. whatever was active on the service detail page). */
  initialPlanId?: string;
  availableTimeSlots?: string[];
  onClose: () => void;
  onConfirm: (data: BookingFormData) => void;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const DEFAULT_TIME_SLOTS = [
  "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
];

const SERVICE_TYPE_OPTIONS: {
  id: "on_site" | "in_shop" | "online";
  label: string;
  icon: string;
  sublabel: string;
}[] = [
  { id: "on_site", label: "On-Site", icon: "fa-solid fa-house", sublabel: "At your location" },
  { id: "in_shop", label: "In-Shop", icon: "fa-solid fa-store", sublabel: "Provider's shop" },
  { id: "online",  label: "Online",  icon: "fa-solid fa-video", sublabel: "Remote / Virtual" },
];

function getNextDates(count = 30): { value: string; label: string }[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i + 1);
    return {
      value: d.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" }),
    };
  });
}

/**
 * Build 3 default plans from a base price + currency.
 * Used when full service plan data is unavailable (e.g. from cart items).
 */
export function buildDefaultBookingPlans(basePrice: number, currency: string): BookingPlan[] {
  const fmt = (v: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(v);

  const standard = Math.round(basePrice * 1.25);
  const premium  = Math.round(basePrice * 1.55);

  return [
    {
      id: "basic",
      name: "Basic",
      subtitle: "Essential service, standard turnaround",
      price: basePrice,
      priceLabel: fmt(basePrice),
      durationLabel: "Standard turnaround",
      recommended: false,
    },
    {
      id: "standard",
      name: "Standard",
      subtitle: "Most booked — priority + quality check",
      price: standard,
      priceLabel: fmt(standard),
      durationLabel: "Priority + quality check",
      recommended: true,
    },
    {
      id: "premium",
      name: "Premium",
      subtitle: "End-to-end with guarantee",
      price: premium,
      priceLabel: fmt(premium),
      durationLabel: "Full-care + guarantee",
      recommended: false,
    },
  ];
}

// ─── Component ────────────────────────────────────────────────────────────────
export function ServiceBookingModal({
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
  const timeOptions =
    availableTimeSlots && availableTimeSlots.length > 0
      ? availableTimeSlots
      : DEFAULT_TIME_SLOTS;

  const [planId,              setPlanId]              = useState(initialPlanId ?? plans[0]?.id ?? "");
  const [bookingDate,         setBookingDate]         = useState("");
  const [timeSlot,            setTimeSlot]            = useState(timeOptions[0] ?? "");
  const [serviceType,         setServiceType]         = useState<"on_site" | "in_shop" | "online">("on_site");
  const [serviceLocation,     setServiceLocation]     = useState("");
  const [contactPhone,        setContactPhone]        = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [errors,              setErrors]              = useState<Record<string, string>>({});

  const activePlan = plans.find((p) => p.id === planId) ?? plans[0] ?? null;
  const displayPriceLabel = activePlan?.priceLabel ?? `${serviceCurrency} ${servicePrice.toFixed(2)}`;
  const dateOptions = getNextDates();

  const validate = useCallback((): boolean => {
    const errs: Record<string, string> = {};
    if (plans.length > 0 && !planId)
      errs.planId = "Please select a package.";
    if (!bookingDate)
      errs.bookingDate = "Please select a date.";
    if (!timeSlot)
      errs.timeSlot = "Please select a time slot.";
    if (serviceType !== "online" && !serviceLocation.trim())
      errs.serviceLocation = "Please enter the service location.";
    if (!contactPhone.trim())
      errs.contactPhone = "Contact number is required.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [plans.length, planId, bookingDate, timeSlot, serviceType, serviceLocation, contactPhone]);

  const handleConfirm = () => {
    if (!validate()) return;
    onConfirm({
      planId:              activePlan?.id    ?? "",
      planName:            activePlan?.name  ?? "",
      planPrice:           activePlan?.price ?? servicePrice,
      bookingDate,
      timeSlot,
      serviceType,
      serviceLocation:     serviceType === "online" ? "Online" : serviceLocation,
      contactPhone,
      specialInstructions,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bm-title"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl">

        {/* ── Header ── */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {serviceThumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={serviceThumbnail} alt="" className="h-10 w-10 flex-shrink-0 rounded-lg border border-slate-200 object-cover" />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Book Service</p>
              <h2 id="bm-title" className="text-base font-bold text-slate-900 leading-tight line-clamp-1">{serviceName}</h2>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">{displayPriceLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-3 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100"
          >
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>

        <div className="space-y-5 p-5">

          {/* ── Package Picker ── */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <i className="fa-solid fa-box mr-1.5 text-primary" />
              Select Package *
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setPlanId(plan.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    planId === plan.id
                      ? "border-primary bg-orange-50 ring-2 ring-primary/20"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-slate-900">{plan.name}</p>
                    {plan.recommended && (
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                        Best
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-bold text-primary">{plan.priceLabel}</p>
                  {plan.durationLabel && (
                    <p className="text-[10px] text-slate-500">{plan.durationLabel}</p>
                  )}
                  {plan.subtitle && (
                    <p className="mt-0.5 text-[10px] text-slate-400 leading-tight">{plan.subtitle}</p>
                  )}
                </button>
              ))}
            </div>
            {errors.planId && <p className="mt-1 text-xs text-rose-600">{errors.planId}</p>}
          </div>

          {/* ── Date & Time ── */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bm-date" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                <i className="fa-regular fa-calendar mr-1.5 text-primary" />Booking Date *
              </label>
              <select
                id="bm-date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select date…</option>
                {dateOptions.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
              {errors.bookingDate && <p className="mt-1 text-xs text-rose-600">{errors.bookingDate}</p>}
            </div>

            <div>
              <label htmlFor="bm-time" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                <i className="fa-regular fa-clock mr-1.5 text-primary" />Time Slot *
              </label>
              <select
                id="bm-time"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {timeOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.timeSlot && <p className="mt-1 text-xs text-rose-600">{errors.timeSlot}</p>}
            </div>
          </div>

          {/* ── Service Type ── */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <i className="fa-solid fa-location-dot mr-1.5 text-primary" />Service Type *
            </p>
            <div className="grid grid-cols-3 gap-2">
              {SERVICE_TYPE_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  htmlFor={`bm-stype-${opt.id}`}
                  className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition ${
                    serviceType === opt.id
                      ? "border-primary bg-orange-50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <input
                    id={`bm-stype-${opt.id}`}
                    type="radio"
                    name="bm-serviceType"
                    className="sr-only"
                    checked={serviceType === opt.id}
                    onChange={() => setServiceType(opt.id)}
                  />
                  <i className={`${opt.icon} text-sm ${serviceType === opt.id ? "text-primary" : "text-slate-400"}`} />
                  <span className="text-[11px] font-bold text-slate-800">{opt.label}</span>
                  <span className="text-[9px] text-slate-400">{opt.sublabel}</span>
                </label>
              ))}
            </div>
          </div>

          {/* ── Location (hidden for online) ── */}
          {serviceType !== "online" && (
            <div>
              <label htmlFor="bm-location" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                <i className="fa-solid fa-map-pin mr-1.5 text-primary" />
                {serviceType === "on_site" ? "Your Address" : "Shop / Location"} *
              </label>
              <input
                id="bm-location"
                type="text"
                value={serviceLocation}
                onChange={(e) => setServiceLocation(e.target.value)}
                placeholder={
                  serviceType === "on_site"
                    ? "Full address where service is needed…"
                    : "Provider's shop or area…"
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {errors.serviceLocation && <p className="mt-1 text-xs text-rose-600">{errors.serviceLocation}</p>}
            </div>
          )}

          {/* ── Contact Number ── */}
          <div>
            <label htmlFor="bm-phone" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              <i className="fa-solid fa-phone mr-1.5 text-primary" />Contact Number *
            </label>
            <input
              id="bm-phone"
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {errors.contactPhone && <p className="mt-1 text-xs text-rose-600">{errors.contactPhone}</p>}
          </div>

          {/* ── Special Instructions ── */}
          <div>
            <label htmlFor="bm-notes" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Special Instructions{" "}
              <span className="normal-case font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="bm-notes"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Any specific requirements, access instructions, or notes for the provider…"
              rows={3}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* ── Price Summary ── */}
          {activePlan && (
            <div className="rounded-xl border border-primary/20 bg-orange-50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    {activePlan.name} Package
                    {activePlan.durationLabel && (
                      <span className="ml-1 text-slate-400">· {activePlan.durationLabel}</span>
                    )}
                  </p>
                  <p className="truncate text-sm font-bold text-slate-900">{serviceName}</p>
                </div>
                <p className="flex-shrink-0 text-lg font-bold text-primary">{activePlan.priceLabel}</p>
              </div>
            </div>
          )}

          {/* ── Actions ── */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-3 text-sm font-bold text-slate-950 transition shadow-sm hover:brightness-105 active:scale-98"
            >
              <i className="fa-solid fa-calendar-check mr-2" />
              Proceed to Checkout
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
