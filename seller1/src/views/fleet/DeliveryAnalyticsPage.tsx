import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Truck,
  CheckCircle,
  XCircle,
  Activity,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  Clock,
  ArrowRight,
  Package,
  Layers,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchDeliveryAnalytics, WorkforceAnalytics } from '@/services/workforceService';

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  iconBg: string;
  iconColor: string;
  subtext?: string;
}

function StatCard({ icon: Icon, label, value, iconBg, iconColor, subtext }: StatCardProps) {
  return (
    <Card className="rounded-2xl border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0 shadow-sm`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">{label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{value}</p>
            {subtext && <p className="text-[11px] text-slate-400 mt-0.5">{subtext}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const DeliveryAnalyticsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [analytics, setAnalytics] = useState<WorkforceAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchDeliveryAnalytics(token);
      const data = response?.data as any;
      setAnalytics(data?.stats || data || null);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load fleet analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [token]);

  const handleRefresh = () => {
    loadAnalytics();
    toast.success('Analytics refreshed');
  };

  // Derived Performance Metrics (never fabricate 100%, SLA Nominal, or 99.4% when denominators are 0)
  const totalWorkers = analytics?.total_workers ?? 0;
  const activeWorkers = analytics?.active_workers ?? 0;
  const suspendedWorkers = analytics?.suspended_workers ?? 0;
  const activeAssignments = analytics?.active_assignments ?? 0;
  const completedAssignments = analytics?.completed_assignments ?? 0;
  const totalDeliveries = activeAssignments + completedAssignments;

  const utilizationRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.utilization_rate === 'number') return Math.round(analytics.utilization_rate);
    if (totalWorkers <= 0) return null;
    return Math.round((activeWorkers / totalWorkers) * 100);
  }, [analytics, totalWorkers, activeWorkers]);

  const completionRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.completion_rate === 'number') return Math.round(analytics.completion_rate);
    if (totalDeliveries <= 0) return null;
    return Math.round((completedAssignments / totalDeliveries) * 100);
  }, [analytics, totalDeliveries, completedAssignments]);

  const reliabilityRate = useMemo(() => {
    if (!analytics) return null;
    if (typeof analytics.reliability_rate === 'number') return Number(analytics.reliability_rate.toFixed(1));
    return null;
  }, [analytics]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fleet Analytics"
        description="Real-time performance metrics, capacity utilization, and telemetry for your delivery fleet"
        onRefresh={handleRefresh}
        isRefreshing={loading}
        refreshLabel="Refresh Telemetry"
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link to="/seller/fleet/agents" className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4" aria-hidden="true" />
              Manage Fleet
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : analytics ? (
        <div className="space-y-6">
          {/* Main Stat KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <StatCard
              icon={Truck}
              label="Total Agents"
              value={totalWorkers}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
              subtext="Assigned fleet capacity"
            />
            <StatCard
              icon={Activity}
              label="Active Agents"
              value={activeWorkers}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
              subtext={utilizationRate !== null ? `${utilizationRate}% operational availability` : 'No data'}
            />
            <StatCard
              icon={XCircle}
              label="Suspended Agents"
              value={suspendedWorkers}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              subtext="Compliance holds"
            />
            <StatCard
              icon={Package}
              label="Active Dispatches"
              value={activeAssignments}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
              subtext="In transit right now"
            />
            <StatCard
              icon={CheckCircle}
              label="Fulfilled Deliveries"
              value={completedAssignments}
              iconBg="bg-teal-50"
              iconColor="text-teal-600"
              subtext="Successful drop-offs"
            />
          </div>

          {/* Efficiency & SLA Analytics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Operational Efficiency */}
            <Card className="rounded-2xl border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 text-sm">Fleet Operational Availability</h3>
                    <p className="text-xs text-slate-400">Ratio of ready vs total fleet workers</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-blue-600">
                  {utilizationRate !== null ? `${utilizationRate}%` : 'No data'}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${utilizationRate ?? 0}%` }}
                ></div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>Active: {activeWorkers}</span>
                <span>Standby/Idle: {Math.max(0, totalWorkers - activeWorkers)}</span>
                <span>Total: {totalWorkers}</span>
              </div>
            </Card>

            {/* Delivery Completion Rate */}
            <Card className="rounded-2xl border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 text-sm">Dispatch SLA & Completion</h3>
                    <p className="text-xs text-slate-400">Fulfillment of total shop delivery orders</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-emerald-600">
                  {completionRate !== null ? `${completionRate}%` : 'No data'}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${completionRate ?? 0}%` }}
                ></div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>Completed: {completedAssignments}</span>
                <span>In Flight: {activeAssignments}</span>
                <span>Reliability: {reliabilityRate !== null ? `${reliabilityRate}%` : 'Not available'}</span>
              </div>
            </Card>
          </div>

          {/* Quick Action Navigation Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/seller/fleet/agents"
              className="group bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-blue-300 hover:shadow-md transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">Delivery Agents</h4>
                  <p className="text-xs text-slate-400">View roster & contact details</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
            </Link>

            <Link
              to="/seller/fleet/applications"
              className="group bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-orange-300 hover:shadow-md transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">Applications</h4>
                  <p className="text-xs text-slate-400">Review pending driver candidates</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
            </Link>

            <Link
              to="/seller/fleet/assignments"
              className="group bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-violet-300 hover:shadow-md transition-all flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">Active Assignments</h4>
                  <p className="text-xs text-slate-400">Track in-transit dispatches</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-600 group-hover:translate-x-1 transition-all" />
            </Link>
          </div>
        </div>
      ) : (
        <Card className="rounded-2xl border-slate-200">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
              <BarChart3 className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base mb-1">No analytics telemetry</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              Telemetry metrics will populate as soon as delivery agents are active and assigned orders.
            </p>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Check Again
            </button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DeliveryAnalyticsPage;
