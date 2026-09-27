"use client";

import { useEffect, useState } from 'react';
import { 
  Activity, TrendingUp, ShoppingCart
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar
} from 'recharts';

const defaultMonthlyTrends = [
  { name: 'Jan', revenue: 12400, orders: 320, buyers: 140 },
  { name: 'Feb', revenue: 18900, orders: 480, buyers: 210 },
  { name: 'Mar', revenue: 24500, orders: 610, buyers: 310 },
  { name: 'Apr', revenue: 31200, orders: 750, buyers: 420 },
  { name: 'May', revenue: 42000, orders: 980, buyers: 580 },
  { name: 'Jun', revenue: 56000, orders: 1250, buyers: 760 },
];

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
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-zinc-900" />
            System Analytics & Insights
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">
            Real-time metric telemetry, order velocity, and platform ecosystem stats.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Velocity Chart */}
        <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900">Revenue Growth Trend</h3>
              <p className="text-xs text-zinc-500">Gross transaction revenue trajectory</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18181b" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#18181b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e4e7', borderRadius: '0.5rem', color: '#09090b', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }} />
                <Area type="monotone" dataKey="revenue" stroke="#18181b" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Volume Chart */}
        <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900">Monthly Order Volume</h3>
              <p className="text-xs text-zinc-500">Total completed marketplace orders</p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e4e4e7', borderRadius: '0.5rem', color: '#09090b', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="orders" fill="#18181b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
        <h3 className="text-base sm:text-lg font-bold text-zinc-900 mb-1">User Ecosystem Distribution</h3>
        <p className="text-xs text-zinc-500 mb-6">Active buyer, seller, provider, and delivery agent breakdown</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {userDist.map((item: any) => (
            <div key={item.name} className="p-4 rounded-lg bg-zinc-50 border border-zinc-200">
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">{item.name}</p>
              <p className="text-2xl font-bold text-zinc-900 mt-1">{item.count.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
