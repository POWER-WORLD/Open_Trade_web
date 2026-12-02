"use client";

import { ShoppingCart, TrendingUp } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import type { MonthlyTrendPoint } from './DashboardChartsSkeleton';

export type { MonthlyTrendPoint };

export interface DashboardChartsProps {
  trends: MonthlyTrendPoint[];
}

function formatTooltipNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Client-only Recharts telemetry visualizations for the Admin Dashboard.
 */
export default function DashboardCharts({ trends }: DashboardChartsProps) {
  return (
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
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#09090b" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#09090b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '0.75rem',
                    color: '#ffffff',
                    fontSize: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)',
                  }}
                  itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  formatter={(value) => [`$${formatTooltipNumber(value).toLocaleString()}`, 'Revenue']}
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
          {trends.length > 0 ? (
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
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '0.75rem',
                    color: '#ffffff',
                    fontSize: '12px',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.2)',
                  }}
                  itemStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  formatter={(value) => [`${formatTooltipNumber(value).toLocaleString()} orders`, 'Completed Orders']}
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
  );
}
