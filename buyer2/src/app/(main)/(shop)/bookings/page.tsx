"use client";

import { useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import type { BuyerBooking } from "@/types/account";

export default function BookingsListPage() {
  const [bookings, setBookings] = useState<BuyerBooking[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await buyerApi.getBookings();
      setBookings(response?.data?.items ?? []);
    } catch (requestError: any) {
      setError(requestError.message || "Unable to load bookings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const handleCancel = async (booking_id: string) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setCancellingId(booking_id);
    setError("");
    setSuccess("");
    try {
      await buyerApi.cancelBooking(booking_id);
      setSuccess("Booking cancelled successfully.");
      await loadBookings();
    } catch (err: any) {
      setError(err.message || "Failed to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Bookings"
        subtitle="Manage your upcoming and past service appointments."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <article key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4 animate-pulse">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-1/3 rounded bg-slate-200" />
                      <div className="h-3 w-1/4 rounded bg-slate-200" />
                      <div className="h-4 w-1/2 rounded bg-slate-200" />
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="h-6 w-16 rounded-full bg-slate-200" />
                      <div className="h-4 w-12 rounded bg-slate-200" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : bookings.length > 0 ? (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const canCancel = ["pending", "confirmed"].includes(booking.status?.toLowerCase());
                return (
                  <article key={booking.booking_id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-semibold text-slate-900">
                          Date: {new Date(booking.booking_date).toLocaleDateString()} at {booking.time_slot}
                        </p>
                        {booking.service_name && (
                          <p className="text-sm font-medium text-slate-700">{booking.service_name}</p>
                        )}
                        <p className="mt-1 text-sm text-slate-500">Service ID: {booking.service_id}</p>
                        {booking.notes && <p className="mt-2 text-sm text-slate-700 italic">"{booking.notes}"</p>}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          {booking.status}
                        </span>
                        <p className="font-semibold text-slate-900">${Number(booking.price).toFixed(2)}</p>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancel(booking.booking_id)}
                            disabled={cancellingId === booking.booking_id}
                            className="text-xs text-rose-600 hover:text-rose-800 font-medium underline disabled:opacity-50"
                          >
                            {cancellingId === booking.booking_id ? "Cancelling..." : "Cancel Booking"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-600">You have no bookings yet.</p>
          )}
        </article>
      </AccountPageShell>
    </RequireAuth>
  );
}
