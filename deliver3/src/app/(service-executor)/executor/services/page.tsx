"use client";

import { useEffect } from "react";

import { ServiceAssignmentCard } from "@/components/service-execution/ServiceAssignmentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorServicesPage() {
  const { ready } = useServiceExecutorSession();
  const { bookings, fetchBookings } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready) {
      return;
    }

    void fetchBookings();
  }, [fetchBookings, ready]);

  const activeBookings = bookings.filter((booking) => !["completed", "cancelled", "rejected", "failed"].includes(booking.status));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Assigned Services"
        description="Review active service bookings, routing, and execution status."
        action={<Button onClick={() => void fetchBookings()}>Refresh</Button>}
      />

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