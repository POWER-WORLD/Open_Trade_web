"use client";

import { useEffect } from "react";
import { DollarSign, Timer, TrendingUp, Wallet } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { ServiceStatsCard } from "@/components/service-execution/ServiceStatsCard";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";

export default function ExecutorEarningsPage() {
  const { ready } = useServiceExecutorSession();
  const { dashboard, performance, fetchDashboard, fetchPerformance } = useServiceExecutionStore(
    useShallow((state) => ({
      dashboard: state.dashboard,
      performance: state.performance,
      fetchDashboard: state.fetchDashboard,
      fetchPerformance: state.fetchPerformance,
    }))
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    const controller = new AbortController();
    void fetchDashboard({ signal: controller.signal });
    void fetchPerformance({ signal: controller.signal });
    return () => controller.abort();
  }, [fetchDashboard, fetchPerformance, ready]);

  const stats = dashboard ?? {
    todayBookings: 0,
    pendingBookings: 0,
    activeServices: 0,
    completedServices: 0,
    earningsToday: 0,
    customerRating: 0,
    completionRate: 0,
    averageCompletionMinutes: 0
  };

  const performanceStats = performance ?? {
    completedServices: 0,
    averageCompletionMinutes: 0,
    totalEarnings: 0,
    customerRating: 0,
    successRate: 0,
    failedServices: 0
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Service Earnings"
        description="Review service revenue, completion efficiency, and field performance output."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ServiceStatsCard
          label="Earnings today"
          value={stats.earningsToday.toFixed(2)}
          helper="Today’s service revenue"
          icon={<DollarSign className="h-5 w-5" />}
        />
        <ServiceStatsCard
          label="Total earnings"
          value={performanceStats.totalEarnings.toFixed(2)}
          helper={`${performanceStats.successRate}% success rate`}
          icon={<Wallet className="h-5 w-5" />}
        />
        <ServiceStatsCard
          label="Average completion"
          value={`${performanceStats.averageCompletionMinutes} min`}
          helper="Rolling service average"
          icon={<Timer className="h-5 w-5" />}
        />
        <ServiceStatsCard
          label="Customer rating"
          value={performanceStats.customerRating.toFixed(1)}
          helper={`${performanceStats.failedServices} failed services`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
      </div>

      <Card className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Earnings note</p>
        <p className="text-sm font-semibold text-slate-900">Revenue is derived from completed service execution and pending settlement batches.</p>
        <p className="text-xs text-slate-600">This screen is intentionally service-specific and separate from delivery COD collection.</p>
      </Card>
    </div>
  );
}