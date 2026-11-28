"use client";

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";

import { WorkSessionCard } from "@/components/service-execution/WorkSessionCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorWorkSessionsPage() {
  const { ready } = useServiceExecutorSession();
  const { bookings, fetchBookings } = useServiceExecutionStore(
    useShallow((state) => ({
      bookings: state.bookings,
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

  const activeSessions = useMemo(
    () =>
      bookings.filter(
        (booking) =>
          booking.workSession?.isActive ||
          ["accepted", "on_the_way", "reached_location", "service_started", "in_progress", "paused"].includes(booking.status)
      ),
    [bookings]
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Work Sessions"
        description="Track active session timing, pauses, resumes, and completion states."
        action={<Button onClick={() => void fetchBookings({ force: true })}>Refresh</Button>}
      />

      {activeSessions.length === 0 ? (
        <EmptyState
          title="No active work sessions"
          description="A work session will appear here once a service is accepted or started."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {activeSessions.map((booking) => (
            <WorkSessionCard key={booking.bookingId} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}