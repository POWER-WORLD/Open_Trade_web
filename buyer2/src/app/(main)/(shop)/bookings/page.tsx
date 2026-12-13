"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CompletionOtpHighlight } from "@/components/notifications/CompletionOtpHighlight";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { getToken } from "@/services/auth";
import { connectSocket, onSocketEvent } from "@/services/socketClient";
import type { BuyerBooking } from "@/types/account";
import { AppIcon } from "@/components/ui/AppIcon";
import { Pagination } from "@/components/shared/Pagination";
import { formatMoney } from "@/utils/formatters";
import { extractCompletionOtpDetails, normalizeNotificationRecord } from "@/utils/notificationHelper";

function getBookingStatusMeta(status?: string): { label: string; badgeClass: string; step: number } {
  const normalized = (status || "pending").toLowerCase();
  switch (normalized) {
    case "confirmed":
      return { label: "Confirmed", badgeClass: "border-blue-200 bg-blue-50 text-blue-700", step: 1 };
    case "executor_assigned":
      return { label: "Executor Assigned", badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700", step: 2 };
    case "in_progress":
      return { label: "In Progress", badgeClass: "border-amber-200 bg-amber-50 text-amber-800", step: 3 };
    case "paused":
      return { label: "Paused", badgeClass: "border-orange-200 bg-orange-50 text-orange-700", step: 3 };
    case "completed":
      return { label: "Completed", badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700", step: 4 };
    case "cancelled":
      return { label: "Cancelled", badgeClass: "border-rose-200 bg-rose-50 text-rose-700", step: -1 };
    case "failed":
      return { label: "Failed", badgeClass: "border-rose-200 bg-rose-50 text-rose-700", step: -1 };
    case "pending":
    default:
      return { label: "Pending", badgeClass: "border-amber-200 bg-amber-50 text-amber-700", step: 0 };
  }
}

const BOOKING_PROGRESS_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "executor_assigned", label: "Assigned" },
  { key: "in_progress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

// ─── Memoized Booking Item Row ───────────────────────────────────────────────
interface BookingItemRowProps {
  booking: BuyerBooking;
  isHighlighted?: boolean;
  isCancelling: boolean;
  isConfirmingCancel: boolean;
  onRequestCancel: (bookingId: string) => void;
  onDismissCancel: () => void;
  onConfirmCancel: (bookingId: string) => void;
}

const BookingItemRow = React.memo(function BookingItemRow({
  booking,
  isHighlighted = false,
  isCancelling,
  isConfirmingCancel,
  onRequestCancel,
  onDismissCancel,
  onConfirmCancel,
}: BookingItemRowProps) {
  const normalizedStatus = (booking.status || "pending").toLowerCase();
  const statusMeta = getBookingStatusMeta(normalizedStatus);
  const canCancel = ["pending", "confirmed"].includes(normalizedStatus);
  const isTerminal = ["completed", "cancelled", "failed"].includes(normalizedStatus);
  const activeServiceOtp = !isTerminal ? booking.service_otp || null : null;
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
    <article
      className={`rounded-2xl border bg-white p-5 shadow-2xs transition hover:shadow-xs ${
        isHighlighted
          ? "border-amber-400 ring-2 ring-amber-400/30"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              {booking.service_name || "Service Booking"}
            </h3>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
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

          {booking.executor_name && (
            <p className="text-xs font-medium text-slate-600">
              Assigned Executive: <strong className="text-slate-900">{booking.executor_name}</strong>
              {booking.executor_phone ? ` · ${booking.executor_phone}` : ""}
            </p>
          )}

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

      {statusMeta.step >= 0 && (
        <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
          {BOOKING_PROGRESS_STEPS.map((step, idx) => {
            const done = idx < statusMeta.step;
            const active = idx === statusMeta.step;
            return (
              <div key={step.key} className="flex flex-1 items-center min-w-[60px]">
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold ${
                      done
                        ? "bg-emerald-500 text-white"
                        : active
                        ? "bg-primary text-white ring-2 ring-primary/20"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    {done ? <AppIcon name="check" className="text-[8px]" /> : idx + 1}
                  </span>
                  <span
                    className={`whitespace-nowrap text-[10px] font-semibold ${
                      done ? "text-emerald-700" : active ? "text-primary font-bold" : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {idx < BOOKING_PROGRESS_STEPS.length - 1 && (
                  <div
                    className={`mx-1.5 h-0.5 flex-1 rounded-full ${
                      idx < statusMeta.step ? "bg-emerald-400" : "bg-slate-200"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeServiceOtp && (
        <div className="mt-4">
          <CompletionOtpHighlight
            otpCode={activeServiceOtp}
            otpKind="service_otp"
            bookingId={booking.booking_id}
            serviceName={booking.service_name || undefined}
            agentName={booking.executor_name || undefined}
            agentPhone={booking.executor_phone || undefined}
            expiresAt={booking.service_otp_expires_at || undefined}
            compact
          />
        </div>
      )}
    </article>
  );
});

function BookingsListPageContent() {
  const searchParams = useSearchParams();
  const isPlaced = searchParams?.get("placed") === "1";
  const highlightedBookingId = (searchParams?.get("booking_id") || "").trim().toLowerCase();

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

  // Real-time booking status & Service Completion OTP updates via WebSocket
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const socket = connectSocket(token);
    if (!socket) return;

    const unsubBooking = onSocketEvent<{
      booking_id: string;
      status: string;
      completion_status?: string;
      payment_status?: string;
      executor_name?: string | null;
    }>("booking:status_updated", (data) => {
      const targetId = String(data.booking_id || "").toLowerCase();
      if (!targetId) return;
      const nextStatus = String(data.status || "").toLowerCase();
      const isTerminal = ["completed", "cancelled", "failed"].includes(nextStatus);

      setBookings((prev) =>
        prev.map((booking) =>
          String(booking.booking_id || "").toLowerCase() === targetId
            ? {
                ...booking,
                status: data.status,
                completion_status: data.completion_status || booking.completion_status,
                payment_status: data.payment_status || booking.payment_status,
                executor_name: data.executor_name || booking.executor_name,
                service_otp: isTerminal ? null : booking.service_otp,
              }
            : booking,
        ),
      );
    });

    const unsubNotif = onSocketEvent<unknown>("notifications:new", (rawPayload) => {
      const payloadObj =
        rawPayload && typeof rawPayload === "object" ? (rawPayload as Record<string, unknown>) : {};
      const notif = normalizeNotificationRecord(payloadObj.notification ?? rawPayload);
      const otp = extractCompletionOtpDetails(notif);
      if (!otp.isOtp || !otp.isActive || otp.otpKind !== "service_otp" || !otp.bookingId) {
        return;
      }

      const targetBookingId = otp.bookingId.toLowerCase();
      setBookings((prev) =>
        prev.map((booking) =>
          String(booking.booking_id || "").toLowerCase() === targetBookingId
            ? {
                ...booking,
                service_otp: otp.otpCode,
                service_otp_expires_at: otp.expiresAt || null,
                executor_name: otp.agentName || booking.executor_name || null,
                executor_phone: otp.agentPhone || booking.executor_phone || null,
              }
            : booking,
        ),
      );
    });

    return () => {
      unsubBooking();
      unsubNotif();
    };
  }, []);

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
                    isHighlighted={
                      Boolean(highlightedBookingId) &&
                      booking.booking_id.toLowerCase() === highlightedBookingId
                    }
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
