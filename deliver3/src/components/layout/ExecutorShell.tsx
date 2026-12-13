"use client";

import type { ReactNode } from "react";
import { useCallback, useMemo } from "react";

import type { NotificationRailItem } from "@/components/layout/NotificationRail";
import type { StatusSummaryItem } from "@/components/layout/StatusSummary";
import WorkforcePortalShell from "@/components/layout/WorkforcePortalShell";
import { executorNavigation } from "@/constants/navigation";
import { normalizeCategories, normalizeSubcategories } from "@/lib/taxonomy";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

const CLOSED_BOOKING_STATUSES = new Set(["completed", "cancelled", "rejected", "failed"]);
const PAUSED_OR_FAILED_STATUSES = new Set(["cancelled", "rejected", "failed", "rescheduled"]);

export default function ExecutorShell({ children }: { children: ReactNode }) {
  const bookings = useServiceExecutionStore((state) => state.bookings);
  const serviceNotifications = useServiceExecutionStore((state) => state.notifications);
  const fetchNotifications = useServiceExecutionStore((state) => state.fetchNotifications);

  const handleAuthenticated = useCallback(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const { summary, activeCount } = useMemo(() => {
    let active = 0;
    let highPriority = 0;
    let pausedOrFailed = 0;

    for (const booking of bookings) {
      if (!CLOSED_BOOKING_STATUSES.has(booking.status)) active += 1;
      if (booking.priority === "high" || booking.priority === "urgent") highPriority += 1;
      if (PAUSED_OR_FAILED_STATUSES.has(booking.status)) pausedOrFailed += 1;
    }

    const items: StatusSummaryItem[] = [
      { label: "Active Services", value: active, tone: "info" },
      { label: "High Priority Jobs", value: highPriority, tone: "warning" },
      { label: "Paused / Failed", value: pausedOrFailed, tone: "danger" },
    ];

    return { summary: items, activeCount: active };
  }, [bookings]);

  const notificationItems: NotificationRailItem[] = useMemo(() => {
    return serviceNotifications
      .filter((item) => !item.role || item.role === "service-executor")
      .map((item) => ({
        id: item.id,
        categories: normalizeCategories(item.categories),
        subcategories: normalizeSubcategories(item.subcategories),
        title: item.title,
        location: item.body,
        time: item.createdAt,
      }));
  }, [serviceNotifications]);

  return (
    <WorkforcePortalShell
      role="service-executor"
      navItems={executorNavigation}
      summary={summary}
      activeCount={activeCount}
      activeLabel="active services"
      notificationTitle="Service Alerts"
      notificationItems={notificationItems}
      onAuthenticated={handleAuthenticated}
    >
      {children}
    </WorkforcePortalShell>
  );
}

