import React, { useMemo, useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, UserCheck, Heart, TrendingUp, RefreshCw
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
  const [bookingList, setBookingList] = useState<any[]>([]);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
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
    } catch (err) {
      console.error('Failed to load bookings for client retention:', err);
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
      const buyerId = String(b.buyer_id || b.buyerId || b.buyer_name || b.buyerName || `client_${idx + 1}`);
      const name = String(b.buyer_name || b.buyerName || 'Client');
      const contact = String(b.buyer_phone || b.buyerPhone || b.buyer_email || b.buyerEmail || '—');
      const price = Number(b.price || b.total_amount || b.totalAmount || 0);
      const date = b.booking_date || b.createdAt || new Date().toISOString();

      if (!map[buyerId]) {
        map[buyerId] = {
          id: buyerId,
          name,
          contact,
          totalBookings: 0,
          totalSpent: 0,
          lastBookingDate: date,
          isRepeat: false
        };
      }

      map[buyerId].totalBookings += 1;
      map[buyerId].totalSpent += price;
      if (new Date(date) > new Date(map[buyerId].lastBookingDate)) {
        map[buyerId].lastBookingDate = date;
      }
      if (map[buyerId].totalBookings > 1) {
        map[buyerId].isRepeat = true;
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
        badgeText="Customer Loyalty Cohorts"
        badgeIcon={<Heart className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/services' },
          { label: 'Client Retention' }
        ]}
        actions={
          <Button
            onClick={fetchBookings}
            variant="outline"
            disabled={loading}
            className="cursor-pointer flex items-center gap-1.5 rounded-xl border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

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
            {clients.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                <Users className="w-8 h-8 mx-auto mb-2 stroke-1" />
                No client records logged yet.
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={clients}
                pagination={{
                  page: 1,
                  limit: 8,
                  total: clients.length
                }}
                onPageChange={() => {}}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ServiceRetentionPage;
