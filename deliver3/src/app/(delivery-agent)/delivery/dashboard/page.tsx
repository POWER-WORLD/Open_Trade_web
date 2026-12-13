"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";

import { DeliveryDashboardStats } from "@/components/delivery/DeliveryDashboardStats";
import { DeliveryAssignmentCard } from "@/components/delivery/DeliveryAssignmentCard";
import { DeliveryProgressWidget } from "@/components/delivery/DeliveryProgressWidget";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ROUTES } from "@/constants/routes";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliverySocket } from "@/hooks/useDeliverySocket";

export default function DeliveryDashboardPage() {
  const { token, ready } = useDeliverySession();
  const { dashboard, orders, error, fetchDashboard, fetchNotifications } = useDeliveryStore(
    useShallow((state) => ({
      dashboard: state.dashboard,
      orders: state.orders,
      error: state.error,
      fetchDashboard: state.fetchDashboard,
      fetchNotifications: state.fetchNotifications,
    }))
  );

  useDeliverySocket(ready);

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchDashboard(token, { signal: controller.signal });
    void fetchNotifications(token, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchDashboard, fetchNotifications, ready, token]);

  const stats = dashboard ?? {
    todayDeliveries: 0,
    pendingDeliveries: 0,
    completedDeliveries: 0,
    activeDeliveries: 0,
    codPending: 0,
    earningsToday: 0,
    customerRating: 0,
    performanceScore: 0
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Delivery Agent Dashboard"
        description="Operational control for active deliveries, COD collections, and proof uploads."
        action={
          <Link
            href={ROUTES.delivery.orders}
            className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-xs transition hover:brightness-105"
          >
            View Active Deliveries
          </Link>
        }
      />

      <DeliveryDashboardStats stats={stats} />

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      {orders.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <DeliveryProgressWidget order={orders[0]} />
          <DeliveryAssignmentCard order={orders[0]} />
        </div>
      ) : null}

      <SectionHeader title="Active delivery queue" description="Orders currently assigned to you." />
      {orders.length === 0 ? (
        <EmptyState
          title="No delivery tasks yet"
          description="Assigned deliveries will appear here once the dispatch team routes them."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {orders.map((order) => (
            <DeliveryAssignmentCard key={order.order_id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
