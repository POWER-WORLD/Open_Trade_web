"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";

import { WorkforceNotificationsView } from "@/components/workforce/WorkforceNotificationsView";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

export default function DeliveryNotificationsPage() {
  const { token, ready } = useDeliverySession();
  const { notifications, fetchNotifications } = useDeliveryStore(
    useShallow((state) => ({
      notifications: state.notifications,
      fetchNotifications: state.fetchNotifications,
    }))
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchNotifications(token, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchNotifications, ready, token]);

  return (
    <WorkforceNotificationsView
      description="Delivery alerts and admin updates."
      emptyDescription="Dispatch updates will appear here."
      items={notifications}
    />
  );
}
