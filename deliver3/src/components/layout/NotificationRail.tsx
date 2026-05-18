"use client";

import { Clock, ShieldCheck } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Divider } from "@/components/ui/Divider";
import { formatTime } from "@/lib/utils";
import { notifications } from "@/features/notifications/data";

export default function NotificationRail({ role }: { role: OpsRole }) {
  const deliveryNotifications = useDeliveryStore((state) => state.notifications);
  const serviceNotifications = useServiceExecutionStore((state) => state.notifications);
  const title = role === "delivery-agent" ? "Delivery Alerts" : "Service Alerts";
  const items =
    role === "delivery-agent"
      ? deliveryNotifications.map((item) => ({
          id: item.id,
          category: item.category,
          title: item.title,
          location: item.body,
          time: item.createdAt
        }))
      : serviceNotifications.length > 0
      ? serviceNotifications.filter((item) => item.role === role).map((item) => ({
          id: item.id,
          category: item.category,
          title: item.title,
          location: item.body,
          time: item.createdAt
        }))
      : notifications.filter((item) => item.role === role).map((item) => ({
          id: item.id,
          category: item.category,
          title: item.title,
          location: item.location,
          time: item.time
        }));

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Notifications</p>
          <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
        </div>
        <Badge tone="info">{items.length} new</Badge>
      </div>
      <Divider />
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-[var(--radius-md)] bg-[color:var(--color-ops-800)]/70 p-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4" />
              <span>{item.category}</span>
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-100">{item.title}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5" />
                <span>{item.location}</span>
              </div>
              <span>{formatTime(item.time)}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
