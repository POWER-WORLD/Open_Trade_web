"use client";

import { useEffect } from "react";
import { DollarSign, MapPinned, ShieldCheck, Timer, Truck } from "lucide-react";

import { DeliveryStatsCard } from "@/components/delivery/DeliveryStatsCard";
import { DeliveryTaskCard } from "@/components/delivery/DeliveryTaskCard";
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
        title="Delivery Dashboard"
        description="Operational control for today's deliveries, COD collections, and proof uploads."
        action={<Button>Start shift</Button>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <DeliveryStatsCard
          label="Today deliveries"
          value={String(stats.todayDeliveries)}
          helper={`${stats.pendingDeliveries} pending`}
          icon={<Truck className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="COD pending"
          value={stats.codPending.toFixed(2)}
          helper="Collections outstanding"
          icon={<DollarSign className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Performance"
          value={`${stats.performanceScore}%`}
          helper={`${stats.customerRating.toFixed(1)} rating`}
          icon={<ShieldCheck className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <DeliveryProgressWidget order={orders[0] ?? null} />
        <DeliveryStatsCard
          label="Active deliveries"
          value={String(stats.activeDeliveries)}
          helper={`${stats.completedDeliveries} completed`}
          icon={<MapPinned className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DeliveryStatsCard
          label="Earnings"
          value={stats.earningsToday.toFixed(2)}
          helper="Today's earnings"
          icon={<DollarSign className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Next ETA"
          value={orders[0]?.etaMinutes ? `${orders[0].etaMinutes} mins` : "--"}
          helper="Upcoming stop"
          icon={<Timer className="h-5 w-5" />}
        />
      </div>

      <SectionHeader title="Active delivery queue" description="Orders currently assigned to you." />
      {orders.length === 0 ? (
        <EmptyState
          title="No delivery tasks yet"
          description="Assigned deliveries will appear here once the dispatch team routes them."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {orders.map((order) => (
            <DeliveryTaskCard key={order.orderId} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
