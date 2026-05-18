import { ClipboardCheck, DollarSign, Timer, TrendingUp, Wrench } from "lucide-react";

import type {
  ServiceDashboardStats as ServiceDashboardStatsValue,
  ServicePerformanceStats
} from "@/types/serviceExecution";
import { ServiceStatsCard } from "@/components/service-execution/ServiceStatsCard";

interface ServiceDashboardStatsProps {
  stats: ServiceDashboardStatsValue;
  performance?: ServicePerformanceStats | null;
}

export function ServiceDashboardStats({ stats, performance }: ServiceDashboardStatsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <ServiceStatsCard
        label="Bookings today"
        value={String(stats.todayBookings)}
        helper={`${stats.pendingBookings} pending`}
        icon={<ClipboardCheck className="h-5 w-5" />}
      />
      <ServiceStatsCard
        label="Active services"
        value={String(stats.activeServices)}
        helper={`${stats.completedServices} completed`}
        icon={<Wrench className="h-5 w-5" />}
      />
      <ServiceStatsCard
        label="Earnings today"
        value={stats.earningsToday.toFixed(2)}
        helper={`${stats.customerRating.toFixed(1)} rating`}
        icon={<DollarSign className="h-5 w-5" />}
      />
      <ServiceStatsCard
        label="Completion rate"
        value={`${stats.completionRate}%`}
        helper={`${stats.averageCompletionMinutes} min avg`}
        icon={<TrendingUp className="h-5 w-5" />}
      />
      <ServiceStatsCard
        label="Closed services"
        value={String(performance?.completedServices ?? stats.completedServices)}
        helper={`${performance?.successRate ?? 0}% success rate`}
        icon={<ClipboardCheck className="h-5 w-5" />}
      />
      <ServiceStatsCard
        label="Average completion"
        value={`${performance?.averageCompletionMinutes ?? stats.averageCompletionMinutes} min`}
        helper={`${performance?.failedServices ?? 0} failed services`}
        icon={<Timer className="h-5 w-5" />}
      />
    </div>
  );
}