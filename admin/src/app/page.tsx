"use client";

import { useEffect, useState } from 'react';
import { 
  Users, Store, ShoppingBag, ShoppingCart, 
  CalendarCheck, DollarSign, Truck, Activity, TrendingUp 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';

const data = [
  { name: 'Jan', users: 400, orders: 240, revenue: 2400 },
  { name: 'Feb', users: 300, orders: 139, revenue: 2210 },
  { name: 'Mar', users: 200, orders: 980, revenue: 2290 },
  { name: 'Apr', users: 278, orders: 390, revenue: 2000 },
  { name: 'May', users: 189, orders: 480, revenue: 2181 },
  { name: 'Jun', users: 239, orders: 380, revenue: 2500 },
  { name: 'Jul', users: 349, orders: 430, revenue: 2100 },
];

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalUsers: 14203,
    totalSellers: 843,
    totalBuyers: 13360,
    totalOrders: 45290,
    totalBookings: 8430,
    totalRevenue: 2840000,
    activeDeliveryAgents: 145,
    activeProviders: 320
  });

  const cards = [
    { title: 'Total Revenue', value: `$${(stats.totalRevenue/1000).toFixed(1)}k`, icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-400/10', gradient: 'from-emerald-500/10 to-transparent' },
    { title: 'Total Users', value: stats.totalUsers.toLocaleString(), icon: Users, color: 'text-blue-400', bg: 'bg-blue-400/10', gradient: 'from-blue-500/10 to-transparent' },
    { title: 'Total Orders', value: stats.totalOrders.toLocaleString(), icon: ShoppingCart, color: 'text-indigo-400', bg: 'bg-indigo-400/10', gradient: 'from-indigo-500/10 to-transparent' },
    { title: 'Total Bookings', value: stats.totalBookings.toLocaleString(), icon: CalendarCheck, color: 'text-purple-400', bg: 'bg-purple-400/10', gradient: 'from-purple-500/10 to-transparent' },
    { title: 'Total Sellers', value: stats.totalSellers.toLocaleString(), icon: Store, color: 'text-amber-400', bg: 'bg-amber-400/10', gradient: 'from-amber-500/10 to-transparent' },
    { title: 'Active Providers', value: stats.activeProviders.toLocaleString(), icon: Activity, color: 'text-rose-400', bg: 'bg-rose-400/10', gradient: 'from-rose-500/10 to-transparent' },
    { title: 'Delivery Agents', value: stats.activeDeliveryAgents.toLocaleString(), icon: Truck, color: 'text-cyan-400', bg: 'bg-cyan-400/10', gradient: 'from-cyan-500/10 to-transparent' },
    { title: 'Total Buyers', value: stats.totalBuyers.toLocaleString(), icon: ShoppingBag, color: 'text-fuchsia-400', bg: 'bg-fuchsia-400/10', gradient: 'from-fuchsia-500/10 to-transparent' },
  ];

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    fetch('/api/admin/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          setStats((prev) => ({
            ...prev,
            ...data,
          }));
        }
      })
      .catch(() => null);
  }, []);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in opacity-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {cards.map((card, i) => (
          <div 
            key={i} 
            className="bg-[#1e293b]/80 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-700/50 shadow-lg relative overflow-hidden group hover:border-slate-600 transition-all hover:-translate-y-1"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
            <div className="absolute -top-4 -right-4 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110 duration-500">
              <card.icon className={`w-16 h-16 ${card.color}`} />
            </div>
            
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">{card.title}</p>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{card.value}</h3>
              </div>
              <div className={`w-9 h-9 rounded-xl ${card.bg} flex items-center justify-center shadow-inner`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xl:gap-6">
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-700/50 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">Revenue Overview</h3>
              <p className="text-xs text-slate-400 mt-0.5">Monthly revenue performance</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
          <div className="h-[200px] sm:h-[240px] w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#fff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-4 sm:p-5 lg:p-6 rounded-2xl border border-slate-700/50 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">User Growth</h3>
              <p className="text-xs text-slate-400 mt-0.5">New user acquisitions</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div className="h-[200px] sm:h-[240px] w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" />
                      <stop offset="100%" stopColor="#4f46e5" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#334155', opacity: 0.3 }}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#fff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="users" fill="url(#colorUsers)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
