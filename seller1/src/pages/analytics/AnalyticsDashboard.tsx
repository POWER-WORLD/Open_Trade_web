import React, { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';
import { getRevenueData, getCategorySalesData } from '@/utils/analyticsMockData';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  TrendingUp, DollarSign, ShoppingCart, Calendar, CalendarRange, 
  ArrowUpRight, ArrowDownRight, CreditCard, Layers
} from 'lucide-react';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

const AnalyticsDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const isServices = currentUser?.spaceType === 'services';

  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  // Fetch mock revenue data based on selected timeframe
  const rawRevenueData = useMemo(() => {
    return getRevenueData(timeframe);
  }, [timeframe]);

  // Compute stats
  const stats = useMemo(() => {
    const totalRevenue = rawRevenueData.reduce((sum, item) => sum + item.revenue, 0);
    const totalOrders = rawRevenueData.reduce((sum, item) => sum + (isServices ? item.bookings : item.orders), 0);
    const avgValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    // Growth rates compared to fake past
    const growthRevenue = 12.4;
    const growthOrders = 8.2;
    const growthAvgValue = 3.9;

    return {
      totalRevenue,
      totalOrders,
      avgValue,
      growthRevenue,
      growthOrders,
      growthAvgValue
    };
  }, [rawRevenueData, isServices]);

  // Category sales data
  const categoryData = useMemo(() => {
    return getCategorySalesData(isServices);
  }, [isServices]);

  // Table transaction data (breakdown per day)
  const tableData = useMemo(() => {
    return rawRevenueData.map((item, idx) => ({
      id: idx + 1,
      date: item.date,
      revenue: item.revenue,
      transactions: isServices ? item.bookings : item.orders,
      avgValue: item.averageValue,
      paymentMethod: idx % 3 === 0 ? 'Credit Card' : idx % 3 === 1 ? 'PayPal' : 'Bank Transfer',
      status: 'Completed'
    })).filter(row => {
      const matchesSearch = row.date.toLowerCase().includes(search.toLowerCase()) || 
                            row.paymentMethod.toLowerCase().includes(search.toLowerCase());
      const matchesPayment = paymentFilter === 'all' || row.paymentMethod === paymentFilter;
      return matchesSearch && matchesPayment;
    });
  }, [rawRevenueData, search, paymentFilter, isServices]);

  const columns = [
    { key: 'date', label: 'Date', sortable: true },
    { 
      key: 'revenue', 
      label: 'Revenue', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.revenue)}</span>
    },
    { key: 'transactions', label: isServices ? 'Bookings Completed' : 'Orders Fulfilled', sortable: true },
    { 
      key: 'avgValue', 
      label: isServices ? 'Avg. Booking Value' : 'Avg. Order Value', 
      sortable: true,
      render: (row: any) => <span>{formatCurrency(row.avgValue)}</span>
    },
    { 
      key: 'paymentMethod', 
      label: 'Primary Gateway',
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
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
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
        badgeText="Financial Analytics Hub"
        badgeIcon={<DollarSign className="h-3.5 w-3.5" />}
        actions={
          <div className="flex bg-white/70 p-1 rounded-xl border border-slate-200 backdrop-blur">
            {(['7d', '30d', '90d'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  timeframe === t 
                    ? 'bg-slate-950 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {t === '7d' ? '7 Days' : t === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>
        }
      />

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          label="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper={`+${stats.growthRevenue}% vs last period`}
        />
        <MetricCard
          label={isServices ? 'Bookings Completed' : 'Orders Completed'}
          value={stats.totalOrders}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper={`+${stats.growthOrders}% vs last period`}
        />
        <MetricCard
          label={isServices ? 'Average Booking Value' : 'Average Order Value'}
          value={formatCurrency(stats.avgValue)}
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper={`+${stats.growthAvgValue}% vs last period`}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Trend Area Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle>Earnings Trend</CardTitle>
              <p className="text-xs text-slate-500 mt-1">Daily timeline of customer payments and revenue collection.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-500" />
              <span className="text-xs font-medium text-slate-600">Revenue</span>
            </div>
          </CardHeader>
          <CardContent className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rawRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  stroke="#94a3b8" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  stroke="#94a3b8" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                  formatter={(value: any) => [formatCurrency(value), 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue Distribution Donut Chart */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>{isServices ? 'Service Categories' : 'Product Categories'}</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Sales distribution based on your item catalog divisions.</p>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[320px]">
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
                    dataKey="revenue"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [formatCurrency(value), 'Revenue']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="w-full mt-4 grid grid-cols-2 gap-2 max-h-[100px] overflow-y-auto px-2">
              {categoryData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[11px] font-medium text-slate-600 truncate" title={item.name}>{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Details Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div>
            <CardTitle>Daily Breakdown & Transaction History</CardTitle>
            <p className="text-xs text-slate-500 mt-1">View revenue, purchase counts, and payment methods logged per day.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search by date or gateway..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-4 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none transition focus:border-slate-400 focus:bg-white w-full sm:w-[200px]"
            />
            
            <select
              title="Filter by gateway"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-medium text-slate-700 outline-none cursor-pointer hover:bg-slate-100"
            >
              <option value="all">All Gateways</option>
              <option value="Credit Card">Credit Card</option>
              <option value="PayPal">PayPal</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={tableData}
            pagination={{
              page: 1,
              limit: 8,
              total: tableData.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsDashboard;
