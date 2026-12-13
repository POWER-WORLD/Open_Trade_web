'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import StatusBadge from '@/components/common/StatusBadge';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ClipboardCheck, Clock, XCircle, AlertCircle, Calendar
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/utils/formatters';

const ServiceCompletionPage: React.FC = () => {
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
      console.error('Failed to load bookings for completion analysis:', err);
      setError(err?.message || 'Failed to load service completion metrics');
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
      render: (row: any) => <span className="font-mono text-xs">{row.booking_id || row.id}</span>
    },
    { 
      key: 'buyerName', 
      label: 'Client Name', 
      sortable: true,
      render: (row: any) => <span>{row.buyer_name || 'Client'}</span>
    },
    { 
      key: 'serviceName', 
      label: 'Service', 
      sortable: true,
      render: (row: any) => <span>{row.service_name || 'Service'}</span>
    },
    { 
      key: 'date', 
      label: 'Date', 
      sortable: true,
      render: (row: any) => <span>{formatDateTime(row.booking_date || row.created_at)}</span>
    },
    { 
      key: 'status', 
      label: 'Fulfillment State',
      render: (row: any) => <StatusBadge status={row.status} />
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
        onRefresh={fetchBookings}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/bookings">View Bookings</Link>
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchBookings} retrying={loading} compact />
      )}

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
          {problemBookings.length === 0 && !loading ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No cancelled or failed bookings"
              description="All client appointments are currently fulfilled or in good standing."
              compact
            />
          ) : (
            <DataTable
              columns={columns}
              data={problemBookings}
              loading={loading}
              pagination={{
                page,
                limit: 10,
                total: problemBookings.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiceCompletionPage;
