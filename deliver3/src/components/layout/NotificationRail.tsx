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
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Notifications</p>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        </div>
        <Badge tone="info">{items.length} new</Badge>
      </div>
      <Divider className="border-slate-200" />
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all duration-200 hover:border-slate-300">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <ShieldCheck className="h-4 w-4 text-slate-900" />
              <span>{item.category}</span>
            </div>
            <p className="mt-2 text-sm font-bold text-slate-900">{item.title}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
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
