"use client";

import { useEffect, useMemo, useState } from 'react';
import { 
  Users, Store, ShoppingBag, ShoppingCart, 
  CalendarCheck, DollarSign, Activity,
  RefreshCw, TrendingUp
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { CardGridSkeleton } from '@/components/ui/LoadingSkeleton';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalSellers: 0,
    totalBuyers: 0,
    totalOrders: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });

  const [trends, setTrends] = useState<Array<{ name: string; revenue?: number; orders?: number; buyers?: number }>>([]);
  const [userDist, setUserDist] = useState<Array<{ name: string; count: number }>>([]);
  const [mounted, setMounted] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    setIsRefreshing(true);
    try {
      const [statsRes, analyticsRes] = await Promise.allSettled([
        fetch('/api/admin/stats').then((res) => res.json()),
        fetch('/api/admin/analytics').then((res) => res.json()),
      ]);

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
        if (Array.isArray(aData.userDistribution) && aData.userDistribution.length > 0) {
          setUserDist(aData.userDistribution);
        }
      }
    } catch {
      // Maintain defaults gracefully if backend is loading
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    void fetchDashboardData();
  }, []);

  const computedUserDist = useMemo(() => {
    if (userDist.length > 0) return userDist;
    return [
      { name: 'Buyers', count: stats.totalBuyers },
      { name: 'Sellers', count: stats.totalSellers },
    ];
  }, [userDist, stats]);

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
            onClick={() => void fetchDashboardData()}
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

      {/* Analytics Charts Grid (Merged from Analytics Section) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xl:gap-6">
        {/* Revenue Growth Trend */}
        <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-zinc-200 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight">Revenue Growth Trajectory</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Gross monthly platform revenue</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <TrendingUp className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[240px] sm:h-[260px] w-full min-w-0">
            {mounted && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#09090b" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#09090b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '0.75rem', color: '#ffffff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)' }}
                    itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                    formatter={(value: any) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#09090b" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-zinc-50/60 border border-dashed border-zinc-200 text-center p-4">
                <TrendingUp className="h-6 w-6 text-zinc-300 mb-2" />
                <p className="text-xs font-semibold text-zinc-600">No monthly revenue trends recorded yet</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">Performance charts will generate automatically as platform transactions occur.</p>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Order Volume */}
        <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-zinc-200 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight">Order Velocity & Fulfillment</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Total completed marketplace transactions</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <ShoppingCart className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[240px] sm:h-[260px] w-full min-w-0">
            {mounted && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
                <BarChart data={trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#18181b" />
                      <stop offset="100%" stopColor="#3f3f46" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#f4f4f5', opacity: 0.8 }}
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '0.75rem', color: '#ffffff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)' }}
                    itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                    formatter={(value: any) => [`${Number(value).toLocaleString()} orders`, 'Completed Orders']}
                  />
                  <Bar dataKey="orders" fill="url(#colorOrders)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-zinc-50/60 border border-dashed border-zinc-200 text-center p-4">
                <ShoppingCart className="h-6 w-6 text-zinc-300 mb-2" />
                <p className="text-xs font-semibold text-zinc-600">No order volume history available</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">Order volume tracking will appear automatically upon customer checkouts.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
