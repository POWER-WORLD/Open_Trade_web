"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { getServiceById } from "@/lib/serviceData";
import { buyerApi } from "@/services/api";

export default function BookServicePage() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params?.id as string;
  
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingDate, setBookingDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("10:00 AM");
  const [notes, setNotes] = useState("");

  const handleBooking = async () => {
    if (!bookingDate || !timeSlot) {
      setError("Please select a date and time slot");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const service = await getServiceById(serviceId);
      const providerId = String(service?.provider_id || "").trim();
      const sellerId = String(service?.seller_id || "").trim();

      if (!providerId) {
        throw new Error("Unable to determine service provider for this booking.");
      }

      await buyerApi.createBooking({
        provider_id: providerId,
        service_id: service?.service_id ?? serviceId,
        seller_id: sellerId || undefined,
        booking_date: bookingDate,
        time_slot: timeSlot,
        price: Number(service?.service_price ?? service?.pricing?.basePrice ?? 99.99),
        notes,
      });

      router.push("/bookings");
    } catch (err: any) {
      setError(err.message || "Booking failed");
      setIsSubmitting(false);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Book Service"
        subtitle="Schedule your appointment for this service"
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />

        <div className="max-w-2xl">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-1">Select Date</label>
              <input 
                type="date" 
                className="w-full rounded-lg border border-slate-300 p-2 text-sm"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-1">Select Time Slot</label>
              <select 
                className="w-full rounded-lg border border-slate-300 p-2 text-sm"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
              >
                <option value="09:00 AM">09:00 AM</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="01:00 PM">01:00 PM</option>
                <option value="03:00 PM">03:00 PM</option>
                <option value="05:00 PM">05:00 PM</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-900 mb-1">Additional Notes</label>
              <textarea 
                className="w-full rounded-lg border border-slate-300 p-2 text-sm h-24"
                placeholder="Any special requests or details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              ></textarea>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between font-bold text-lg mb-4">
                <span>Estimated Price:</span>
                <span>$99.99</span>
              </div>
              <button 
                onClick={handleBooking}
                disabled={isSubmitting}
                className="w-full rounded-lg bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? "Processing..." : "Confirm Booking & Pay"}
              </button>
            </div>
          </section>
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
