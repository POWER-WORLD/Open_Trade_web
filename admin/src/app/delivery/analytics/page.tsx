/**
 * Delivery Analytics Dashboard
 * Comprehensive operational metrics and performance analytics
 */

'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, Package, AlertCircle, Users, Clock, Star } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Sparkline } from '../../../../components/ui/Sparkline';

interface AnalyticsData {
  completedDeliveries: number;
  failedDeliveries: number;
  activeDeliveries: number;
  totalAgents: number;
  activeAgents: number;
  completionRate: number;
}

export default function DeliveryAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/admin/delivery/analytics');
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

  // Mock data for charts
  const deliveryTrendData = [
    { date: 'Mon', completed: 45, failed: 5 },
    { date: 'Tue', completed: 52, failed: 3 },
    { date: 'Wed', completed: 48, failed: 6 },
    { date: 'Thu', completed: 61, failed: 4 },
    { date: 'Fri', completed: 55, failed: 7 },
    { date: 'Sat', completed: 67, failed: 5 },
    { date: 'Sun', completed: 42, failed: 8 },
  ];

  const deliveryStatusData = [
    { name: 'Completed', value: analytics?.completedDeliveries || 0, color: '#10b981' },
    { name: 'Failed', value: analytics?.failedDeliveries || 0, color: '#ef4444' },
    { name: 'Active', value: analytics?.activeDeliveries || 0, color: '#3b82f6' },
  ];

  const agentPerformanceData = [
    { region: 'North', completed: 234, active: 12 },
    { region: 'South', completed: 198, active: 10 },
    { region: 'East', completed: 212, active: 11 },
    { region: 'West', completed: 245, active: 13 },
    { region: 'Central', completed: 167, active: 8 },
  ];

  const kpiTrends = {
    completed: [18, 24, 21, 30, 28, 34, 32],
    failed: [4, 2, 5, 3, 6, 4, 5],
    active: [22, 25, 24, 27, 29, 28, 30],
    totalAgents: [44, 45, 46, 47, 48, 49, 50],
    activeAgents: [31, 32, 34, 33, 35, 36, 37],
    completionRate: [86, 88, 87, 90, 89, 91, 92],
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Delivery Analytics</h1>
        <p className="text-slate-400">Monitor comprehensive delivery operational metrics</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-300 text-sm font-medium">Completed Deliveries</p>
              <p className="text-3xl font-bold text-green-200 mt-2">{analytics?.completedDeliveries}</p>
            </div>
            <Package className="w-12 h-12 text-green-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.completed} color="#34d399" label="Completed deliveries trend" />
            <span className="text-xs text-green-200/70">7-day trend</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500/10 to-rose-500/10 border border-red-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-300 text-sm font-medium">Failed Deliveries</p>
              <p className="text-3xl font-bold text-red-200 mt-2">{analytics?.failedDeliveries}</p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.failed} color="#f87171" label="Failed deliveries trend" />
            <span className="text-xs text-red-200/70">7-day trend</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-300 text-sm font-medium">Active Deliveries</p>
              <p className="text-3xl font-bold text-blue-200 mt-2">{analytics?.activeDeliveries}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-blue-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.active} color="#60a5fa" label="Active deliveries trend" />
            <span className="text-xs text-blue-200/70">7-day trend</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-300 text-sm font-medium">Total Agents</p>
              <p className="text-3xl font-bold text-purple-200 mt-2">{analytics?.totalAgents}</p>
            </div>
            <Users className="w-12 h-12 text-purple-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.totalAgents} color="#c084fc" label="Total agents trend" />
            <span className="text-xs text-purple-200/70">7-day trend</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-300 text-sm font-medium">Active Agents</p>
              <p className="text-3xl font-bold text-yellow-200 mt-2">{analytics?.activeAgents}</p>
            </div>
            <Users className="w-12 h-12 text-yellow-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.activeAgents} color="#fbbf24" label="Active agents trend" />
            <span className="text-xs text-yellow-200/70">7-day trend</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-500/10 to-blue-500/10 border border-indigo-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-300 text-sm font-medium">Completion Rate</p>
              <p className="text-3xl font-bold text-indigo-200 mt-2">{analytics?.completionRate}%</p>
            </div>
            <TrendingUp className="w-12 h-12 text-indigo-500/30" />
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <Sparkline values={kpiTrends.completionRate} color="#818cf8" label="Completion rate trend" />
            <span className="text-xs text-indigo-200/70">7-day trend</span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delivery Trend */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Weekly Delivery Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={deliveryTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#404d66" />
              <XAxis stroke="#71849e" />
              <YAxis stroke="#71849e" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
              <Legend />
              <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} />
              <Line type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Delivery Status Distribution */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Delivery Status Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={deliveryStatusData} cx="50%" cy="50%" labelLine={false} label={(entry) => `${entry.name}: ${entry.value}`} outerRadius={80}>
                {deliveryStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Regional Performance */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">Regional Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={agentPerformanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#404d66" />
              <XAxis stroke="#71849e" />
              <YAxis stroke="#71849e" />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
              <Legend />
              <Bar dataKey="completed" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              <Bar dataKey="active" fill="#fbbf24" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Average Metrics</h3>
          <div className="space-y-2 text-sm">
            <p className="text-slate-300">Avg Delivery Time: <strong>45 mins</strong></p>
            <p className="text-slate-300">Avg Rating: <strong>4.6/5.0</strong></p>
            <p className="text-slate-300">Deliveries/Agent: <strong>18/day</strong></p>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Top Performers</h3>
          <div className="space-y-2 text-sm">
            <p className="text-slate-300">DLV-2026-0001 <strong className="text-green-400">92%</strong></p>
            <p className="text-slate-300">DLV-2026-0003 <strong className="text-green-400">89%</strong></p>
            <p className="text-slate-300">DLV-2026-0005 <strong className="text-green-400">87%</strong></p>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="font-semibold text-slate-100 mb-3">Alerts</h3>
          <div className="space-y-2 text-sm">
            <p className="text-yellow-300">• 3 agents below target</p>
            <p className="text-red-300">• 2 failed deliveries today</p>
            <p className="text-blue-300">• Peak hours: 2-5 PM</p>
          </div>
        </div>
      </div>
    </div>
  );
}
