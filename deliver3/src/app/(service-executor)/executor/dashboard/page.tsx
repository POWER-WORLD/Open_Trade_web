"use client";

import { useEffect } from "react";

import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { ServiceDashboardStats } from "@/components/service-execution/ServiceDashboardStats";
import { ServiceAssignmentCard } from "@/components/service-execution/ServiceAssignmentCard";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorDashboardPage() {
  const { token, ready } = useServiceExecutorSession();
  const { dashboard, bookings, performance, fetchDashboard, fetchNotifications, fetchPerformance } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready || !token) {
      return;
    }

    void fetchDashboard();
    void fetchNotifications();
    void fetchPerformance();
  }, [fetchDashboard, fetchNotifications, fetchPerformance, ready, token]);

  const stats = dashboard ?? {
    todayBookings: 0,
    pendingBookings: 0,
    activeServices: 0,
    completedServices: 0,
    earningsToday: 0,
    customerRating: 0,
    completionRate: 0,
    averageCompletionMinutes: 0
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service Executor Dashboard"
        description="Track active services, work sessions, and completion proof for field execution."
        action={<Button>Begin service shift</Button>}
      />

      <ServiceDashboardStats stats={stats} performance={performance} />

      <SectionHeader title="Assigned service queue" description="Bookings currently assigned to you." />
      {bookings.length === 0 ? (
        <EmptyState
          title="No service bookings yet"
          description="Assigned bookings will appear here once dispatch routes them to your account."
          action={<Button onClick={() => { void fetchDashboard(); void fetchNotifications(); void fetchPerformance(); }}>Refresh dashboard</Button>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {bookings.map((booking) => (
            <ServiceAssignmentCard key={booking.bookingId} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}
