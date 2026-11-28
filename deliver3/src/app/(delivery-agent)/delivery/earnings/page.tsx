"use client";

import { useEffect } from "react";
import { DollarSign, Star, Timer, TrendingUp } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { DeliveryStatsCard } from "@/components/delivery/DeliveryStatsCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";
import { Card } from "@/components/ui/Card";

export default function DeliveryEarningsPage() {
  const { token, ready } = useDeliverySession();
  const { performance, earnings, fetchPerformance, fetchEarnings } = useDeliveryStore(
    useShallow((state) => ({
      performance: state.performance,
      earnings: state.earnings,
      fetchPerformance: state.fetchPerformance,
      fetchEarnings: state.fetchEarnings,
    }))
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    const controller = new AbortController();
    void fetchPerformance(token, { signal: controller.signal });
    void fetchEarnings(token, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchEarnings, fetchPerformance, ready, token]);

  const performanceData = performance ?? {
    completedDeliveries: 0,
    averageDeliveryMinutes: 0,
    totalEarnings: 0,
    customerRating: 0,
    completionRate: 0,
    failedDeliveries: 0
  };

  const earningsData = earnings ?? { total: 0, pendingCod: 0, settlements: 0 };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Delivery Earnings"
        description="Track delivery earnings, completion ratios, and customer feedback."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <DeliveryStatsCard
          label="Total earnings"
          value={earningsData.total.toFixed(2)}
          helper={`${earningsData.pendingCod.toFixed(2)} COD pending`}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Completion rate"
          value={`${performanceData.completionRate}%`}
          helper={`${performanceData.failedDeliveries} failed`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Customer rating"
          value={performanceData.customerRating.toFixed(1)}
          helper="Average score"
          icon={<Star className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <DeliveryStatsCard
          label="Completed deliveries"
          value={String(performanceData.completedDeliveries)}
          helper="Total completed"
          icon={<Timer className="h-5 w-5" />}
        />
        <DeliveryStatsCard
          label="Avg delivery time"
          value={`${performanceData.averageDeliveryMinutes} mins`}
          helper="Last 30 deliveries"
          icon={<Timer className="h-5 w-5" />}
        />
      </div>

      <Card className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Settlements</p>
        <p className="text-sm font-semibold text-slate-900">Completed settlements: {earningsData.settlements}</p>
        <p className="text-xs text-slate-600">COD reconciliations will post after admin approval.</p>
      </Card>
    </div>
  );
}
