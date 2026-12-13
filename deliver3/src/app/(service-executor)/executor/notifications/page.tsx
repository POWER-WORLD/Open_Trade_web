"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";

import { WorkforceNotificationsView } from "@/components/workforce/WorkforceNotificationsView";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorNotificationsPage() {
  const { ready } = useServiceExecutorSession();
  const { notifications, fetchNotifications } = useServiceExecutionStore(
    useShallow((state) => ({
      notifications: state.notifications,
      fetchNotifications: state.fetchNotifications,
    }))
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    const controller = new AbortController();
    void fetchNotifications({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchNotifications, ready]);

  return (
    <WorkforceNotificationsView
      description="Service alerts and admin updates."
      emptyDescription="Service alerts will appear here when dispatch sends them."
      items={notifications}
    />
  );
}
