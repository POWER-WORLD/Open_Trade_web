"use client";

import { useEffect } from "react";

import { WorkSessionCard } from "@/components/service-execution/WorkSessionCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorWorkSessionsPage() {
  const { ready } = useServiceExecutorSession();
  const { bookings, fetchBookings } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready) {
      return;
    }

    void fetchBookings();
  }, [fetchBookings, ready]);

  const activeSessions = bookings.filter((booking) => booking.workSession.isActive || ["accepted", "on_the_way", "reached_location", "service_started", "in_progress", "paused"].includes(booking.status));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Work Sessions"
        description="Track active session timing, pauses, resumes, and completion states."
        action={<Button onClick={() => void fetchBookings()}>Refresh</Button>}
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