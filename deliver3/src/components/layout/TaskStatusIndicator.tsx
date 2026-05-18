"use client";

import { Activity } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import { isDeliveryActiveStatus } from "@/constants/delivery";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function TaskStatusIndicator({ role }: { role: OpsRole }) {
  const deliveryOrders = useDeliveryStore((state) => state.orders);
  const serviceBookings = useServiceExecutionStore((state) => state.bookings);
  const activeCount =
    role === "delivery-agent"
      ? deliveryOrders.filter((order) => isDeliveryActiveStatus(order.status)).length
      : serviceBookings.filter((booking) => !["completed", "cancelled", "rejected", "failed"].includes(booking.status)).length;
  const label = role === "delivery-agent" ? "active deliveries" : "active services";

  return (
    <div className="hidden items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] px-4 py-2 text-xs font-semibold text-slate-200 sm:flex">
      <Activity className="h-4 w-4 text-[color:var(--color-brand)]" />
      {activeCount} {label}
    </div>
  );
}
