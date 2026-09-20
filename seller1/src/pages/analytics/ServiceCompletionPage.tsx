import React, { useMemo, useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ClipboardCheck, Clock, XCircle, RefreshCw, AlertCircle, Calendar
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/utils/formatters';

const ServiceCompletionPage: React.FC = () => {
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
      console.error('Failed to load bookings for completion analysis:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const stats = useMemo(() => {
    const total = bookingList.length;
    const completed = bookingList.filter((b) => b.status === 'completed').length;
    const cancelled = bookingList.filter((b) => b.status === 'cancelled').length;
    const inProgress = bookingList.filter((b) => ['in_progress', 'confirmed', 'executor_assigned'].includes(b.status)).length;

    return {
      total,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      cancellationRate: total > 0 ? Math.round((cancelled / total) * 100) : 0,
      completed,
      cancelled,
      inProgress
    };
  }, [bookingList]);

  // Cancelled or issues records
  const problemBookings = useMemo(() => {
    return bookingList.filter((b) => ['cancelled', 'failed'].includes(b.status));
  }, [bookingList]);

  const columns = [
    { 
      key: 'id', 
      label: 'Booking ID',
      render: (row: any) => <span className="font-mono text-xs">{row.booking_id || row.bookingId || row.id}</span>
    },
    { 
      key: 'buyerName', 
      label: 'Client Name', 
      sortable: true,
      render: (row: any) => <span>{row.buyer_name || row.buyerName || 'Client'}</span>
    },
    { 
      key: 'serviceName', 
      label: 'Service', 
      sortable: true,
      render: (row: any) => <span>{row.service_name || row.serviceName || 'Service'}</span>
    },
    { 
      key: 'date', 
      label: 'Date', 
      sortable: true,
      render: (row: any) => <span>{formatDateTime(row.booking_date || row.createdAt)}</span>
    },
    { 
      key: 'status', 
      label: 'Fulfillment State',
      render: (row: any) => {
        const isCancelled = row.status === 'cancelled';
        const badge = isCancelled ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
        return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${badge}`}>{row.status}</span>;
      }
    },
    { 
      key: 'notes', 
      label: 'Notes / Reason', 
      render: (row: any) => <span className="text-slate-600 italic text-xs">{row.notes || '—'}</span> 
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Job Completion Rate"
        subtitle="Review bookings fulfillment metrics, analyze cancellation percentages, and investigate scheduling conflict histories."
        badgeText="Job Operations Audit"
        badgeIcon={<ClipboardCheck className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/services' },
          { label: 'Job Completion' }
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Bookings Logged"
          value={stats.total}
          icon={Calendar}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Total appointments received"
        />
        <MetricCard
          label="Job Completion Rate"
          value={`${stats.completionRate}%`}
          icon={ClipboardCheck}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper={`${stats.completed} successfully executed`}
        />
        <MetricCard
          label="Cancellation Rate"
          value={`${stats.cancellationRate}%`}
          icon={XCircle}
          colorClass="bg-gradient-to-br from-rose-50/50 to-rose-100/50 border-rose-200/60"
          helper={`${stats.cancelled} aborted appointments`}
        />
        <MetricCard
          label="In-Progress Appointments"
          value={stats.inProgress}
          icon={Clock}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Currently active or scheduled"
        />
      </div>

      {/* Issues Table */}
      <Card>
        <CardHeader>
          <CardTitle>Cancellation & Unfulfilled Bookings Log</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Audit log of cancelled or failed service engagements.</p>
        </CardHeader>
        <CardContent>
          {problemBookings.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              <ClipboardCheck className="w-10 h-10 mx-auto mb-3 stroke-1 text-emerald-500" />
              <h4 className="font-bold text-slate-700 text-sm">No cancelled or failed bookings</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                All client appointments are currently fulfilled or in good standing.
              </p>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={problemBookings}
              pagination={{
                page: 1,
                limit: 10,
                total: problemBookings.length
              }}
              onPageChange={() => {}}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiceCompletionPage;
