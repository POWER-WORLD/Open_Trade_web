"use client";

import { useEffect, useState } from 'react';
import { 
  Activity, TrendingUp, Users, ShoppingCart, DollarSign, 
  RefreshCw, Store, Truck, CalendarCheck 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell 
} from 'recharts';

const defaultMonthlyTrends = [
  { name: 'Jan', revenue: 12400, orders: 320, buyers: 140 },
  { name: 'Feb', revenue: 18900, orders: 480, buyers: 210 },
  { name: 'Mar', revenue: 24500, orders: 610, buyers: 310 },
  { name: 'Apr', revenue: 31200, orders: 750, buyers: 420 },
  { name: 'May', revenue: 42000, orders: 980, buyers: 580 },
  { name: 'Jun', revenue: 56000, orders: 1250, buyers: 760 },
];

const COLORS = ['#818cf8', '#34d399', '#f43f5e', '#38bdf8'];

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then((res) => res.json())
      .then((resData) => {
        setData(resData);
      })
      .catch(() => null)
      .finally(() => setIsLoading(false));
  }, []);

  const trends = data?.monthlyTrends || defaultMonthlyTrends;
  const userDist = data?.userDistribution || [
    { name: 'Buyers', count: 13360 },
    { name: 'Sellers', count: 843 },
    { name: 'Service Operators', count: 320 },
    { name: 'Delivery Agents', count: 145 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Activity className="w-7 h-7 text-indigo-400" />
            System Analytics & Insights
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Real-time metric telemetry, order velocity, and platform ecosystem stats.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Velocity Chart */}
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700/50 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Revenue Growth Trend</h3>
              <p className="text-xs text-slate-400">Gross transaction revenue trajectory</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }} />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Volume Chart */}
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700/50 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Monthly Order Volume</h3>
              <p className="text-xs text-slate-400">Total completed marketplace orders</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }} />
                <Bar dataKey="orders" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-[#1e293b]/80 backdrop-blur-xl p-6 rounded-2xl border border-slate-700/50 shadow-lg">
        <h3 className="text-lg font-bold text-white mb-1">User Ecosystem Distribution</h3>
        <p className="text-xs text-slate-400 mb-6">Active buyer, seller, provider, and delivery agent breakdown</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          {userDist.map((item: any, idx: number) => (
            <div key={item.name} className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/40">
              <p className="text-xs font-semibold text-slate-400">{item.name}</p>
              <p className="text-2xl font-bold text-white mt-1">{item.count.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
