'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, Wrench, AlertCircle, Users } from 'lucide-react';
import { Sparkline } from '../../../components/ui/Sparkline';

interface AnalyticsData {
  completedServices: number;
  failedServices: number;
  activeServices: number;
  totalExecutors: number;
  activeExecutors: number;
  completionRate: number;
}

export default function ServiceAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/admin/service/analytics');
      const data = await response.json();
      if (data.success) {
        setAnalytics(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const serviceTrendData = [
    { date: 'Mon', completed: 32, failed: 3 },
    { date: 'Tue', completed: 38, failed: 2 },
    { date: 'Wed', completed: 35, failed: 5 },
    { date: 'Thu', completed: 44, failed: 4 },
    { date: 'Fri', completed: 41, failed: 6 },
    { date: 'Sat', completed: 50, failed: 4 },
    { date: 'Sun', completed: 28, failed: 5 },
  ];

  const serviceStatusData = [
    { name: 'Completed', value: analytics?.completedServices || 0 },
    { name: 'Failed', value: analytics?.failedServices || 0 },
    { name: 'Active', value: analytics?.activeServices || 0 },
  ];

  const executorPerformanceData = [
    { zone: 'North', completed: 120, active: 9 },
    { zone: 'South', completed: 98, active: 7 },
    { zone: 'East', completed: 104, active: 8 },
    { zone: 'West', completed: 133, active: 11 },
    { zone: 'Central', completed: 86, active: 6 },
  ];

  const kpiTrends = {
    completed: [16, 21, 19, 26, 24, 29, 31],
    failed: [2, 3, 2, 4, 3, 5, 4],
    active: [14, 15, 17, 18, 19, 20, 21],
    totalExecutors: [26, 27, 27, 28, 29, 30, 31],
    activeExecutors: [19, 20, 20, 21, 22, 23, 24],
    completionRate: [84, 86, 85, 88, 89, 91, 92],
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
      </div>
    );
  }

  const metricCard = (label: string, value: string | number, icon: React.ReactNode, sparklineValues: number[]) => (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-zinc-500">{label}</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{value}</p>
        </div>
        <div className="text-zinc-300">{icon}</div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <Sparkline values={sparklineValues} color="#18181b" label={`${label} trend`} />
        <span className="text-[11px] text-zinc-400">7-day trend</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Service Analytics</h1>
        <p className="text-xs sm:text-sm text-zinc-500">Monitor service execution metrics and executor performance</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {metricCard('Completed Services', analytics?.completedServices || 0, <Wrench className="w-8 h-8" />, kpiTrends.completed)}
        {metricCard('Failed Services', analytics?.failedServices || 0, <AlertCircle className="w-8 h-8" />, kpiTrends.failed)}
        {metricCard('Active Services', analytics?.activeServices || 0, <TrendingUp className="w-8 h-8" />, kpiTrends.active)}
        {metricCard('Total Executors', analytics?.totalExecutors || 0, <Users className="w-8 h-8" />, kpiTrends.totalExecutors)}
        {metricCard('Active Executors', analytics?.activeExecutors || 0, <Users className="w-8 h-8" />, kpiTrends.activeExecutors)}
        {metricCard('Completion Rate', `${analytics?.completionRate || 0}%`, <TrendingUp className="w-8 h-8" />, kpiTrends.completionRate)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-zinc-900 mb-4">Weekly Service Trend</h3>
          <div className="space-y-3">
            {serviceTrendData.map((row) => (
              <div key={row.date} className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-2 text-xs text-zinc-500 font-medium">{row.date}</div>
                <div className="col-span-8 h-2 rounded-full bg-zinc-100 overflow-hidden flex">
                  <div className="bg-zinc-900" style={{ width: `${Math.min(100, row.completed)}%` }} />
                  <div className="bg-zinc-400" style={{ width: `${Math.min(100, row.failed * 3)}%` }} />
                </div>
                <div className="col-span-2 text-xs text-zinc-500 text-right">{row.completed} / {row.failed}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-zinc-900 mb-4">Service Status Distribution</h3>
          <div className="space-y-4">
            {serviceStatusData.map((entry) => (
              <div key={entry.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-zinc-700 font-medium">{entry.name}</span>
                  <span className="text-zinc-500">{entry.value}</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                  <div className="h-full rounded-full bg-zinc-900" style={{ width: `${Math.min(100, entry.value * 2)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm lg:col-span-2">
          <h3 className="text-base font-bold text-zinc-900 mb-4">Zone Performance</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {executorPerformanceData.map((row) => (
              <div key={row.zone} className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                <p className="text-zinc-500 text-xs font-semibold uppercase">{row.zone}</p>
                <p className="mt-2 text-xl font-bold text-zinc-900">{row.completed}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{row.active} active</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <h3 className="font-bold text-zinc-900 text-sm mb-3">Average Metrics</h3>
          <div className="space-y-1.5 text-xs text-zinc-700">
            <p>Avg Service Time: <strong className="text-zinc-900">38 mins</strong></p>
            <p>Avg Rating: <strong className="text-zinc-900">4.7/5.0</strong></p>
            <p>Jobs/Executor: <strong className="text-zinc-900">14/day</strong></p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <h3 className="font-bold text-zinc-900 text-sm mb-3">Top Executors</h3>
          <div className="space-y-1.5 text-xs text-zinc-700">
            <p>SRV-2026-0001 <strong className="text-zinc-900">95%</strong></p>
            <p>SRV-2026-0003 <strong className="text-zinc-900">91%</strong></p>
            <p>SRV-2026-0005 <strong className="text-zinc-900">88%</strong></p>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <h3 className="font-bold text-zinc-900 text-sm mb-3">Alerts</h3>
          <div className="space-y-1.5 text-xs text-zinc-600">
            <p className="text-zinc-900">• 2 executors below target</p>
            <p className="text-zinc-900">• 4 unfinished services today</p>
            <p className="text-zinc-500">• Peak hours: 1-4 PM</p>
          </div>
        </div>
      </div>
    </div>
  );
}
