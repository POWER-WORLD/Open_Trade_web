"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import type { BuyerBooking } from "@/types/account";
import { AppIcon } from "@/components/ui/AppIcon";
import { Pagination } from "@/components/shared/Pagination";

function getBookingStatusBadge(status?: string): string {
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

// ─── Memoized Booking Item Row ───────────────────────────────────────────────
interface BookingItemRowProps {
  booking: BuyerBooking;
  isCancelling: boolean;
  onCancel: (bookingId: string) => void;
}

const BookingItemRow = React.memo(function BookingItemRow({
  booking,
  isCancelling,
  onCancel,
}: BookingItemRowProps) {
  const canCancel = ["pending", "confirmed"].includes((booking.status || "").toLowerCase());

  const formattedDate = useMemo(() => {
    return new Date(booking.booking_date).toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }, [booking.booking_date]);

  const handleCancelClick = useCallback(() => {
    onCancel(booking.booking_id);
  }, [booking.booking_id, onCancel]);

  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 p-5 transition">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AppIcon name="calendar" className="text-primary text-sm" />
              {formattedDate}
            </p>
            <span className="text-slate-400 font-normal">at</span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <AppIcon name="clock" className="text-slate-400 text-xs" />
              {booking.time_slot}
            </span>
          </div>

          {booking.service_name && (
            <p className="text-sm font-semibold text-slate-800">{booking.service_name}</p>
          )}
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Booking ID: <strong className="text-slate-700">{booking.booking_id}</strong>
            </span>
            <span>•</span>
            <span>
              Service ID: <strong className="text-slate-700">{booking.service_id}</strong>
            </span>
          </div>

          {booking.notes && (
            <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-600">
              <strong className="text-slate-700">Notes / Details:</strong> {booking.notes}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2.5">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${getBookingStatusBadge(
              booking.status,
            )}`}
          >
            {booking.status || "Pending"}
          </span>
          <p className="text-lg font-bold text-slate-900">${Number(booking.price || 0).toFixed(2)}</p>
          {canCancel && (
            <button
              type="button"
              onClick={handleCancelClick}
              disabled={isCancelling}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline disabled:opacity-50 transition"
            >
              {isCancelling ? (
                <>
                  <AppIcon name="circle-notch" className="animate-spin text-[10px]" />
                  Cancelling...
                </>
              ) : (
                <>
                  <AppIcon name="xmark" className="text-[11px]" />
                  Cancel Appointment
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});

function BookingsListPageContent() {
  const searchParams = useSearchParams();
  const isPlaced = searchParams?.get("placed") === "1";

  const [bookings, setBookings] = useState<BuyerBooking[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError("");

    async function fetchBookings() {
      try {
        const response = await buyerApi.getBookings({ signal: controller.signal });
        if (!controller.signal.aborted && isMounted) {
          setBookings(response?.data?.items ?? []);
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          const message =
            requestError instanceof Error ? requestError.message : "Unable to load bookings.";
          setError(message);
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchBookings();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [refreshTrigger]);

  const handleCancel = useCallback(async (booking_id: string) => {
    if (!window.confirm("Are you sure you want to cancel this booking appointment?")) return;
    setCancellingId(booking_id);
    setError("");
    setSuccess("");
    try {
      await buyerApi.cancelBooking(booking_id);
      setSuccess("Booking appointment cancelled successfully.");
      setRefreshTrigger((prev) => prev + 1);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to cancel booking appointment.";
      setError(message);
    } finally {
      setCancellingId(null);
    }
  }, []);

  const PAGE_SIZE = 20;
  const totalPages = Math.max(1, Math.ceil(bookings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBookings = useMemo(
    () => bookings.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [bookings, safePage],
  );

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Bookings"
        subtitle="Manage your upcoming and past service appointments."
      >
        {isPlaced && (
          <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-emerald-800 shadow-sm flex items-start gap-3">
            <AppIcon name="circle-check" className="text-emerald-600 text-lg mt-0.5" />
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
            <div className="h-64 sm:h-72 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
          ) : bookings.length > 0 ? (
            <>
              <div className="space-y-4">
                {paginatedBookings.map((booking) => (
                  <BookingItemRow
                    key={booking.booking_id}
                    booking={booking}
                    isCancelling={cancellingId === booking.booking_id}
                    onCancel={handleCancel}
                  />
                ))}
              </div>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                className="mt-4"
              />
            </>
          ) : (
            <div className="text-center py-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 text-2xl mb-3">
                <AppIcon name="calendar-xmark" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Bookings Yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                You haven&apos;t scheduled any service appointments. Explore professional services in our marketplace.
              </p>
              <Link
                href="/services"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-105 shadow-xs transition"
              >
                <AppIcon name="magnifying-glass" />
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
          <div className="h-72 sm:h-80 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
        </AccountPageShell>
      }
    >
      <BookingsListPageContent />
    </Suspense>
  );
}
