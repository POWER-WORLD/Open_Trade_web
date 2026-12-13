"use client";

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { ServiceAssignmentCard } from "@/components/service-execution/ServiceAssignmentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { SERVICE_CLOSED_STATUSES } from "@/constants/serviceExecution";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorServicesPage() {
  const { ready } = useServiceExecutorSession();
  const { bookings, error, fetchBookings } = useServiceExecutionStore(
    useShallow((state) => ({
      bookings: state.bookings,
      error: state.error,
      fetchBookings: state.fetchBookings,
    }))
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    const controller = new AbortController();
    void fetchBookings({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchBookings, ready]);

  const activeBookings = useMemo(
    () => bookings.filter((booking) => !SERVICE_CLOSED_STATUSES.includes(booking.status)),
    [bookings]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Assigned Services"
        description="Review active service bookings, routing, and execution status."
        action={<Button onClick={() => void fetchBookings({ force: true })}>Refresh</Button>}
      />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      {activeBookings.length === 0 ? (
        <EmptyState
          title="No active services"
          description="Service assignments will appear here once dispatch routes them to your account."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {activeBookings.map((booking) => (
            <ServiceAssignmentCard key={booking.bookingId} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}