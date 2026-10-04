"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { getServiceById, type ServiceData } from "@/lib/serviceData";
import { buyerApi } from "@/services/api";

export default function BookServicePage() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params?.id as string;

  const [service, setService] = useState<ServiceData | null>(null);
  const [isLoadingService, setIsLoadingService] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingDate, setBookingDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("10:00 AM");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let isMounted = true;
    const loadService = async () => {
      setIsLoadingService(true);
      try {
        const found = await getServiceById(serviceId);
        if (isMounted) {
          setService(found ?? null);
        }
      } catch (err) {
        if (isMounted) {
          const message = err instanceof Error ? err.message : "Failed to load service details.";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoadingService(false);
        }
      }
    };

    if (serviceId) {
      void loadService();
    }
    return () => {
      isMounted = false;
    };
  }, [serviceId]);

  const servicePrice = Number(
    service?.service_discount_price ||
    service?.service_price ||
    service?.pricing?.basePrice ||
    99.99
  );
  const serviceCurrency = service?.pricing?.currency || "USD";
  const serviceTitle = service?.service_name || service?.name || "Professional Service";
  const serviceThumbnail = service?.media?.thumbnail || service?.service_images?.[0] || "";

  const handleBooking = async () => {
    if (!bookingDate || !timeSlot) {
      setError("Please select a date and time slot for your appointment.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const providerId = String(
        service?.provider_id || service?.providerId || service?.seller_id || service?.sellerId || ""
      ).trim();
      const sellerId = String(service?.seller_id || service?.sellerId || "").trim();

      if (!providerId) {
        throw new Error("Unable to determine service provider for this appointment. Please retry.");
      }

      await buyerApi.createBooking({
        provider_id: providerId,
        service_id: service?.service_id ?? serviceId,
        seller_id: sellerId || undefined,
        booking_date: bookingDate,
        time_slot: timeSlot,
        price: servicePrice,
        notes: notes.trim() || undefined,
      });

      router.push("/bookings?placed=1");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Booking appointment failed. Please try again.";
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Book Service Appointment"
        subtitle="Schedule a date and time slot for your service appointment."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 max-w-4xl">
          {/* Booking Form */}
          <div className="lg:col-span-2 space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                <i className="fa-regular fa-calendar-check text-primary" />
                Schedule Appointment
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Select Appointment Date *
                </label>
                <input
                  type="date"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Select Preferred Time Slot *
                </label>
                <select
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary bg-white"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                >
                  <option value="09:00 AM">09:00 AM – 10:00 AM</option>
                  <option value="10:00 AM">10:00 AM – 11:00 AM</option>
                  <option value="11:00 AM">11:00 AM – 12:00 PM</option>
                  <option value="01:00 PM">01:00 PM – 02:00 PM</option>
                  <option value="02:00 PM">02:00 PM – 03:00 PM</option>
                  <option value="03:00 PM">03:00 PM – 04:00 PM</option>
                  <option value="04:00 PM">04:00 PM – 05:00 PM</option>
                  <option value="05:00 PM">05:00 PM – 06:00 PM</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Additional Notes or Instructions (Optional)
                </label>
                <textarea
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary h-24"
                  placeholder="Describe your location, requirements, or any specific instructions for the provider..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={isSubmitting || !bookingDate}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-dark-bg transition hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <i className="fa-solid fa-circle-notch animate-spin" />
                      Scheduling Appointment...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-calendar-check" />
                      Confirm Booking — {serviceCurrency} {servicePrice.toFixed(2)}
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>

          {/* Service Summary Card */}
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Service Details</h3>

              {isLoadingService ? (
                <div className="space-y-3">
                  <SkeletonBlock rounded="xl" className="h-32 w-full" />
                  <SkeletonBlock rounded="md" className="h-4 w-3/4" />
                  <SkeletonBlock rounded="md" className="h-3 w-1/2" />
                </div>
              ) : (
                <div className="space-y-3">
                  {serviceThumbnail && (
                    <div className="relative h-36 w-full overflow-hidden rounded-xl bg-slate-100">
                      <Image
                        src={serviceThumbnail}
                        alt={serviceTitle}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 300px"
                      />
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 leading-tight">{serviceTitle}</h4>
                    {service?.category && (
                      <p className="mt-1 text-xs text-slate-500">{service.category}</p>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Service Fee</span>
                      <span className="font-semibold text-slate-900">
                        {serviceCurrency} {servicePrice.toFixed(2)}
                      </span>
                    </div>
                    {service?.duration?.estimatedMinutes && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Est. Duration</span>
                        <span className="font-medium text-slate-700">
                          {service.duration.estimatedMinutes} mins
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-100">
                      <span>Total Due</span>
                      <span className="text-primary">{serviceCurrency} {servicePrice.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="text-center pt-2">
                <Link
                  href={`/service/${encodeURIComponent(serviceId)}`}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-700 hover:underline"
                >
                  ← Back to service overview
                </Link>
              </div>
            </section>
          </div>
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
