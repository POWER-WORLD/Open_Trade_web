"use client";

import { useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";

export default function BookingsListPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadBookings = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await buyerApi.getBookings();

        if (isMounted) {
          setBookings(response?.data?.items ?? []);
        }
      } catch (requestError: any) {
        if (isMounted) {
          setError(requestError.message || "Unable to load bookings.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadBookings();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Bookings"
        subtitle="Manage your upcoming and past service appointments."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />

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
              {bookings.map((booking) => (
                <article key={booking.booking_id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-semibold text-slate-900">
                        Date: {new Date(booking.booking_date).toLocaleDateString()} at {booking.time_slot}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">Service ID: {booking.service_id}</p>
                      {booking.notes && <p className="mt-2 text-sm text-slate-700 italic">"{booking.notes}"</p>}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        {booking.status}
                      </span>
                      <p className="font-semibold text-slate-900">${parseFloat(booking.price).toFixed(2)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">You have no bookings yet.</p>
          )}
        </article>
      </AccountPageShell>
    </RequireAuth>
  );
}
