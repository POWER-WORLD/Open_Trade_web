"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Clock3, Filter, RefreshCcw, Search, ShieldAlert, Users } from 'lucide-react';
import { AnalyticsOverviewCard } from '@/components/delivery/AnalyticsOverviewCard';
import { ActivityFeedCard, type ActivityFeedItem } from '@/components/delivery/ActivityFeedCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { OperationalStatusCard } from '@/components/delivery/OperationalStatusCard';
import { deliveryAdminRoutes, fetchDeliveryAdmin, formatDateTime, toneForStatus, type OperationalTone } from '@/lib/deliveryAdmin';

interface ActivityLogRecord {
  logId?: string;
  employeeId: string;
  action: string;
  adminId?: string;
  details?: {
    status?: string;
    reason?: string;
    assignmentId?: string;
    totalAmount?: number;
    settlementBatchId?: string;
  };
  createdAt: string;
}

interface DeliveryAgentRecord {
  employeeId: string;
  fullName: string;
  status: string;
}

function activityTone(action: string, status?: string): OperationalTone {
  if (status) {
    return toneForStatus(status);
  }

  if (action.includes('completed') || action.includes('settlement_processed') || action.includes('collected')) {
    return 'emerald';
  }

  if (action.includes('failed') || action.includes('suspension') || action.includes('blocked')) {
    return 'rose';
  }

  if (action.includes('reassigned') || action.includes('status_changed')) {
    return 'violet';
  }

  if (action.includes('login') || action.includes('assignment')) {
    return 'blue';
  }

  return 'slate';
}

function average(values: number[]) {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function trendFromSeries(values: number[]) {
  if (values.length < 2) {
    return { value: 0, direction: 'up' as const };
  }

  const midpoint = Math.max(1, Math.floor(values.length / 2));
  const before = average(values.slice(0, midpoint));
  const after = average(values.slice(midpoint));
  const diff = after - before;

  return {
    value: Math.abs(diff),
    direction: diff >= 0 ? 'up' as const : 'down' as const,
  };
}

export default function ActivityMonitoringPage() {
  const [activities, setActivities] = useState<ActivityLogRecord[]>([]);
  const [agents, setAgents] = useState<DeliveryAgentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const itemsPerPage = 25;
  const deferredSearch = useDeferredValue(searchQuery);

  const activityTypes = useMemo(() => [
    'login',
    'logout',
    'assignment_created',
    'assignment_reassigned',
    'delivery_completed',
    'delivery_failed',
    'cod_collected',
    'cod_settlement_processed',
    'worker_status_changed',
    'suspension',
    'profile_update',
  ], []);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const [activityPayload, agentsPayload] = await Promise.all([
        fetchDeliveryAdmin<{ data: { logs: ActivityLogRecord[]; total: number } }>(deliveryAdminRoutes.activityMonitoring, {
          page: currentPage,
          limit: itemsPerPage,
          employeeId: filterEmployee || undefined,
          activityType: filterType || undefined,
          q: deferredSearch || undefined,
        }),
        fetchDeliveryAdmin<{ data: { agents: DeliveryAgentRecord[] } }>(deliveryAdminRoutes.agents, { page: 1, limit: 200 }),
      ]);

      setActivities(activityPayload?.data?.logs || []);
      setTotalCount(activityPayload?.data?.total || 0);
      setAgents(agentsPayload?.data?.agents || []);
      setLastUpdated(new Date().toISOString());
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, deferredSearch, filterEmployee, filterType]);

  useEffect(() => {
    void loadActivities();
    const interval = setInterval(() => {
      void loadActivities();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadActivities]);

  const onlineAgents = useMemo(() => {
    return agents.filter((agent) => ['active', 'on_delivery'].includes(agent.status)).length;
  }, [agents]);

  const uniqueEmployees = useMemo(() => new Set(activities.map((activity) => activity.employeeId)).size, [activities]);

  const criticalEvents = useMemo(() => activities.filter((activity) => ['delivery_failed', 'suspension', 'worker_status_changed'].some((prefix) => activity.action.includes(prefix))).length, [activities]);

  const activitySeries = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      return { key: date.toISOString().slice(0, 10), label: date.toLocaleDateString(undefined, { weekday: 'short' }), total: 0, critical: 0 };
    });

    activities.forEach((activity) => {
      const key = new Date(activity.createdAt).toISOString().slice(0, 10);
      const bucket = days.find((day) => day.key === key);
      if (!bucket) {
        return;
      }

      bucket.total += 1;
      if (activity.action.includes('failed') || activity.action.includes('suspension') || activity.action.includes('worker_status_changed')) {
        bucket.critical += 1;
      }
    });

    return days;
  }, [activities]);

  const totalTrend = useMemo(() => activitySeries.map((entry) => entry.total), [activitySeries]);
  const criticalTrend = useMemo(() => activitySeries.map((entry) => entry.critical), [activitySeries]);

  const feedItems: ActivityFeedItem[] = useMemo(() => activities.map((activity) => ({
    id: activity.logId || `${activity.action}-${activity.createdAt}`,
    title: activity.action.replace(/_/g, ' ').toUpperCase(),
    description: activity.details?.reason || activity.details?.status || activity.details?.assignmentId || 'Operational event',
    timestamp: activity.createdAt,
    tone: activityTone(activity.action, activity.details?.status),
    meta: `Employee ${activity.employeeId}${activity.adminId ? ` • ${activity.adminId}` : ''}`,
  })), [activities]);

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    activities.forEach((activity) => {
      counts.set(activity.action, (counts.get(activity.action) || 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 5);
  }, [activities]);

  const pageCount = Math.max(1, Math.ceil(totalCount / itemsPerPage));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-700">
            <Activity className="h-3.5 w-3.5" />
            Delivery incident console
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-zinc-900">Activity Monitoring</h1>
            <p className="max-w-3xl text-zinc-500">Monitor delivery agent activity, operational events, and critical incidents as a live feed.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadActivities()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50 cursor-pointer"
        >
          <RefreshCcw className="h-4 w-4" />
          Refresh stream
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AnalyticsOverviewCard title="Online agents" value={onlineAgents} icon={<Users className="h-5 w-5" />} tone="emerald" sparkline={totalTrend} trend={trendFromSeries(totalTrend)} details="Agents currently active or on delivery" />
        <AnalyticsOverviewCard title="Total events" value={totalCount} icon={<Clock3 className="h-5 w-5" />} tone="blue" sparkline={totalTrend} trend={trendFromSeries(totalTrend)} details="Activity records in the current page window" />
        <AnalyticsOverviewCard title="Unique employees" value={uniqueEmployees} icon={<Activity className="h-5 w-5" />} tone="cyan" sparkline={totalTrend} trend={trendFromSeries(totalTrend)} details="Distinct workforce members represented in the feed" />
        <AnalyticsOverviewCard title="Critical events" value={criticalEvents} icon={<AlertTriangle className="h-5 w-5" />} tone="rose" sparkline={criticalTrend} trend={trendFromSeries(criticalTrend)} details="Suspensions, failures, and status escalation events" />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 md:col-span-1">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search activity, employee IDs, reasons"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5">
          <Filter className="h-4 w-4 text-zinc-400" />
          <select
            value={filterType}
            onChange={(event) => {
              setFilterType(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
          >
            <option value="">All activity types</option>
            {activityTypes.map((type) => (
              <option key={type} value={type}>{type.replace(/_/g, ' ').toUpperCase()}</option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5">
          <Users className="h-4 w-4 text-zinc-400" />
          <select
            value={filterEmployee}
            onChange={(event) => {
              setFilterEmployee(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
          >
            <option value="">All employees</option>
            {agents.map((agent) => (
              <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <ActivityFeedCard
          title="Activity stream"
          subtitle="Filter by employee, type, or text search to isolate the incident you need"
          items={feedItems}
          emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-center text-sm text-zinc-500">No activities found.</div>}
        />

        <div className="space-y-4">
          <OperationalAlertCard
            title={criticalEvents > 0 ? 'Critical events detected' : 'Activity stream healthy'}
            message={criticalEvents > 0
              ? `${criticalEvents} critical operational events are present in the current snapshot and may require follow-up.`
              : 'No critical incidents are currently visible in the filtered activity stream.'}
            tone={criticalEvents > 0 ? 'rose' : 'emerald'}
            meta={lastUpdated ? `Snapshot updated ${formatDateTime(lastUpdated)}` : 'Live stream'}
          />

          <OperationalStatusCard
            title="Page window"
            value={activities.length}
            icon={<Clock3 className="h-5 w-5" />}
            tone="blue"
            description={`Showing ${activities.length} of ${totalCount} activity records on page ${currentPage}`}
          />

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-900">Top activity types</h3>
            <div className="mt-4 space-y-3">
              {typeCounts.length > 0 ? typeCounts.map((entry) => (
                <div key={entry.type} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <div className="flex items-center justify-between gap-3 text-sm text-zinc-700">
                    <span>{entry.type.replace(/_/g, ' ').toUpperCase()}</span>
                    <span className="font-semibold text-zinc-900">{entry.count}</span>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-zinc-500">No activity types to summarize yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600 shadow-sm">
        <span>
          Showing {activities.length} of {totalCount} records on page {currentPage}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
            disabled={currentPage === 1}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage((value) => Math.min(pageCount, value + 1))}
            disabled={currentPage === pageCount}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
