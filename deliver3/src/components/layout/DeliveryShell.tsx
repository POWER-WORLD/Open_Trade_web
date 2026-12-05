"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";

import AppShell from "@/components/layout/AppShell";
import type { NotificationRailItem } from "@/components/layout/NotificationRail";
import type { StatusSummaryItem } from "@/components/layout/StatusSummary";
import { isDeliveryActiveStatus } from "@/constants/delivery";
import { deliveryNavigation } from "@/constants/navigation";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { normalizeCategories, normalizeSubcategories } from "@/lib/taxonomy";
import { useAuthStore } from "@/store/authStore";
import { useDeliveryStore } from "@/store/deliveryStore";

export default function DeliveryShell({ children }: { children: ReactNode }) {
  const { token, ready } = useDeliverySession();
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const orders = useDeliveryStore((state) => state.orders);
  const notifications = useDeliveryStore((state) => state.notifications);
  const fetchNotifications = useDeliveryStore((state) => state.fetchNotifications);

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void hydrateSession(token);
    void fetchNotifications(token);
  }, [fetchNotifications, hydrateSession, ready, token]);

  const { summary, activeCount } = useMemo(() => {
    let active = 0;
    let highPriority = 0;
    let delayedOrFailed = 0;

    for (const order of orders) {
      const isActive = isDeliveryActiveStatus(order.status);
      if (isActive) active += 1;
      if (order.priority === "high" || order.priority === "urgent") highPriority += 1;
      if (!isActive && order.status !== "delivered") delayedOrFailed += 1;
    }

    const items: StatusSummaryItem[] = [
      { label: "Active Deliveries", value: active, tone: "info" },
      { label: "High Priority Loads", value: highPriority, tone: "warning" },
      { label: "Delayed / Failed", value: delayedOrFailed, tone: "danger" },
    ];

    return { summary: items, activeCount: active };
  }, [orders]);

  const notificationItems: NotificationRailItem[] = useMemo(
    () =>
      notifications.map((item) => ({
        id: item.id,
        categories: normalizeCategories(item.categories),
        subcategories: normalizeSubcategories(item.subcategories),
        title: item.title,
        location: item.body,
        time: item.createdAt,
      })),
    [notifications]
  );

  return (
    <AppShell
      role="delivery-agent"
      navItems={deliveryNavigation}
      summary={summary}
      activeCount={activeCount}
      activeLabel="active deliveries"
      notificationTitle="Delivery Alerts"
      notificationItems={notificationItems}
    >
      {children}
    </AppShell>
  );
}

