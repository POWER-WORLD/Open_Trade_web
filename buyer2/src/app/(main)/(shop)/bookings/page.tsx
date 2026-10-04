"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import type { BuyerBooking } from "@/types/account";

function getBookingStatusBadge(status?: string) {
  const normalized = (status || "pending").toLowerCase();
  switch (normalized) {
    case "confirmed":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "completed":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "cancelled":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "pending":
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
}

function BookingsListPageContent() {
  const searchParams = useSearchParams();
  const isPlaced = searchParams?.get("placed") === "1";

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
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to load bookings.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const handleCancel = async (booking_id: string) => {
    if (!window.confirm("Are you sure you want to cancel this booking appointment?")) return;
    setCancellingId(booking_id);
    setError("");
    setSuccess("");
    try {
      await buyerApi.cancelBooking(booking_id);
      setSuccess("Booking appointment cancelled successfully.");
      await loadBookings();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to cancel booking appointment.";
      setError(message);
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
        {isPlaced && (
          <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-emerald-800 shadow-sm flex items-start gap-3">
            <i className="fa-solid fa-circle-check text-emerald-600 text-lg mt-0.5" />
            <div>
              <p className="font-bold text-sm">Booking Confirmed Successfully!</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Your service appointment has been scheduled. The provider will review and contact you with further details.
              </p>
            </div>
          </div>
        )}

        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <article key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex-1 space-y-2">
                      <SkeletonBlock rounded="md" className="h-4 w-1/3" />
                      <SkeletonBlock rounded="md" className="h-3 w-1/4" />
                      <SkeletonBlock rounded="md" className="h-4 w-1/2" />
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <SkeletonBlock rounded="full" className="h-6 w-16" />
                      <SkeletonBlock rounded="md" className="h-4 w-12" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : bookings.length > 0 ? (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const canCancel = ["pending", "confirmed"].includes((booking.status || "").toLowerCase());
                const formattedDate = new Date(booking.booking_date).toLocaleDateString(undefined, {
                  weekday: "short",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                });

                return (
                  <article key={booking.booking_id} className="rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 p-5 transition">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5 flex-1 min-w-[240px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <i className="fa-regular fa-calendar text-primary text-sm" />
                            {formattedDate}
                          </p>
                          <span className="text-slate-400 font-normal">at</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <i className="fa-regular fa-clock text-slate-400 text-xs" />
                            {booking.time_slot}
                          </span>
                        </div>

                        {booking.service_name && (
                          <p className="text-sm font-semibold text-slate-800">{booking.service_name}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span>Booking ID: <strong className="text-slate-700">{booking.booking_id}</strong></span>
                          <span>•</span>
                          <span>Service ID: <strong className="text-slate-700">{booking.service_id}</strong></span>
                        </div>

                        {booking.notes && (
                          <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-600">
                            <strong className="text-slate-700">Notes / Details:</strong> {booking.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2.5">
                        <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${getBookingStatusBadge(booking.status)}`}>
                          {booking.status || "Pending"}
                        </span>
                        <p className="text-lg font-bold text-slate-900">${Number(booking.price || 0).toFixed(2)}</p>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancel(booking.booking_id)}
                            disabled={cancellingId === booking.booking_id}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline disabled:opacity-50 transition"
                          >
                            {cancellingId === booking.booking_id ? (
                              <>
                                <i className="fa-solid fa-circle-notch animate-spin text-[10px]" />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <i className="fa-solid fa-xmark text-[11px]" />
                                Cancel Appointment
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 text-2xl mb-3">
                <i className="fa-regular fa-calendar-xmark" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Bookings Yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                You haven&apos;t scheduled any service appointments. Explore professional services in our marketplace.
              </p>
              <Link
                href="/services"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-dark-bg hover:opacity-90 transition"
              >
                <i className="fa-solid fa-magnifying-glass" />
                Browse Services
              </Link>
            </div>
          )}
        </article>
      </AccountPageShell>
    </RequireAuth>
  );
}

export default function BookingsListPage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell
          title="Service Bookings"
          subtitle="View, track, and manage your booked professional service appointments."
        >
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
                <div className="flex justify-between items-center">
                  <SkeletonBlock rounded="md" className="h-4 w-40" />
                  <SkeletonBlock rounded="full" className="h-6 w-20" />
                </div>
                <SkeletonBlock rounded="md" className="h-3 w-56" />
              </div>
            ))}
          </div>
        </AccountPageShell>
      }
    >
      <BookingsListPageContent />
    </Suspense>
  );
}

