'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, Wrench, AlertCircle, Users, Clock, Star } from 'lucide-react';
import { Sparkline } from '../../../../components/ui/Sparkline';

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
    { name: 'Completed', value: analytics?.completedServices || 0, color: '#10b981' },
    { name: 'Failed', value: analytics?.failedServices || 0, color: '#ef4444' },
    { name: 'Active', value: analytics?.activeServices || 0, color: '#3b82f6' },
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
        <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  const metricCard = (label: string, value: string | number, accent: string, icon: React.ReactNode) => (
    <div className={`bg-gradient-to-br ${accent} border border-white/10 rounded-xl p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">{label}</p>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
        </div>
        <div className="text-white/35">{icon}</div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <Sparkline values={label === 'Completed Services' ? kpiTrends.completed : label === 'Failed Services' ? kpiTrends.failed : label === 'Active Services' ? kpiTrends.active : label === 'Total Executors' ? kpiTrends.totalExecutors : label === 'Active Executors' ? kpiTrends.activeExecutors : kpiTrends.completionRate} color={label === 'Failed Services' ? '#f87171' : label === 'Active Services' ? '#60a5fa' : label === 'Completion Rate' ? '#818cf8' : '#34d399'} label={`${label} trend`} />
        <span className="text-xs text-white/60">7-day trend</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Service Analytics</h1>
        <p className="text-slate-400">Monitor service execution metrics and executor performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {metricCard('Completed Services', analytics?.completedServices || 0, 'from-emerald-500/10 to-green-500/10', <Wrench className="w-12 h-12" />)}
        {metricCard('Failed Services', analytics?.failedServices || 0, 'from-red-500/10 to-rose-500/10', <AlertCircle className="w-12 h-12" />)}
        {metricCard('Active Services', analytics?.activeServices || 0, 'from-blue-500/10 to-cyan-500/10', <TrendingUp className="w-12 h-12" />)}
        {metricCard('Total Executors', analytics?.totalExecutors || 0, 'from-purple-500/10 to-pink-500/10', <Users className="w-12 h-12" />)}
        {metricCard('Active Executors', analytics?.activeExecutors || 0, 'from-yellow-500/10 to-orange-500/10', <Users className="w-12 h-12" />)}
        {metricCard('Completion Rate', `${analytics?.completionRate || 0}%`, 'from-indigo-500/10 to-blue-500/10', <TrendingUp className="w-12 h-12" />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Weekly Service Trend</h3>
          <div className="space-y-3">
            {serviceTrendData.map((row) => (
              <div key={row.date} className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-2 text-sm text-slate-400">{row.date}</div>
                <div className="col-span-8 h-3 rounded-full bg-slate-700/50 overflow-hidden flex">
                  <div className="bg-emerald-500/80" style={{ width: `${Math.min(100, row.completed)}%` }} />
                  <div className="bg-red-500/80" style={{ width: `${Math.min(100, row.failed * 3)}%` }} />
                </div>
                <div className="col-span-2 text-xs text-slate-400 text-right">{row.completed} / {row.failed}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Service Status Distribution</h3>
          <div className="space-y-4">
            {serviceStatusData.map((entry) => (
              <div key={entry.name}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-300">{entry.name}</span>
                  <span className="text-slate-400">{entry.value}</span>
                </div>
                <div className="h-3 rounded-full bg-slate-700/50 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, entry.value * 2)}%`, backgroundColor: entry.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Zone Performance</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {executorPerformanceData.map((row) => (
              <div key={row.zone} className="rounded-lg border border-slate-700/50 bg-slate-900/40 p-4">
                <p className="text-slate-300 font-medium">{row.zone}</p>
                <p className="mt-3 text-2xl font-bold text-slate-100">{row.completed}</p>
                <p className="text-xs text-slate-400 mt-1">{row.active} active</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Average Metrics</h3>
          <div className="space-y-2 text-sm">
            <p className="text-slate-300">Avg Service Time: <strong>38 mins</strong></p>
            <p className="text-slate-300">Avg Rating: <strong>4.7/5.0</strong></p>
            <p className="text-slate-300">Jobs/Executor: <strong>14/day</strong></p>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Top Executors</h3>
          <div className="space-y-2 text-sm">
            <p className="text-slate-300">SRV-2026-0001 <strong className="text-green-400">95%</strong></p>
            <p className="text-slate-300">SRV-2026-0003 <strong className="text-green-400">91%</strong></p>
            <p className="text-slate-300">SRV-2026-0005 <strong className="text-green-400">88%</strong></p>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Alerts</h3>
          <div className="space-y-2 text-sm">
            <p className="text-yellow-300">• 2 executors below target</p>
            <p className="text-red-300">• 4 unfinished services today</p>
            <p className="text-blue-300">• Peak hours: 1-4 PM</p>
          </div>
        </div>
      </div>
    </div>
  );
}
