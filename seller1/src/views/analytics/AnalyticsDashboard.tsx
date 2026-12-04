import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { dashboardService } from '@/services/dashboardService';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, DollarSign, ShoppingCart, CreditCard, Layers, AlertCircle
} from 'lucide-react';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

const AnalyticsDashboard: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const isServices = currentUser?.shop_type === 'services';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const fetchStats = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getDashboardStats({ token });
      if (res?.status === 'success') {
        setDashboardData(res.data);
      } else {
        setError(res?.message || 'Failed to load analytics dashboard stats');
      }
    } catch (err: any) {
      console.error('Failed to load analytics dashboard stats:', err);
      setError(err?.message || 'Failed to load analytics dashboard stats');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const rawChartData = useMemo(() => {
    const list = dashboardData?.financials?.chartData;
    if (!Array.isArray(list)) return [];
    return list.map((item: any) => ({
      date: item.date || '—',
      revenue: Number(item.earnings || item.amount || 0)
    }));
  }, [dashboardData]);

  // Compute stats from real data
  const stats = useMemo(() => {
    const totalRevenue = Number(dashboardData?.financials?.totalEarnings || 0);
    const totalOrders = isServices
      ? Number(dashboardData?.bookings?.totalBookings || 0)
      : Number(dashboardData?.orders?.totalOrders || 0);
    const avgValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      totalRevenue,
      totalOrders,
      avgValue
    };
  }, [dashboardData, isServices]);

  // Real category breakdown from catalog stats
  const categoryData = useMemo(() => {
    const categories: Array<{ name: string; value: number }> = [];
    if (isServices) {
      const srvTotal = Number(dashboardData?.services?.total || 0);
      if (srvTotal > 0) {
        categories.push({ name: 'Active Services', value: Number(dashboardData?.services?.active || 0) });
      }
    } else {
      const prdTotal = Number(dashboardData?.products?.total || 0);
      if (prdTotal > 0) {
        categories.push({ name: 'In Stock Products', value: Number(dashboardData?.products?.inStock || prdTotal) });
        if (Number(dashboardData?.products?.outOfStock || 0) > 0) {
          categories.push({ name: 'Out of Stock', value: Number(dashboardData?.products?.outOfStock) });
        }
      }
    }
    return categories;
  }, [dashboardData, isServices]);

  // Table transaction data from real recentTransactions
  const rawTxns = dashboardData?.financials?.recentTransactions || [];
  const tableData = useMemo(() => {
    if (!Array.isArray(rawTxns)) return [];
    return rawTxns
      .map((item: any, idx: number) => ({
        id: item.transaction_id || `txn_${idx + 1}`,
        date: item.created_at ? formatDateTime(item.created_at) : '—',
        revenue: Number(item.amount || 0),
        type: item.type || 'order_earnings',
        referenceId: item.reference_id || '—',
        paymentMethod: item.payment_method || 'Internal Gateway',
        status: item.status || 'completed'
      }))
      .filter((row: any) => {
        const matchesSearch =
          row.date.toLowerCase().includes(search.toLowerCase()) ||
          row.referenceId.toLowerCase().includes(search.toLowerCase()) ||
          row.paymentMethod.toLowerCase().includes(search.toLowerCase());
        const matchesPayment = paymentFilter === 'all' || row.paymentMethod === paymentFilter;
        return matchesSearch && matchesPayment;
      });
  }, [rawTxns, search, paymentFilter]);

  const columns = [
    { key: 'date', label: 'Date', sortable: true },
    {
      key: 'referenceId',
      label: 'Reference ID',
      render: (row: any) => <span className="font-mono text-xs">{row.referenceId}</span>
    },
    {
      key: 'revenue',
      label: 'Amount',
      sortable: true,
      render: (row: any) => (
        <span className="font-semibold text-slate-900">{formatCurrency(row.revenue)}</span>
      )
    },
    {
      key: 'paymentMethod',
      label: 'Payment Gateway',
      render: (row: any) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800">
          <CreditCard className="w-3.5 h-3.5" />
          {row.paymentMethod}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
          {row.status}
        </span>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Revenue Analytics"
        subtitle="Monitor cash flows, analyze sales channels, track earnings history, and drill down into daily operational performance metrics."
        onRefresh={fetchStats}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link to="/seller/reports">Generate Report</Link>
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchStats} retrying={loading} compact />
      )}

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          label="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Lifetime gross sales"
        />
        <MetricCard
          label={isServices ? 'Bookings Completed' : 'Orders Fulfilled'}
          value={stats.totalOrders}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Total completed checkouts"
        />
        <MetricCard
          label={isServices ? 'Average Booking Value' : 'Average Order Value'}
          value={formatCurrency(stats.avgValue)}
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Revenue per transaction"
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend Area Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle>Earnings Trend</CardTitle>
              <p className="text-xs text-slate-500 mt-1">Timeline of customer payments and revenue collection.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-500" />
              <span className="text-xs font-medium text-slate-600">Revenue</span>
            </div>
          </CardHeader>
          <CardContent className="h-[320px]">
            {rawChartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <TrendingUp className="w-8 h-8 mb-2 stroke-1" />
                No revenue records recorded in the selected period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={rawChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                    }}
                    formatter={(value: any) => [formatCurrency(value), 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Catalog Distribution Donut Chart */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>{isServices ? 'Service Catalog' : 'Product Catalog'}</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Item distribution in your store portfolio.</p>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[320px]">
            {categoryData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Layers className="w-8 h-8 mb-2 stroke-1" />
                No catalog items active yet.
              </div>
            ) : (
              <>
                <div className="w-full h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => [value, 'Items']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full mt-4 grid grid-cols-2 gap-2 max-h-[100px] overflow-y-auto px-2">
                  {categoryData.map((item, index) => (
                    <div key={item.name} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-[11px] font-medium text-slate-600 truncate" title={item.name}>
                        {item.name}: {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transactions Details Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <p className="text-xs text-slate-500 mt-1">View revenue, payouts, and order reference records.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              aria-label="Search transactions by reference ID or date"
              placeholder="Search reference ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-4 py-2 border border-input bg-background rounded-xl text-xs outline-none transition focus:border-primary w-full sm:w-[200px]"
            />
          </div>
        </CardHeader>
        <CardContent>
          {tableData.length === 0 && !loading ? (
            <EmptyState
              icon={CreditCard}
              title="No transaction history recorded yet"
              description="Recent transactions matching your filter will appear here."
              compact
            />
          ) : (
            <DataTable
              columns={columns}
              data={tableData}
              loading={loading}
              pagination={{
                page,
                limit: 8,
                total: tableData.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsDashboard;
