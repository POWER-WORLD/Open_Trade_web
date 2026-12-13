'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardService } from '@/services/dashboardService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Activity, Users, Award, DollarSign, Star, ShoppingCart
} from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';

const AnalyticsPerformancePage: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const isServices = currentUser?.shop_type === 'services';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [page, setPage] = useState(1);

  const fetchStats = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getDashboardStats({ token });
      if (res?.status === 'success') {
        setDashboardData(res.data);
      } else {
        setError(res?.message || 'Failed to load performance metrics');
      }
    } catch (err: any) {
      console.error('Failed to load performance metrics:', err);
      setError(err?.message || 'Failed to load performance metrics');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const summary = useMemo(() => {
    const totalRev = Number(dashboardData?.financials?.totalEarnings || 0);
    const totalTransactions = isServices
      ? Number(dashboardData?.bookings?.totalBookings || 0)
      : Number(dashboardData?.orders?.totalOrders || 0);
    const avgCsat = Number(dashboardData?.reviews?.averageRating || 0);
    const totalReviews = Number(dashboardData?.reviews?.totalReviews || 0);

    return {
      totalRev,
      totalTransactions,
      avgCsat: Math.round(avgCsat * 10) / 10,
      totalReviews
    };
  }, [dashboardData, isServices]);

  const performanceRows = useMemo(() => {
    const list = dashboardData?.financials?.chartData;
    if (!Array.isArray(list) || list.length === 0) return [];

    return list.map((item: any, idx: number) => ({
      id: idx + 1,
      date: item.date || '—',
      revenue: Number(item.earnings || item.amount || 0),
      count: Number(item.count || 1)
    }));
  }, [dashboardData]);

  const columns = [
    { key: 'date', label: 'Timeline Date', sortable: true },
    { 
      key: 'revenue', 
      label: 'Collected Gross', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-800">{formatCurrency(row.revenue)}</span>
    },
    { 
      key: 'count', 
      label: isServices ? 'Bookings Completed' : 'Orders Fulfilled', 
      sortable: true 
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Performance Metrics"
        subtitle="Analyze digital storefront conversions, customer satisfaction scores, and operational performance metrics."
        onRefresh={fetchStats}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/analytics">Revenue Analytics</Link>
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchStats} retrying={loading} compact />
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Gross Collections"
          value={formatCurrency(summary.totalRev)}
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="All-time fulfilled transaction revenue"
        />
        <MetricCard
          label={isServices ? 'Bookings Completed' : 'Orders Fulfilled'}
          value={summary.totalTransactions}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Total completed client checkouts"
        />
        <MetricCard
          label="Satisfaction (CSAT)"
          value={summary.avgCsat > 0 ? `${summary.avgCsat} ★` : 'N/A'}
          icon={Star}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper={`${summary.totalReviews} customer reviews`}
        />
        <MetricCard
          label="Review Sentiment"
          value={summary.avgCsat >= 4 ? 'Positive' : summary.avgCsat > 0 ? 'Moderate' : 'No Feedback'}
          icon={Award}
          colorClass="bg-gradient-to-br from-purple-50/50 to-purple-100/50 border-purple-200/60"
          helper="Based on genuine client ratings"
        />
      </div>

      {/* Daily Performance Log Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Performance Ledger</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Daily records of fulfilled customer purchases and revenue collection.</p>
        </CardHeader>
        <CardContent>
          {performanceRows.length === 0 && !loading ? (
            <EmptyState
              icon={Activity}
              title="No performance records logged yet"
              description="Completed orders and client bookings will automatically generate timeline performance entries here."
              compact
            />
          ) : (
            <DataTable
              columns={columns}
              data={performanceRows}
              loading={loading}
              pagination={{
                page,
                limit: 10,
                total: performanceRows.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsPerformancePage;
