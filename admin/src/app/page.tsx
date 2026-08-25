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
    { title: 'Total Revenue', value: `$${(stats.totalRevenue/1000).toFixed(1)}k`, icon: DollarSign },
    { title: 'Total Users', value: stats.totalUsers.toLocaleString(), icon: Users },
    { title: 'Total Orders', value: stats.totalOrders.toLocaleString(), icon: ShoppingCart },
    { title: 'Total Bookings', value: stats.totalBookings.toLocaleString(), icon: CalendarCheck },
    { title: 'Total Sellers', value: stats.totalSellers.toLocaleString(), icon: Store },
    { title: 'Active Providers', value: stats.activeProviders.toLocaleString(), icon: Activity },
    { title: 'Delivery Agents', value: stats.activeDeliveryAgents.toLocaleString(), icon: Truck },
    { title: 'Total Buyers', value: stats.totalBuyers.toLocaleString(), icon: ShoppingBag },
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
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xl:gap-6">
        <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-zinc-200 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-zinc-900 tracking-tight">Revenue Overview</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Monthly revenue performance</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <TrendingUp className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[200px] sm:h-[240px] w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#09090b" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#09090b" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '0.75rem', color: '#ffffff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)' }}
                    itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#09090b" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 lg:p-6 rounded-2xl border border-zinc-200 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-zinc-900 tracking-tight">User Growth</h3>
              <p className="text-xs text-zinc-500 mt-0.5">New user acquisitions</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <Users className="w-4 h-4 text-zinc-900" />
            </div>
          </div>
          <div className="h-[200px] sm:h-[240px] w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#18181b" />
                      <stop offset="100%" stopColor="#3f3f46" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#f4f4f5', opacity: 0.8 }}
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '0.75rem', color: '#ffffff', fontSize: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)' }}
                    itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="users" fill="url(#colorUsers)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
