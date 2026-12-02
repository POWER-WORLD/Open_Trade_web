"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Users,
  Store,
  ShoppingBag,
  ShoppingCart,
  CalendarCheck,
  DollarSign,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DashboardChartsSkeleton, type MonthlyTrendPoint } from '@/components/dashboard/DashboardChartsSkeleton';
import { adminFetchJson } from '@/lib/adminClient';

const DashboardCharts = dynamic(() => import('@/components/dashboard/DashboardCharts'), {
  ssr: false,
  loading: () => <DashboardChartsSkeleton />,
});

interface DashboardStats {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  totalOrders: number;
  totalBookings: number;
  totalRevenue: number;
}

interface AnalyticsResponse {
  summary?: Partial<DashboardStats>;
  monthlyTrends?: MonthlyTrendPoint[];
  error?: string;
}

type StatsResponse = Partial<DashboardStats> & { error?: string };

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalSellers: 0,
    totalBuyers: 0,
    totalOrders: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });

  const [trends, setTrends] = useState<MonthlyTrendPoint[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const activeControllerRef = useRef<AbortController | null>(null);

  const loadDashboardData = useCallback(async (bypassCache = false) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setIsRefreshing(true);
    try {
      const [statsRes, analyticsRes] = await Promise.allSettled([
        adminFetchJson<StatsResponse>('/api/admin/stats', {
          signal: controller.signal,
          bypassCache,
        }),
        adminFetchJson<AnalyticsResponse>('/api/admin/analytics', {
          signal: controller.signal,
          bypassCache,
        }),
      ]);

      if (controller.signal.aborted) return;

      if (statsRes.status === 'fulfilled' && statsRes.value && !statsRes.value.error) {
        setStats((prev) => ({
          ...prev,
          ...statsRes.value,
        }));
      }

      if (analyticsRes.status === 'fulfilled' && analyticsRes.value && !analyticsRes.value.error) {
        const aData = analyticsRes.value;
        if (aData.summary) {
          setStats((prev) => ({
            ...prev,
            ...aData.summary,
          }));
        }
        if (Array.isArray(aData.monthlyTrends) && aData.monthlyTrends.length > 0) {
          setTrends(aData.monthlyTrends);
        }
      }
    } catch {
      // Maintain defaults gracefully if backend is loading
    } finally {
      if (!controller.signal.aborted) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitial() {
      try {
        const [statsRes, analyticsRes] = await Promise.allSettled([
          adminFetchJson<StatsResponse>('/api/admin/stats', { signal: controller.signal }),
          adminFetchJson<AnalyticsResponse>('/api/admin/analytics', { signal: controller.signal }),
        ]);

        if (controller.signal.aborted) return;

        if (statsRes.status === 'fulfilled' && statsRes.value && !statsRes.value.error) {
          setStats((prev) => ({
            ...prev,
            ...statsRes.value,
          }));
        }

        if (analyticsRes.status === 'fulfilled' && analyticsRes.value && !analyticsRes.value.error) {
          const aData = analyticsRes.value;
          if (aData.summary) {
            setStats((prev) => ({
              ...prev,
              ...aData.summary,
            }));
          }
          if (Array.isArray(aData.monthlyTrends) && aData.monthlyTrends.length > 0) {
            setTrends(aData.monthlyTrends);
          }
        }
      } catch {
        // Maintain defaults gracefully if backend is loading
      }
    }

    void loadInitial();

    return () => {
      controller.abort();
      activeControllerRef.current?.abort();
    };
  }, []);

  const cards = [
    { title: 'Total Revenue', value: `$${(stats.totalRevenue / 1000).toFixed(1)}k`, icon: DollarSign },
    { title: 'Total Orders', value: stats.totalOrders.toLocaleString(), icon: ShoppingCart },
    { title: 'Total Users', value: stats.totalUsers.toLocaleString(), icon: Users },
    { title: 'Total Buyers', value: stats.totalBuyers.toLocaleString(), icon: ShoppingBag },
    { title: 'Total Sellers', value: stats.totalSellers.toLocaleString(), icon: Store },
    { title: 'Total Bookings', value: stats.totalBookings.toLocaleString(), icon: CalendarCheck },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <SectionHeader
        breadcrumbs={[{ label: 'Dashboard' }]}
        icon={Activity}
        title="Operations & Analytics Dashboard"
        subtitle="Real-time platform telemetry, revenue trajectories, order velocity, and ecosystem performance."
        badge={
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>Live Telemetry</span>
          </div>
        }
        actions={
          <button
            type="button"
            onClick={() => void loadDashboardData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shadow-2xs cursor-pointer transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        }
      />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {cards.map((card, i) => (
          <div
            key={i}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-zinc-200 shadow-xs relative overflow-hidden group hover:border-zinc-300 hover:shadow-sm transition-all"
          >
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">{card.title}</p>
                <h3 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">{card.value}</h3>
              </div>
              <div className="w-9 h-9 rounded-xl bg-zinc-100 flex items-center justify-center border border-zinc-200">
                <card.icon className="w-4 h-4 text-zinc-900" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <DashboardCharts trends={trends} />
    </div>
  );
}
