"use client";

import { useEffect } from "react";

import { DeliveryDashboardStats } from "@/components/delivery/DeliveryDashboardStats";
import { DeliveryAssignmentCard } from "@/components/delivery/DeliveryAssignmentCard";
import { DeliveryProgressWidget } from "@/components/delivery/DeliveryProgressWidget";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliverySocket } from "@/hooks/useDeliverySocket";

export default function DeliveryDashboardPage() {
  const { token, ready } = useDeliverySession();
  const { dashboard, orders, fetchDashboard, fetchNotifications } = useDeliveryStore();

  useDeliverySocket(ready);

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void fetchDashboard(token);
    void fetchNotifications(token);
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
        action={<Button>Start delivery shift</Button>}
      />

      <DeliveryDashboardStats stats={stats} />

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
