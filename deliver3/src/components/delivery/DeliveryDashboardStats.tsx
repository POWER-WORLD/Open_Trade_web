import { DollarSign, MapPinned, ShieldCheck, Star, Truck } from "lucide-react";

import type { DeliveryDashboardStats as DeliveryDashboardStatsValue } from "@/types/delivery";
import { DeliveryStatsCard } from "@/components/delivery/DeliveryStatsCard";

interface DeliveryDashboardStatsProps {
  stats: DeliveryDashboardStatsValue;
}

export function DeliveryDashboardStats({ stats }: DeliveryDashboardStatsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <DeliveryStatsCard
        label="Today deliveries"
        value={String(stats.todayDeliveries)}
        helper={`${stats.pendingDeliveries} pending`}
        icon={<Truck className="h-5 w-5" />}
      />
      <DeliveryStatsCard
        label="Active deliveries"
        value={String(stats.activeDeliveries)}
        helper={`${stats.completedDeliveries} completed`}
        icon={<MapPinned className="h-5 w-5" />}
      />
      <DeliveryStatsCard
        label="COD pending"
        value={stats.codPending.toFixed(2)}
        helper="Collections outstanding"
        icon={<DollarSign className="h-5 w-5" />}
      />
      <DeliveryStatsCard
        label="Earnings today"
        value={stats.earningsToday.toFixed(2)}
        helper={`${stats.customerRating.toFixed(1)} rating`}
        icon={<DollarSign className="h-5 w-5" />}
      />
      <DeliveryStatsCard
        label="Performance score"
        value={`${stats.performanceScore}%`}
        helper="Shift quality and SLA control"
        icon={<ShieldCheck className="h-5 w-5" />}
      />
      <DeliveryStatsCard
        label="Customer rating"
        value={stats.customerRating.toFixed(1)}
        helper="Live service feedback"
        icon={<Star className="h-5 w-5" />}
      />
    </div>
  );
}