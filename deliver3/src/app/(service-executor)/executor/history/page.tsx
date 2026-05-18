"use client";

import { useEffect } from "react";

import { ServiceHistoryTable } from "@/components/service-execution/ServiceHistoryTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorHistoryPage() {
  const { ready } = useServiceExecutorSession();
  const { bookings, fetchBookings } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready) {
      return;
    }

    void fetchBookings();
  }, [fetchBookings, ready]);

  const history = bookings.filter((booking) => ["completed", "cancelled", "rejected", "failed", "rescheduled"].includes(booking.status));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service History"
        description="Completed, failed, and rescheduled services are tracked here for review."
        action={<Button onClick={() => void fetchBookings()}>Refresh</Button>}
      />

      {history.length === 0 ? (
        <EmptyState
          title="No completed services yet"
          description="Once you finish bookings, your service history will populate here."
        />
      ) : (
        <ServiceHistoryTable bookings={history} />
      )}
    </div>
  );
}
