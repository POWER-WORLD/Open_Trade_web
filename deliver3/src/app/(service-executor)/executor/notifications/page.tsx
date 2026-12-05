"use client";

import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatTime } from "@/lib/utils";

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

  const items = notifications;

  return (
    <div className="space-y-6">
      <SectionHeader title="Notifications" description="Service alerts and admin updates." />
      {items.length === 0 ? (
        <EmptyState title="No notifications" description="Service alerts will appear here when dispatch sends them." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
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
