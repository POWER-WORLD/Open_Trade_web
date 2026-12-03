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
import { formatMoney } from "@/utils/formatters";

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
  isConfirmingCancel: boolean;
  onRequestCancel: (bookingId: string) => void;
  onDismissCancel: () => void;
  onConfirmCancel: (bookingId: string) => void;
}

const BookingItemRow = React.memo(function BookingItemRow({
  booking,
  isCancelling,
  isConfirmingCancel,
  onRequestCancel,
  onDismissCancel,
  onConfirmCancel,
}: BookingItemRowProps) {
  const canCancel = ["pending", "confirmed"].includes((booking.status || "").toLowerCase());
  const currency = (booking as BuyerBooking & { currency?: string }).currency || "INR";

  const formattedDate = useMemo(() => {
    return new Date(booking.booking_date).toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }, [booking.booking_date]);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-300 hover:shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              {booking.service_name || "Service Booking"}
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${getBookingStatusBadge(
                booking.status,
              )}`}
            >
              {booking.status || "Pending"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <AppIcon name="calendar" className="text-primary text-xs" aria-hidden="true" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AppIcon name="clock" className="text-slate-400 text-xs" aria-hidden="true" />
              {booking.time_slot}
            </span>
            <span className="text-slate-400">#{booking.booking_id.slice(0, 8).toUpperCase()}</span>
          </div>

          {booking.notes && (
            <p className="line-clamp-1 pt-0.5 text-xs text-slate-500">
              {booking.notes}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <p className="text-lg font-bold text-slate-900">{formatMoney(booking.price ?? 0, currency)}</p>
          {canCancel && !isConfirmingCancel && (
            <button
              type="button"
              onClick={() => onRequestCancel(booking.booking_id)}
              disabled={isCancelling}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50 transition"
            >
              <AppIcon name="xmark" className="text-[11px]" aria-hidden="true" />
              Cancel Appointment
            </button>
          )}
          {canCancel && isConfirmingCancel && (
            <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5">
              <span className="text-[11px] font-semibold text-rose-800">Cancel booking?</span>
              <button
                type="button"
                onClick={() => onConfirmCancel(booking.booking_id)}
                disabled={isCancelling}
                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition"
              >
                {isCancelling ? "Cancelling..." : "Yes, Cancel"}
              </button>
              <button
                type="button"
                onClick={onDismissCancel}
                disabled={isCancelling}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Keep
              </button>
            </div>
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
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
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
    setCancellingId(booking_id);
    setError("");
    setSuccess("");
    try {
      await buyerApi.cancelBooking(booking_id);
      setConfirmCancelId(null);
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
                    isConfirmingCancel={confirmCancelId === booking.booking_id}
                    onRequestCancel={setConfirmCancelId}
                    onDismissCancel={() => setConfirmCancelId(null)}
                    onConfirmCancel={handleCancel}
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
