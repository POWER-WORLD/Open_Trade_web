"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock3, Package, RefreshCcw, TrendingUp, Users, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { AnalyticsOverviewCard } from '@/components/delivery/AnalyticsOverviewCard';
import { ActivityFeedCard, type ActivityFeedItem } from '@/components/delivery/ActivityFeedCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { deliveryAdminRoutes, fetchDeliveryAdmin, formatCurrency, formatDateTime, toneForStatus } from '@/lib/deliveryAdmin';

interface AnalyticsData {
  stats: {
    totalWorkers: number;
    activeWorkers: number;
    suspendedWorkers: number;
    activeAssignments: number;
    completedAssignments: number;
  };
}

interface DeliveryAgentRecord {
  employeeId: string;
  status: string;
  city: string;
  state: string;
  assignedRegions: string[];
}

interface DeliveryAssignmentRecord {
  assignmentId: string;
  status: string;
  employeeId: string;
  isCOD: boolean;
  codAmount?: number;
  assignedAt: string;
  deliveredAt?: string | null;
  failedAt?: string | null;
}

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

interface CODSummary {
  totalDue: number;
  totalCollected: number;
  pending: number;
  pendingCount: number;
  settledCount: number;
  collectedCount: number;
  flaggedCount: number;
  averageTicket: number;
  settlementRate: number;
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function trendFromSeries(values: number[]) {
  if (values.length < 2) {
    return { value: 0, direction: 'up' as const };
  }

  const midpoint = Math.max(1, Math.floor(values.length / 2));
  const left = average(values.slice(0, midpoint));
  const right = average(values.slice(midpoint));
  const diff = right - left;

  return {
    value: Math.abs(diff),
    direction: diff >= 0 ? 'up' as const : 'down' as const,
  };
}

function actionTone(action: string, status?: string) {
  if (status) {
    return toneForStatus(status);
  }

  if (action.includes('completed') || action.includes('collected') || action.includes('settlement_processed')) {
    return 'emerald';
  }

  if (action.includes('failed') || action.includes('suspension')) {
    return 'rose';
  }

  if (action.includes('reassigned') || action.includes('status_changed')) {
    return 'violet';
  }

  if (action.includes('assignment') || action.includes('login')) {
    return 'blue';
  }

  return 'slate';
}

export default function DeliveryAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [agents, setAgents] = useState<DeliveryAgentRecord[]>([]);
  const [assignments, setAssignments] = useState<DeliveryAssignmentRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [codSummary, setCodSummary] = useState<CODSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsPayload, agentsPayload, assignmentsPayload, activityPayload, codPayload] = await Promise.all([
        fetchDeliveryAdmin<{ data: AnalyticsData }>(deliveryAdminRoutes.analytics),
        fetchDeliveryAdmin<{ data: { agents: DeliveryAgentRecord[] } }>(deliveryAdminRoutes.agents, { page: 1, limit: 200 }),
        fetchDeliveryAdmin<{ data: { assignments: DeliveryAssignmentRecord[] } }>(deliveryAdminRoutes.assignments, { page: 1, limit: 200 }),
        fetchDeliveryAdmin<{ data: { logs: ActivityLogRecord[] } }>(deliveryAdminRoutes.activityMonitoring, { page: 1, limit: 80, q: undefined }),
        fetchDeliveryAdmin<{ data: { summary: CODSummary } }>(deliveryAdminRoutes.codStatus),
      ]);

      setAnalytics(analyticsPayload?.data || null);
      setAgents(agentsPayload?.data?.agents || []);
      setAssignments(assignmentsPayload?.data?.assignments || []);
      setActivityLogs(activityPayload?.data?.logs || []);
      setCodSummary(codPayload?.data?.summary || null);
      setLastUpdated(new Date().toISOString());
    } catch (error) {
      console.error('Failed to load analytics dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
    const interval = setInterval(() => {
      void loadAnalytics();
    }, 60000);

    return () => clearInterval(interval);
  }, [loadAnalytics]);

  const assignmentStatusData = useMemo(() => {
    const buckets = [
      { name: 'Active', value: assignments.filter((assignment) => ['assigned', 'accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed'].includes(assignment.status)).length, color: '#09090b' },
      { name: 'Completed', value: assignments.filter((assignment) => ['delivered', 'completed'].includes(assignment.status)).length, color: '#71717a' },
      { name: 'Failed', value: assignments.filter((assignment) => ['failed', 'cancelled'].includes(assignment.status)).length, color: '#d4d4d8' },
    ];

    return buckets.filter((bucket) => bucket.value > 0);
  }, [assignments]);

  const agentHealthData = useMemo(() => {
    const statuses = ['active', 'on_delivery', 'suspended', 'blocked', 'unavailable', 'inactive'];
    return statuses.map((status, index) => ({
      name: status.replace(/_/g, ' '),
      value: agents.filter((agent) => agent.status === status).length,
      color: ['#09090b', '#27272a', '#52525b', '#71717a', '#a1a1aa', '#d4d4d8'][index],
    })).filter((entry) => entry.value > 0);
  }, [agents]);

  const regionData = useMemo(() => {
    const regionCounts = new Map<string, number>();

    agents.forEach((agent) => {
      if (agent.assignedRegions.length === 0) {
        const key = agent.state || agent.city || 'Unassigned';
        regionCounts.set(key, (regionCounts.get(key) || 0) + 1);
        return;
      }

      agent.assignedRegions.forEach((region) => {
        regionCounts.set(region, (regionCounts.get(region) || 0) + 1);
      });
    });

    return Array.from(regionCounts.entries())
      .map(([region, value]) => ({ region, value }))
      .sort((left, right) => right.value - left.value)
      .slice(0, 6);
  }, [agents]);

  const activitySeries = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = date.toISOString().slice(0, 10);
      return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), total: 0, completed: 0, failed: 0 };
    });

    activityLogs.forEach((log) => {
      const key = new Date(log.createdAt).toISOString().slice(0, 10);
      const bucket = days.find((day) => day.key === key);
      if (!bucket) {
        return;
      }

      bucket.total += 1;
      if (log.action.includes('completed') || log.action.includes('settlement_processed')) {
        bucket.completed += 1;
      }
      if (log.action.includes('failed') || log.action.includes('suspension')) {
        bucket.failed += 1;
      }
    });

    return days;
  }, [activityLogs]);

  const activityTrend = useMemo(() => activitySeries.map((entry) => entry.total), [activitySeries]);
  const completionTrend = useMemo(() => activitySeries.map((entry) => entry.completed), [activitySeries]);
  const failureTrend = useMemo(() => activitySeries.map((entry) => entry.failed), [activitySeries]);

  const recentFeedItems: ActivityFeedItem[] = useMemo(() => activityLogs.slice(0, 8).map((log) => ({
    id: log.logId || `${log.action}-${log.createdAt}`,
    title: log.action.replace(/_/g, ' ').toUpperCase(),
    description: log.details?.reason || log.details?.status || log.details?.assignmentId || 'Operational activity event',
    timestamp: log.createdAt,
    tone: actionTone(log.action, log.details?.status),
    meta: `Employee ${log.employeeId}${log.adminId ? ` • ${log.adminId}` : ''}`,
  })), [activityLogs]);

  const totalWorkers = analytics?.stats?.totalWorkers || 0;
  const activeWorkers = analytics?.stats?.activeWorkers || 0;
  const suspendedWorkers = analytics?.stats?.suspendedWorkers || 0;
  const activeAssignments = analytics?.stats?.activeAssignments || 0;
  const completedAssignments = analytics?.stats?.completedAssignments || 0;
  const completionRate = totalWorkers > 0 ? (activeWorkers / totalWorkers) * 100 : 0;

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-700">
            <Activity className="h-3.5 w-3.5" />
            Delivery intelligence
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-zinc-900">Delivery Analytics</h1>
            <p className="max-w-3xl text-zinc-500">Live operational metrics, agent health, delivery health, and cash reconciliation in one analytics surface.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-xs transition hover:bg-zinc-50 cursor-pointer"
        >
          <RefreshCcw className="h-4 w-4" />
          Refresh snapshot
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
        <AnalyticsOverviewCard title="Total workers" value={totalWorkers} icon={<Users className="h-5 w-5" />} tone="blue" sparkline={activityTrend} trend={trendFromSeries(activityTrend)} details="Delivery workforce records in the current snapshot" />
        <AnalyticsOverviewCard title="Active workers" value={activeWorkers} icon={<Users className="h-5 w-5" />} tone="emerald" sparkline={completionTrend} trend={trendFromSeries(completionTrend)} details="Workers marked active or online" />
        <AnalyticsOverviewCard title="Suspended workers" value={suspendedWorkers} icon={<AlertTriangle className="h-5 w-5" />} tone="rose" sparkline={failureTrend} trend={trendFromSeries(failureTrend)} details="Blocked or suspended delivery agents" />
        <AnalyticsOverviewCard title="Active assignments" value={activeAssignments} icon={<Package className="h-5 w-5" />} tone="cyan" sparkline={activityTrend} trend={trendFromSeries(activityTrend)} details="Assignments currently in motion" />
        <AnalyticsOverviewCard title="Completed assignments" value={completedAssignments} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" sparkline={completionTrend} trend={trendFromSeries(completionTrend)} details="Closed delivery lifecycle records" />
        <AnalyticsOverviewCard title="COD pending" value={codSummary ? formatCurrency(codSummary.pending) : formatCurrency(0)} icon={<Wallet className="h-5 w-5" />} tone="yellow" sparkline={failureTrend} trend={trendFromSeries(failureTrend)} details={codSummary ? `${codSummary.pendingCount} settlements pending` : 'Cash-on-delivery backlog'} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Assignment mix</h3>
              <p className="mt-1 text-sm text-zinc-500">Live split across active, completed, and failed delivery states.</p>
            </div>
            <TrendingUp className="h-5 w-5 text-zinc-400" />
          </div>

          <div className="mt-4 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={assignmentStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={72} outerRadius={120} paddingAngle={4}>
                  {assignmentStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, color: '#09090b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Worker health</h3>
              <p className="mt-1 text-sm text-zinc-500">Current health state of the delivery workforce by status.</p>
            </div>
            <Users className="h-5 w-5 text-zinc-400" />
          </div>

          <div className="mt-4 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentHealthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="name" stroke="#71717a" />
                <YAxis stroke="#71717a" />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, color: '#09090b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} />
                <Legend />
                <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                  {agentHealthData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Operational activity trend</h3>
              <p className="mt-1 text-sm text-zinc-500">Recent delivery activity, completion, and failure volume.</p>
            </div>
            <Clock3 className="h-5 w-5 text-zinc-400" />
          </div>

          <div className="mt-4 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activitySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis dataKey="label" stroke="#71717a" />
                <YAxis stroke="#71717a" />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, color: '#09090b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} />
                <Legend />
                <Area type="monotone" dataKey="total" stroke="#09090b" fill="#09090b" fillOpacity={0.12} />
                <Area type="monotone" dataKey="completed" stroke="#71717a" fill="#71717a" fillOpacity={0.08} />
                <Area type="monotone" dataKey="failed" stroke="#d4d4d8" fill="#d4d4d8" fillOpacity={0.05} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm xl:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Regional load</h3>
              <p className="mt-1 text-sm text-zinc-500">Assignment pressure by region or coverage cluster.</p>
            </div>
            <Package className="h-5 w-5 text-zinc-400" />
          </div>

          <div className="mt-4 h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                <XAxis type="number" stroke="#71717a" />
                <YAxis type="category" dataKey="region" stroke="#71717a" width={120} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: 12, color: '#09090b', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }} />
                <Bar dataKey="value" fill="#18181b" radius={[0, 10, 10, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <ActivityFeedCard
          title="Recent operational activity"
          subtitle="Latest events from delivery operations, COD processing, and workforce control"
          items={recentFeedItems}
          emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-center text-sm text-zinc-500">No recent activity recorded.</div>}
        />

        <div className="space-y-4">
          <OperationalAlertCard
            title={suspendedWorkers > 0 ? 'Workforce review required' : 'Operational health is stable'}
            message={suspendedWorkers > 0
              ? `${suspendedWorkers} delivery agents are suspended or blocked and should be reviewed before peak routing windows.`
              : 'No suspended delivery workers are currently recorded in the snapshot.'}
            tone={suspendedWorkers > 0 ? 'rose' : 'emerald'}
            meta={lastUpdated ? `Snapshot updated ${formatDateTime(lastUpdated)}` : 'Live snapshot'}
          />

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-900">Snapshot highlights</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-xs uppercase tracking-wide text-zinc-500">Completion rate</p>
                <p className="mt-1 text-lg font-semibold text-zinc-900">{completionRate.toFixed(1)}%</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-xs uppercase tracking-wide text-zinc-500">COD pending</p>
                <p className="mt-1 text-lg font-semibold text-zinc-900">{codSummary ? formatCurrency(codSummary.pending) : formatCurrency(0)}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-xs uppercase tracking-wide text-zinc-500">COD settlement rate</p>
                <p className="mt-1 text-lg font-semibold text-zinc-900">{codSummary ? `${codSummary.settlementRate.toFixed(1)}%` : '0.0%'}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-xs uppercase tracking-wide text-zinc-500">Last update</p>
                <p className="mt-1 text-lg font-semibold text-zinc-900">{lastUpdated ? formatDateTime(lastUpdated) : 'N/A'}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
