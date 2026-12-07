import React, { useEffect, useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardService } from '@/services/dashboardService';
import { isAbortError } from '@/services/apiClient';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { 
  Package, ShoppingCart, TrendingUp, Users, Calendar, 
  MapPin, Clock, CheckCircle, AlertCircle, Plus, Eye, 
  Settings, DollarSign, Star, ChevronRight, Inbox,
  TrendingDown, ShieldCheck, Wallet
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SkeletonCard, SkeletonLoader } from '@/components/ui/skeleton-loader';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  CartesianGrid
} from 'recharts';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PageHeader';
import { cn } from '@/lib/utils';
import { normalizeSpaceType } from '@/config/sidebarConfig';

const DashboardOverviewPage: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days'>('30days');
  const [chartType, setChartType] = useState<'revenue' | 'volume'>('revenue');
  const [hybridTab, setHybridTab] = useState<'orders' | 'bookings'>('orders');

  const fetchStats = async (showToast = false, signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError(null);
      const res = await dashboardService.getDashboardStats({ token, signal });
      if (signal?.aborted) return;
      if (res && res.status === 'success') {
        setStats(res.data);
        if (showToast) {
          toast.success('Dashboard metrics refreshed!');
        }
      } else {
        throw new Error(res?.message || 'Failed to fetch dashboard data');
      }
    } catch (err: any) {
      if (isAbortError(err) || signal?.aborted) return;
      console.error('[DashboardOverview] Failed to fetch dashboard stats:', err);
      const message = err?.message || 'Could not update dashboard data';
      setError(message);
      toast.error(message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetchStats(false, controller.signal);
    return () => controller.abort();
  }, [token]);

  // 1. Process Chart data based on Date Range
  const rawChartData = stats?.financials?.chartData || [];
  
  const chartData = useMemo(() => {
    if (!Array.isArray(rawChartData)) return [];

    if (dateRange === 'today') {
      const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const foundToday = rawChartData.find((d: any) => d && d.date === todayStr);
      if (!foundToday) return [];
      return [
        {
          date: todayStr,
          earnings: Number(foundToday.earnings) || 0,
          count: Number(foundToday.count) || 0
        }
      ];
    }

    const daysCount = dateRange === '7days' ? 7 : 30;
    const result = [];
    const now = new Date();

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      const found = rawChartData.find((item: any) => item && item.date === dateStr);
      result.push({
        date: dateStr,
        earnings: found ? (Number(found.earnings) || 0) : 0,
        count: found ? (Number(found.count) || 0) : 0
      });
    }
    return result;
  }, [rawChartData, dateRange]);

  const statsSummary = useMemo(() => {
    if (!stats) return { totalEarnings: 0, orderVolume: 0 };
    const earningsSum = chartData.reduce((acc: number, cur: any) => acc + (cur.earnings || 0), 0);
    return {
      totalEarnings: earningsSum
    };
  }, [stats, chartData]);

  // 2. Status Badges Styling Helpers
  const getOrderStatusColor = (status: string) => {
    const s = status.toLowerCase();
    if (['delivered', 'completed'].includes(s)) return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    if (['pending', 'awaiting_payment'].includes(s)) return 'bg-amber-50 text-amber-700 border-amber-100';
    if (['processing', 'confirmed', 'packed', 'pickup_requested', 'executor_assigned'].includes(s)) return 'bg-blue-50 text-blue-700 border-blue-100';
    if (['shipped', 'out_for_delivery', 'in_progress'].includes(s)) return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    return 'bg-rose-50 text-rose-700 border-rose-100';
  };

  const getTransactionTypeColor = (type: string) => {
    if (type.includes('earnings') || type === 'credit') return 'text-emerald-600 font-semibold';
    if (type === 'payout' || type === 'debit') return 'text-rose-600 font-semibold';
    return 'text-slate-600';
  };

  const spaceType = normalizeSpaceType(
    stats?.shop_type ||
    currentUser?.shop_type ||
    'goods'
  );
  const shopName = currentUser?.shop_name || stats?.shop_name || 'My Shop';

  return (
    <>
      <Helmet>
        <title>Dashboard Overview - Seller Dashboard</title>
      </Helmet>

      <main className="space-y-6 pb-12 animate-in fade-in duration-500">
        
        {/* Unified Header */}
        <PageHeader
          title="Dashboard Overview"
          subtitle={`Welcome back, ${currentUser?.full_name || 'Seller'}! Performance analytics, feeds, and catalog snapshot for ${shopName}.`}
          variant="gradient"
          onRefresh={() => fetchStats(true)}
          isRefreshing={loading}
          actions={
            <nav aria-label="Dashboard Date Filter" className="inline-flex rounded-xl bg-muted p-1 border border-border">
              {(['today', '7days', '30days'] as const).map((range) => (
                <button
                  id={`dashboard-range-btn-${range}`}
                  key={range}
                  type="button"
                  aria-pressed={dateRange === range}
                  onClick={() => setDateRange(range)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-all ${
                    dateRange === range
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {range === 'today' ? 'Today' : range === '7days' ? '7D' : '30D'}
                </button>
              ))}
            </nav>
          }
        />

        {error && (
          <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => fetchStats(false)} className="self-start sm:self-auto rounded-xl">
              Retry
            </Button>
          </div>
        )}

        {/* Overview Visual Graph and catalog status */}
        <section aria-label="Performance and Catalog Insights" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          
          {/* Performance chart card */}
          <Card className="lg:col-span-2 shadow-sm border-slate-200 bg-white rounded-3xl overflow-hidden relative">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100 bg-slate-50/20 px-6 py-5">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">Performance Trends</CardTitle>
                <span className="text-xs text-muted-foreground">
                  Daily visual representation of earnings and volumes (Sum: {formatCurrency(statsSummary.totalEarnings)})
                </span>
              </div>
              <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg border border-border">
                <button
                  id="dashboard-chart-revenue-btn"
                  type="button"
                  aria-pressed={chartType === 'revenue'}
                  onClick={() => setChartType('revenue')}
                  className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                    chartType === 'revenue' ? 'bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Earnings
                </button>
                <button
                  id="dashboard-chart-volume-btn"
                  type="button"
                  aria-pressed={chartType === 'volume'}
                  onClick={() => setChartType('volume')}
                  className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                    chartType === 'volume' ? 'bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Orders
                </button>
              </div>
            </CardHeader>
            
            <CardContent className="p-6 relative">
              <div className="h-[290px] w-full">
                {loading && !stats ? (
                  <div className="h-full flex items-center justify-center p-4">
                    <SkeletonLoader variant="rectangle" className="h-full w-full rounded-2xl animate-pulse bg-slate-100" />
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-sm">
                    <Inbox className="w-10 h-10 mb-2 stroke-[1.5] text-muted-foreground/60" aria-hidden="true" />
                    <span>No earnings records found for this period.</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === 'revenue' ? (
                       <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                        <ChartTooltip 
                          contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} 
                          formatter={(val: number) => [formatCurrency(val), 'Revenue']}
                        />
                        <Area type="monotone" dataKey="earnings" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorEarnings)" />
                      </AreaChart>
                    ) : (
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                        <ChartTooltip 
                          contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                          formatter={(val: number) => [val, 'Volume']}
                        />
                        <Bar dataKey="count" fill="#14B8A6" radius={[4, 4, 0, 0]} barSize={16} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Catalog snapshot */}
          <Card className="shadow-sm border-slate-200 bg-white rounded-3xl overflow-hidden relative">
            <CardHeader className="pb-4 border-b border-border bg-muted/20 px-6 py-5">
              <CardTitle className="text-lg font-bold text-foreground">Catalog Snapshot</CardTitle>
              <span className="text-xs text-muted-foreground">Distribution of listed items</span>
            </CardHeader>
            
            <CardContent className="p-6 space-y-6">
              {loading && !stats ? (
                <div className="space-y-4 py-8">
                  <div className="space-y-2"><SkeletonLoader variant="title" /><SkeletonLoader variant="text" /></div>
                  <div className="space-y-2"><SkeletonLoader variant="title" /><SkeletonLoader variant="text" /></div>
                </div>
              ) : (
                <>
                  {/* Products catalog status */}
                  {(spaceType === 'goods' || spaceType === 'hybrid_seller') && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm font-semibold">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Package className="w-4.5 h-4.5 text-blue-500" />
                          <span>Product Catalog</span>
                        </div>
                        <span className="text-slate-900">{stats?.products?.total || 0} Listed</span>
                      </div>
                      
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div 
                          className="bg-emerald-500 h-full" 
                          style={{ width: `${stats?.products?.total ? (stats.products.active / stats.products.total) * 100 : 0}%` }}
                        />
                        <div 
                          className="bg-slate-300 h-full" 
                          style={{ width: `${stats?.products?.total ? (stats.products.inactive / stats.products.total) * 100 : 0}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-xs font-bold text-muted-foreground">
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-emerald-500 rounded-full" /> {stats?.products?.active || 0} Active</span>
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-slate-300 rounded-full" /> {stats?.products?.inactive || 0} Inactive</span>
                      </div>
                      <div className="pt-1">
                        <Button asChild size="sm" variant="outline" className="w-full text-xs font-bold border-dashed border-slate-300 text-slate-600 hover:border-slate-400">
                          <Link to="/seller/products/add">
                            <Plus className="w-3.5 h-3.5 mr-1" /> Add Products
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Services catalog status */}
                  {(spaceType === 'services' || spaceType === 'hybrid_seller') && (
                    <div className="space-y-3 pt-2">
                      <div className="flex justify-between items-center text-sm font-semibold">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Settings className="w-4.5 h-4.5 text-teal-500" />
                          <span>Services Catalog</span>
                        </div>
                        <span className="text-slate-900">{stats?.services?.total || 0} Listed</span>
                      </div>
                      
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div 
                          className="bg-teal-500 h-full" 
                          style={{ width: `${stats?.services?.total ? (stats.services.active / stats.services.total) * 100 : 0}%` }}
                        />
                        <div 
                          className="bg-slate-300 h-full" 
                          style={{ width: `${stats?.services?.total ? (stats.services.inactive / stats.services.total) * 100 : 0}%` }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-xs font-bold text-muted-foreground">
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-teal-500 rounded-full" /> {stats?.services?.active || 0} Active</span>
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-slate-300 rounded-full" /> {stats?.services?.inactive || 0} Inactive</span>
                      </div>
                      <div className="pt-1">
                        <Button asChild size="sm" variant="outline" className="w-full text-xs font-bold border-dashed border-slate-300 text-slate-600 hover:border-slate-400">
                          <Link to="/seller/services/add">
                            <Plus className="w-3.5 h-3.5 mr-1" /> Add Services
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Catalog Active Rate */}
                  <div className="pt-4 border-t border-border text-xs font-semibold text-muted-foreground flex justify-between items-center">
                    <span>Active Catalog Rate</span>
                    {(() => {
                      const totalCatalog = (stats?.products?.total || 0) + (stats?.services?.total || 0);
                      const activeCatalog = (stats?.products?.active || 0) + (stats?.services?.active || 0);
                      const activePct = totalCatalog > 0 ? Math.round((activeCatalog / totalCatalog) * 100) : 0;
                      return (
                        <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-100">
                          {totalCatalog > 0 ? `${activePct}% Active` : 'No items yet'}
                        </span>
                      );
                    })()}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Recent lists */}
        <section aria-label="Recent Customer Orders and Financial Activity" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          
          {/* Recent Orders or Bookings */}
          <Card className="shadow-sm border-slate-200 bg-white rounded-3xl overflow-hidden relative">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100 bg-slate-50/20 px-6 py-4">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  {spaceType === 'services'
                    ? 'Recent Service Bookings'
                    : spaceType === 'hybrid_seller'
                      ? (hybridTab === 'orders' ? 'Recent Customer Orders' : 'Recent Service Bookings')
                      : 'Recent Customer Orders'}
                </CardTitle>
                <span className="text-xs text-muted-foreground">Business events needing fulfillment</span>
              </div>
              <div className="flex items-center gap-2">
                {spaceType === 'hybrid_seller' && (
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setHybridTab('orders')}
                      className={cn(
                        "px-2.5 py-1 text-xs font-semibold rounded-md transition-all",
                        hybridTab === 'orders' ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      Orders
                    </button>
                    <button
                      type="button"
                      onClick={() => setHybridTab('bookings')}
                      className={cn(
                        "px-2.5 py-1 text-xs font-semibold rounded-md transition-all",
                        hybridTab === 'bookings' ? "bg-white text-teal-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      Bookings
                    </button>
                  </div>
                )}
                <Button asChild variant="ghost" size="sm" className="text-blue-600 font-bold hover:bg-blue-50 text-xs">
                  <Link to={
                    spaceType === 'services'
                      ? '/seller/bookings'
                      : spaceType === 'hybrid_seller'
                        ? (hybridTab === 'orders' ? '/seller/orders' : '/seller/bookings')
                        : '/seller/orders'
                  }>
                    View All <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              {loading && !stats ? (
                <div className="space-y-4 py-4">
                  <SkeletonLoader variant="text" /><SkeletonLoader variant="text" /><SkeletonLoader variant="text" />
                </div>
              ) : (
                <>
                  {/* Goods / Hybrid Orders Flow */}
                  {(spaceType === 'goods' || (spaceType === 'hybrid_seller' && hybridTab === 'orders')) && (
                    <div className="divide-y divide-slate-100">
                      {(!stats?.orders?.orders || stats.orders.orders.length === 0) ? (
                        <div className="py-8 text-center text-muted-foreground text-sm flex flex-col items-center justify-center">
                          <Inbox className="w-8 h-8 mb-2 text-muted-foreground/60" aria-hidden="true" />
                          <span>No customer orders placed yet.</span>
                        </div>
                      ) : (
                        stats.orders.orders.map((order: any) => {
                          const order_id = String(order.order_id || '');
                          const orderStatus = String(order.order_status || order.status || 'pending');
                          const orderAmount = Number(order.order_total_amount ?? order.total_amount ?? 0);
                          const safeAmount = Number.isFinite(orderAmount) ? orderAmount : 0;
                          const currency = String(order.order_currency || order.currency || 'INR');
                          const itemList = Array.isArray(order.order_items)
                            ? order.order_items
                            : Array.isArray(order.items)
                            ? order.items
                            : [];
                          const paymentMethod = String(order.order_payment_method || order.payment_method || 'cod').toUpperCase();
                          const paymentStatus = String(order.order_payment_status || order.payment_status || 'pending').replace(/_/g, ' ').toUpperCase();
                          return (
                            <div key={order_id} className="py-3 flex items-center justify-between hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-800">{order.order_number || `#${order_id.slice(0, 8)}`}</span>
                                  <Badge variant="default" className={`text-[10px] font-semibold px-2 py-0.2 ${getOrderStatusColor(orderStatus)}`}>
                                    {orderStatus}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-500 font-medium">
                                  {itemList.length || 1} item{itemList.length > 1 ? 's' : ''} • {formatDateTime(order.order_created_at || order.created_at)}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-extrabold text-slate-800">{formatCurrency(safeAmount, currency)}</span>
                                <p className="text-[10px] text-slate-500 font-medium uppercase">
                                  {paymentMethod} • {paymentStatus}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Services / Hybrid Bookings Flow */}
                  {(spaceType === 'services' || (spaceType === 'hybrid_seller' && hybridTab === 'bookings')) && (
                    <div className="divide-y divide-slate-100">
                      {(!stats?.bookings?.bookings || stats.bookings.bookings.length === 0) ? (
                        <div className="py-8 text-center text-muted-foreground text-sm flex flex-col items-center justify-center">
                          <Inbox className="w-8 h-8 mb-2 text-muted-foreground/60" aria-hidden="true" />
                          <span>No service bookings scheduled yet.</span>
                        </div>
                      ) : (
                        stats.bookings.bookings.map((booking: any) => {
                          const booking_id = String(booking.booking_id || '');
                          const bookingStatus = String(booking.status || booking.booking_status || 'pending');
                          const bookingPrice = Number(booking.price ?? booking.booking_amount ?? 0);
                          const safePrice = Number.isFinite(bookingPrice) ? bookingPrice : 0;
                          const currency = String(booking.currency || 'INR');
                          const paymentStatus = String(booking.payment_status || 'pending').replace(/_/g, ' ').toUpperCase();
                          return (
                            <div key={booking_id} className="py-3 flex items-center justify-between hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-800">#{booking_id.slice(0, 8)}</span>
                                  <Badge variant="default" className={`text-[10px] font-semibold px-2 py-0.2 ${getOrderStatusColor(bookingStatus)}`}>
                                    {bookingStatus}
                                  </Badge>
                                </div>
                                <p className="text-xs text-slate-500 font-medium">
                                  Slot: {booking.time_slot || 'Flexible'} • {formatDateTime(booking.booking_created_at || booking.created_at)}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-extrabold text-slate-800">{formatCurrency(safePrice, currency)}</span>
                                <p className="text-[10px] text-slate-500 font-medium uppercase">{paymentStatus}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Transaction Ledger */}
          <Card className="shadow-sm border-slate-200 bg-white rounded-3xl overflow-hidden relative">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-border bg-muted/20 px-6 py-4">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">Recent Ledger Activity</CardTitle>
                <span className="text-xs text-muted-foreground">Latest deposits and payout actions</span>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-blue-600 font-bold hover:bg-blue-50 text-xs">
                <Link to="/seller/payments/transactions">
                  View All <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </Link>
              </Button>
            </CardHeader>

            <CardContent className="p-6">
              {loading && !stats ? (
                <div className="space-y-4 py-4">
                  <SkeletonLoader variant="text" /><SkeletonLoader variant="text" /><SkeletonLoader variant="text" />
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {(!stats?.financials?.recentTransactions || stats.financials.recentTransactions.length === 0) ? (
                    <div className="py-8 text-center text-muted-foreground text-sm flex flex-col items-center justify-center">
                      <Inbox className="w-8 h-8 mb-2 text-muted-foreground/60" aria-hidden="true" />
                      <span>No ledger transactions completed.</span>
                    </div>
                  ) : (
                    stats.financials.recentTransactions.map((txn: any) => (
                      <div key={txn.transaction_id} className="py-3 flex items-center justify-between hover:bg-muted/30 px-2 rounded-xl transition-colors">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-foreground">#{txn.transaction_id.slice(-8)}</span>
                            <Badge variant="default" className="text-[11px] uppercase font-bold">
                              {txn.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground font-medium">
                            {txn.description} • {formatDateTime(txn.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`text-sm ${getTransactionTypeColor(txn.type)}`}>
                            {txn.amount > 0 ? '+' : ''}{formatCurrency(txn.amount)}
                          </span>
                          <p className="text-[11px] text-muted-foreground font-semibold uppercase">{txn.status}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </>
  );
};

export default DashboardOverviewPage;
