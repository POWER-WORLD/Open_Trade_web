'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, UserCheck, Heart, TrendingUp
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend
} from 'recharts';
import { formatCurrency, formatDateTime } from '@/utils/formatters';

const RETENTION_COLORS = ['#10b981', '#6366f1'];

interface ClientRecord {
  id: string;
  name: string;
  contact: string;
  totalBookings: number;
  totalSpent: number;
  lastBookingDate: string;
  isRepeat: boolean;
}

const ServiceRetentionPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingList, setBookingList] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bookingService.getBookings({ token, limit: 100 });
      const raw = Array.isArray(res?.data?.bookings)
        ? res.data.bookings
        : Array.isArray(res?.bookings)
        ? res.bookings
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setBookingList(raw);
    } catch (err: any) {
      console.error('Failed to load bookings for client retention:', err);
      setError(err?.message || 'Failed to load client retention data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Aggregate clients by buyer identifier
  const clients: ClientRecord[] = useMemo(() => {
    const map: Record<string, ClientRecord> = {};

    bookingList.forEach((b: any, idx: number) => {
      const buyer_id = String(b.buyer_id || b.buyer_name || `client_${idx + 1}`);
      const name = String(b.buyer_name || 'Client');
      const contact = String(b.buyer_phone || b.buyer_email || '—');
      const price = Number(b.price || b.total_amount || 0);
      const date = b.booking_date || b.created_at || new Date().toISOString();

      if (!map[buyer_id]) {
        map[buyer_id] = {
          id: buyer_id,
          name,
          contact,
          totalBookings: 0,
          totalSpent: 0,
          lastBookingDate: date,
          isRepeat: false
        };
      }

      map[buyer_id].totalBookings += 1;
      map[buyer_id].totalSpent += price;
      if (new Date(date) > new Date(map[buyer_id].lastBookingDate)) {
        map[buyer_id].lastBookingDate = date;
      }
      if (map[buyer_id].totalBookings > 1) {
        map[buyer_id].isRepeat = true;
      }
    });

    return Object.values(map).sort((a, b) => b.totalSpent - a.totalSpent || b.totalBookings - a.totalBookings);
  }, [bookingList]);

  const stats = useMemo(() => {
    const totalClients = clients.length;
    const repeatClients = clients.filter((c) => c.isRepeat).length;
    const repeatRate = totalClients > 0 ? Math.round((repeatClients / totalClients) * 100) : 0;
    const totalSpend = clients.reduce((sum, c) => sum + c.totalSpent, 0);
    const avgLtv = totalClients > 0 ? totalSpend / totalClients : 0;

    return {
      totalClients,
      repeatClients,
      repeatRate,
      totalSpend,
      avgLtv
    };
  }, [clients]);

  // Client split chart data
  const clientSplitData = useMemo(() => {
    if (clients.length === 0) return [];
    return [
      { name: 'Repeat Clients', value: stats.repeatClients },
      { name: 'One-Time Clients', value: stats.totalClients - stats.repeatClients }
    ];
  }, [clients, stats]);

  const columns = [
    { key: 'name', label: 'Client Name', sortable: true },
    { key: 'contact', label: 'Contact Info' },
    { key: 'totalBookings', label: 'Total Bookings', sortable: true },
    { 
      key: 'totalSpent', 
      label: 'Lifetime Spend', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalSpent)}</span>
    },
    { 
      key: 'lastBookingDate', 
      label: 'Last Booking Date',
      render: (row: any) => <span>{formatDateTime(row.lastBookingDate)}</span>
    },
    { 
      key: 'isRepeat', 
      label: 'Client Type', 
      render: (row: any) => (
        <span
          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
            row.isRepeat
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-600 border-slate-200'
          }`}
        >
          {row.isRepeat ? 'Repeat Client' : 'New Client'}
        </span>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Client Retention"
        subtitle="Audit repeat client return rates, evaluate client lifetime values (LTV), and target loyal accounts with reward coupons."
        onRefresh={fetchBookings}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/customers">View Customers</Link>
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchBookings} retrying={loading} compact />
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Unique Clients"
          value={stats.totalClients}
          icon={Users}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Clients who booked services"
        />
        <MetricCard
          label="Repeat Client Rate"
          value={`${stats.repeatRate}%`}
          icon={UserCheck}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper={`${stats.repeatClients} repeat buyers`}
        />
        <MetricCard
          label="Average Client LTV"
          value={formatCurrency(stats.avgLtv)}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-purple-50/50 to-purple-100/50 border-purple-200/60"
          helper="Average lifetime spend per client"
        />
        <MetricCard
          label="Total Gross Spend"
          value={formatCurrency(stats.totalSpend)}
          icon={Heart}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Total bookings billings"
        />
      </div>

      {/* Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Client Cohort Composition</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Ratio between new and returning clients.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            {clientSplitData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Users className="w-8 h-8 mb-2 stroke-1" />
                No client booking data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={clientSplitData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {clientSplitData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={RETENTION_COLORS[index % RETENTION_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => [`${val} clients`, 'Count']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Client Accounts Directory</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Directory of clients and lifetime booking statistics.</p>
          </CardHeader>
          <CardContent>
            {clients.length === 0 && !loading ? (
              <EmptyState
                icon={Users}
                title="No client records logged yet"
                description="Repeat client cohorts and lifetime spend will appear once bookings are recorded."
                compact
              />
            ) : (
              <DataTable
                columns={columns}
                data={clients}
                loading={loading}
                pagination={{
                  page,
                  limit: 8,
                  total: clients.length
                }}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ServiceRetentionPage;
