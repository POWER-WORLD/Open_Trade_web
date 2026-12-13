"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";

import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { ServiceDashboardStats } from "@/components/service-execution/ServiceDashboardStats";
import { ServiceAssignmentCard } from "@/components/service-execution/ServiceAssignmentCard";
import { ROUTES } from "@/constants/routes";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorDashboardPage() {
  const { token, ready } = useServiceExecutorSession();
  const { dashboard, bookings, performance, error, fetchDashboard, fetchNotifications, fetchPerformance } =
    useServiceExecutionStore(
      useShallow((state) => ({
        dashboard: state.dashboard,
        bookings: state.bookings,
        performance: state.performance,
        error: state.error,
        fetchDashboard: state.fetchDashboard,
        fetchNotifications: state.fetchNotifications,
        fetchPerformance: state.fetchPerformance,
      }))
    );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }

    const controller = new AbortController();
    void fetchDashboard({ signal: controller.signal });
    void fetchNotifications({ signal: controller.signal });
    void fetchPerformance({ signal: controller.signal });
    return () => controller.abort();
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
        action={
          <Link
            href={ROUTES.executor.services}
            className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xs transition hover:brightness-105"
          >
            View Assigned Services
          </Link>
        }
      />

      <ServiceDashboardStats stats={stats} performance={performance} />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      <SectionHeader title="Assigned service queue" description="Bookings currently assigned to you." />
      {bookings.length === 0 ? (
        <EmptyState
          title="No service bookings yet"
          description="Assigned bookings will appear here once dispatch routes them to your account."
          action={
            <Button
              onClick={() => {
                void fetchDashboard({ force: true });
                void fetchNotifications({ force: true });
                void fetchPerformance({ force: true });
              }}
            >
              Refresh dashboard
            </Button>
          }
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
