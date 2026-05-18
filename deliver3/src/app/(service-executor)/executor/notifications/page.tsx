"use client";

import { useEffect } from "react";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorNotificationsPage() {
  const { ready } = useServiceExecutorSession();
  const { notifications, fetchNotifications } = useServiceExecutionStore();

  useEffect(() => {
    if (!ready) {
      return;
    }

    void fetchNotifications();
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
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{item.category}</p>
                <p className="mt-2 text-sm font-semibold text-slate-100">{item.title}</p>
                <p className="mt-1 text-xs text-slate-400">{item.body}</p>
              </div>
              <span className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleTimeString()}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
