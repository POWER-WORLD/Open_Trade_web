'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle,
  Clock,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import {
  WorkforceAnalytics,
  WorkforceRole,
  fetchWorkforceAnalytics,
} from '@/services/workforceService';
import { WORKFORCE_ROLE_CONFIG } from '@/components/workforce/workforceConfig';
import {
  WorkforceKpiGrid,
  WorkforceKpiItem,
} from '@/components/workforce/WorkforceSharedPrimitives';
import { cn } from '@/lib/utils';

export const WorkforceAnalyticsView: React.FC<{ role: WorkforceRole }> = ({ role }) => {
  const { token, loading: authLoading } = useAuth() as { token?: string; loading?: boolean };
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const Icon = cfg.icon;
  const AssignmentIcon = cfg.assignmentIcon;
  const isDelivery = role === 'delivery-agent';

  const [analytics, setAnalytics] = useState<WorkforceAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (skipCache = false) => {
      if (!token) {
        if (!authLoading) setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const stats = await fetchWorkforceAnalytics(role, token, skipCache);
        setAnalytics(stats);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load workforce analytics';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [authLoading, token, role]
  );

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const handleRefresh = () => {
    void loadAnalytics(true);
    toast.success('Analytics refreshed');
  };

  const totalWorkers = analytics?.total_workers ?? 0;
  const activeWorkers = analytics?.active_workers ?? 0;
  const suspendedWorkers = analytics?.suspended_workers ?? 0;
  const activeAssignments = analytics?.active_assignments ?? 0;
  const completedAssignments = analytics?.completed_assignments ?? 0;
  const failedAssignments = analytics?.failed_assignments ?? 0;
  const totalJobs = activeAssignments + completedAssignments + failedAssignments;

  const utilizationRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.utilization_rate === 'number') return Math.round(analytics.utilization_rate);
    if (totalWorkers <= 0) return null;
    return Math.round((activeWorkers / totalWorkers) * 100);
  }, [analytics, totalWorkers, activeWorkers]);

  const completionRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.completion_rate === 'number') return Math.round(analytics.completion_rate);
    if (totalJobs <= 0) return null;
    return Math.round((completedAssignments / totalJobs) * 100);
  }, [analytics, totalJobs, completedAssignments]);

  const otpVerifiedCount =
    analytics?.otp_verified_completions ?? analytics?.otp_verified_count ?? null;

  const otpVerificationRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.otp_verification_rate === 'number') {
      return Math.round(analytics.otp_verification_rate);
    }
    if (typeof otpVerifiedCount === 'number' && completedAssignments > 0) {
      return Math.min(100, Math.round((otpVerifiedCount / completedAssignments) * 100));
    }
    return null;
  }, [analytics, otpVerifiedCount, completedAssignments]);

  const avgTurnaroundMinutes =
    analytics?.avg_completion_minutes ?? analytics?.avg_turnaround_minutes ?? null;

  const secondaryMetricLabel = isDelivery ? 'Reliability' : 'Customer CSAT';
  const secondaryMetricValue = useMemo(() => {
    if (!analytics) return 'Not available';
    if (isDelivery && typeof analytics.reliability_rate === 'number') {
      return `${analytics.reliability_rate.toFixed(1)}%`;
    }
    if (!isDelivery && typeof analytics.csat_score === 'number') {
      return `${analytics.csat_score.toFixed(2)} / 5.0`;
    }
    if (typeof analytics.reliability_rate === 'number') {
      return `${analytics.reliability_rate.toFixed(1)}%`;
    }
    return 'Not available';
  }, [analytics, isDelivery]);

  const kpiItems: WorkforceKpiItem[] = [
    {
      id: 'total-workers',
      label: `Total ${cfg.pluralTitle}`,
      value: totalWorkers,
      helper: 'Assigned capacity',
      icon: Icon,
      iconBgClass: cfg.theme.iconBox,
    },
    {
      id: 'active-workers',
      label: `Active ${cfg.pluralTitle}`,
      value: activeWorkers,
      helper: utilizationRate !== null ? `${utilizationRate}% availability` : 'No data',
      icon: Activity,
      iconBgClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'suspended',
      label: 'Suspended / Holds',
      value: suspendedWorkers,
      helper: 'Compliance holds',
      icon: XCircle,
      iconBgClass: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'active-assignments',
      label: isDelivery ? 'Active Dispatches' : 'Active Services',
      value: activeAssignments,
      helper: 'In flight right now',
      icon: AssignmentIcon,
      iconBgClass: 'bg-indigo-50 text-indigo-700',
    },
    {
      id: 'completed-assignments',
      label: isDelivery ? 'Fulfilled Deliveries' : 'Completed Services',
      value: completedAssignments,
      helper: otpVerifiedCount !== null ? `${otpVerifiedCount} OTP verified` : 'Completed handoffs',
      icon: CheckCircle,
      iconBgClass: 'bg-teal-50 text-teal-700',
    },
  ];

  const chartData = useMemo(
    () => [
      { stage: 'Active', count: activeAssignments },
      { stage: 'Completed', count: completedAssignments },
      { stage: 'OTP Verified', count: otpVerifiedCount ?? 0 },
      { stage: 'Failed', count: failedAssignments },
    ],
    [activeAssignments, completedAssignments, otpVerifiedCount, failedAssignments]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.analyticsCopy.title}
        description={cfg.analyticsCopy.description}
        onRefresh={handleRefresh}
        isRefreshing={loading}
        refreshLabel="Refresh Telemetry"
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href={cfg.routes.directory} className="inline-flex items-center gap-1.5">
              <Icon className="h-4 w-4" aria-hidden="true" />
              Manage {cfg.pluralTitle}
            </Link>
          </Button>
        }
      />

      {error && (
        <ErrorState
          message={error}
          onRetry={() => void loadAnalytics(true)}
          retrying={loading}
          compact
        />
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : analytics ? (
        <div className="space-y-6">
          <WorkforceKpiGrid items={kpiItems} />

          {/* Operational & OTP SLA Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="rounded-2xl border-slate-200/80 p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl', cfg.theme.iconBox)}>
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Workforce Utilization</h3>
                    <p className="text-xs text-slate-400">Ready vs total registered</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-slate-900">
                  {utilizationRate !== null ? `${utilizationRate}%` : 'No data'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn('h-2.5 rounded-full bg-gradient-to-r transition-all duration-500', cfg.theme.progressGradient)}
                  style={{ width: `${utilizationRate ?? 0}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>Active: {activeWorkers}</span>
                <span>Idle: {Math.max(0, totalWorkers - activeWorkers)}</span>
                <span>Total: {totalWorkers}</span>
              </div>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Fulfillment & SLA</h3>
                    <p className="text-xs text-slate-400">Overall job completion rate</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-emerald-600">
                  {completionRate !== null ? `${completionRate}%` : 'No data'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-500"
                  style={{ width: `${completionRate ?? 0}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>Completed: {completedAssignments}</span>
                <span>Failed: {failedAssignments}</span>
                <span>
                  {secondaryMetricLabel}: {secondaryMetricValue}
                </span>
              </div>
            </Card>

            <Card className="rounded-2xl border-slate-200/80 p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">Buyer OTP Verification</h3>
                    <p className="text-xs text-slate-400">Handoffs verified via buyer OTP</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-amber-700">
                  {otpVerificationRate !== null ? `${otpVerificationRate}%` : 'No data'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-500"
                  style={{ width: `${otpVerificationRate ?? 0}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>OTP Verified: {otpVerifiedCount ?? '—'}</span>
                <span>
                  Avg Turnaround:{' '}
                  {typeof avgTurnaroundMinutes === 'number' ? `${Math.round(avgTurnaroundMinutes)}m` : 'No data'}
                </span>
              </div>
            </Card>
          </div>

          {/* Throughput Chart */}
          <Card className="rounded-2xl border-slate-200/80 shadow-sm">
            <CardContent className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Assignment & OTP Verification Breakdown</h3>
                  <p className="text-xs text-slate-500">
                    Comparison of active, completed, OTP-verified, and failed jobs
                  </p>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
                  Status: {analytics.status_label === 'operational' ? 'Operational' : 'Awaiting Volume'}
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill={cfg.theme.chartColor} radius={[8, 8, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Quick Navigation Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                to: cfg.routes.directory,
                title: cfg.pluralTitle,
                desc: 'View roster, zones & credentials',
                icon: Icon,
                iconClass: cfg.theme.iconBox,
              },
              {
                to: cfg.routes.applications,
                title: 'Applications',
                desc: 'Verify candidates & issue temp passwords',
                icon: Clock,
                iconClass: 'bg-amber-50 text-amber-700',
              },
              {
                to: cfg.routes.assignments,
                title: 'Assignments',
                desc: 'Assign jobs & track OTP completion',
                icon: AssignmentIcon,
                iconClass: 'bg-indigo-50 text-indigo-700',
              },
            ].map((nav) => {
              const NavIcon = nav.icon;
              return (
                <Link
                  key={nav.to}
                  href={nav.to}
                  className={cn(
                    'group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 transition-all hover:shadow-md',
                    cfg.theme.hoverBorder
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                        nav.iconClass
                      )}
                    >
                      <NavIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{nav.title}</h4>
                      <p className="text-xs text-slate-400">{nav.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-slate-900" />
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title={cfg.analyticsCopy.emptyTitle}
          description={cfg.analyticsCopy.emptyDescription}
          action={
            <Button
              type="button"
              size="sm"
              onClick={handleRefresh}
              className={cn('rounded-xl gap-1.5', cfg.theme.primaryButton)}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Check Again
            </Button>
          }
        />
      )}
    </div>
  );
};
