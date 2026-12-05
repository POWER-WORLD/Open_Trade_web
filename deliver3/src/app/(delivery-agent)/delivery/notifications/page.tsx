"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatTime } from "@/lib/utils";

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
    <div className="space-y-6">
      <SectionHeader title="Notifications" description="Delivery alerts and admin updates." />
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Dispatch updates will appear here." />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <Card key={item.id} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                  {formatTaxonomyList(item.categories, "General")}
                  {item.subcategories?.length ? ` · ${formatTaxonomyList(item.subcategories)}` : ""}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-600">{item.body}</p>
              </div>
              <span className="text-xs text-slate-500">{formatTime(item.createdAt)}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
