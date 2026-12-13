'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import toast from 'react-hot-toast';
import { Helmet } from 'react-helmet-async';
import {
  Calendar,
  CalendarCheck,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  LayoutGrid,
  MapPin,
  Phone,
  Settings,
  Users,
  XCircle
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { formatTaxonomyList, normalizeTaxonomyValues } from '@/lib/taxonomy';
import { bookingService } from '@/services/bookingService';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import FilterBar from '@/components/common/FilterBar';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/utils/formatters';
import { AssignServiceExecutorModal } from '@/components/workforce/WorkforceAssignmentModals';

type BookingStatus = 'pending' | 'confirmed' | 'executor_assigned' | 'in_progress' | 'paused' | 'completed' | 'cancelled' | 'failed';
type BookingFilterStatus = BookingStatus | 'all';

interface RawBooking {
  booking_id?: string | number;
  buyer_id?: string | number;
  buyer_full_name?: string;
  buyer_name?: string;
  buyer_phone_number?: string;
  buyer_phone?: string;
  service_id?: string | number;
  service_name?: string;
  service_image?: string;
  service_thumbnail?: string;
  categories?: string[] | string;
  subcategories?: string[] | string;
  status?: string;
  notes?: string;
  executor_id?: string | number;
  executor_name?: string;
  executor_phone?: string;
  payment_status?: string;
  booking_date?: string;
  time_slot?: string;
  location?: string;
}

interface Booking {
  id: string;
  buyer_id: string;
  service_id: string;
  buyerName: string;
  buyerPhone: string;
  serviceName: string;
  serviceImage: string;
  categories: string[];
  executor_id: string;
  executorName: string;
  executorPhone: string;
  status: BookingStatus;
  notes: string;
  bookingDate: string;
  timeSlot: string;
  location: string;
  paymentStatus: string;
}

interface BookingPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface BookingStatsApi {
  total_bookings?: number;
  pending_count?: number;
  confirmed_count?: number;
  executor_assigned_count?: number;
  active_count?: number;
  paused_count?: number;
  completed_count?: number;
  cancelled_count?: number;
  failed_count?: number;
}

interface BookingApiResponse {
  data?: {
    bookings?: RawBooking[];
    items?: RawBooking[];
    pagination?: Partial<BookingPagination>;
    stats?: BookingStatsApi;
  };
  bookings?: RawBooking[];
  items?: RawBooking[];
  pagination?: Partial<BookingPagination>;
  stats?: BookingStatsApi;
}

interface BookingStats {
  totalBookings: number;
  pendingBookings: number;
  activeBookings: number;
  upcomingBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  failedBookings: number;
  activeExecutors: number;
}

const STATUS_FILTERS: BookingFilterStatus[] = ['all', 'pending', 'confirmed', 'executor_assigned', 'in_progress', 'paused', 'completed', 'cancelled', 'failed'];
const STATUS_OPTIONS: BookingStatus[] = ['pending', 'confirmed', 'executor_assigned', 'in_progress', 'paused', 'completed', 'cancelled', 'failed'];
const PAGE_SIZE = 10;

const STATUS_META: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  executor_assigned: { label: 'Executor assigned', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  in_progress: { label: 'In progress', className: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' },
  paused: { label: 'Paused', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  failed: { label: 'Failed', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' }
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' }
};

const PRIORITY_META: Record<'standard' | 'express' | 'critical', { label: string; className: string }> = {
  standard: { label: 'Standard', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
  express: { label: 'Express', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  critical: { label: 'Critical', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' }
};

interface FiltersState {
  status: BookingFilterStatus;
  search: string;
  executor: 'all' | 'unassigned' | 'assigned';
  paymentStatus: 'all' | 'paid' | 'pending' | 'refunded';
}

function asString(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeMaybeStatus(value: string | undefined): string {
  return asString(value, 'pending').toLowerCase().replace(/\s+/g, '_');
}

function resolvePriority(booking: Booking): 'standard' | 'express' | 'critical' {
  if (['failed', 'cancelled'].includes(booking.status)) return 'critical';

  const bookingDate = new Date(booking.bookingDate);
  if (Number.isNaN(bookingDate.getTime())) return 'standard';

  const hoursUntil = (bookingDate.getTime() - Date.now()) / (1000 * 60 * 60);
  if (hoursUntil <= 24) return 'critical';
  if (hoursUntil <= 72) return 'express';
  return 'standard';
}

function getErrorMessage(error: unknown, fallback = 'Failed to load bookings'): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string' && error.trim()) return error;
  return fallback;
}

function normalizeBooking(rawBooking: RawBooking): Booking {
  const status = asString(rawBooking.status, 'pending').toLowerCase();
  const normalizedStatus: BookingStatus = STATUS_OPTIONS.includes(status as BookingStatus)
    ? (status as BookingStatus)
    : 'pending';

  return {
    id: asString(rawBooking.booking_id),
    buyer_id: asString(rawBooking.buyer_id),
    service_id: asString(rawBooking.service_id),
    buyerName: asString(rawBooking.buyer_full_name ?? rawBooking.buyer_name, 'Anonymous client'),
    buyerPhone: asString(rawBooking.buyer_phone_number ?? rawBooking.buyer_phone, '—'),
    serviceName: asString(rawBooking.service_name, 'Service booking'),
    serviceImage: asString(rawBooking.service_image ?? rawBooking.service_thumbnail),
    categories: normalizeTaxonomyValues(rawBooking.categories),
    executor_id: asString(rawBooking.executor_id, '—'),
    executorName: asString(rawBooking.executor_name, 'Unassigned'),
    executorPhone: asString(rawBooking.executor_phone, '—'),
    status: normalizedStatus,
    notes: asString(rawBooking.notes),
    bookingDate: asString(rawBooking.booking_date),
    timeSlot: asString(rawBooking.time_slot),
    location: asString(rawBooking.location, '—'),
    paymentStatus: normalizeMaybeStatus(rawBooking.payment_status)
  };
}

function normalizeResponse(response: BookingApiResponse): { bookings: Booking[]; pagination: BookingPagination; stats: BookingStats } {
  const rawBookings = response.data?.bookings ?? response.data?.items ?? response.bookings ?? response.items ?? [];
  const bookings = Array.isArray(rawBookings) ? rawBookings.map(normalizeBooking) : [];
  const stats = response.data?.stats ?? response.stats ?? {};
  const statusCounts = bookings.reduce((counts, booking) => {
    counts[booking.status] = (counts[booking.status] ?? 0) + 1;
    return counts;
  }, {} as Record<BookingStatus, number>);
  const executorCount = bookings.reduce((count, booking) => count + (booking.executorName !== 'Unassigned' ? 1 : 0), 0);

  return {
    bookings,
    pagination: {
      page: response.data?.pagination?.page ?? response.pagination?.page ?? 1,
      limit: response.data?.pagination?.limit ?? response.pagination?.limit ?? PAGE_SIZE,
      total: response.data?.pagination?.total ?? response.pagination?.total ?? bookings.length,
      totalPages: response.data?.pagination?.totalPages ?? response.pagination?.totalPages ?? 1
    },
    stats: {
      totalBookings: asNumber(stats.total_bookings, bookings.length),
      pendingBookings: asNumber(stats.pending_count, statusCounts.pending ?? 0),
      activeBookings: asNumber(stats.active_count, (statusCounts.in_progress ?? 0) + (statusCounts.executor_assigned ?? 0)),
      upcomingBookings: asNumber(stats.confirmed_count, statusCounts.confirmed ?? 0),
      completedBookings: asNumber(stats.completed_count, statusCounts.completed ?? 0),
      cancelledBookings: asNumber(stats.cancelled_count, statusCounts.cancelled ?? 0),
      failedBookings: asNumber(stats.failed_count, statusCounts.failed ?? 0),
      activeExecutors: executorCount
    }
  };
}



export const BookingsPage: React.FC = () => {
  const { token, loading: authLoading } = useAuth();
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [pagination, setPagination] = useState<BookingPagination>({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState<FiltersState>({ status: 'all', search: '', executor: 'all', paymentStatus: 'all' });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutatingBookingId, setMutatingBookingId] = useState<string | null>(null);
  const [assigningBookingId, setAssigningBookingId] = useState<string | null>(null);

  const fetchBookings = useCallback(async (): Promise<void> => {
    if (!token) {
      if (!authLoading) setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = (await bookingService.getBookings({
        token,
        page: pagination.page,
        limit: pagination.limit,
        status: filters.status,
        search: filters.search,
        executor: filters.executor,
        payment_status: filters.paymentStatus
      })) as BookingApiResponse;

      const normalized = normalizeResponse(response);
      setBookings(normalized.bookings);
      setPagination(normalized.pagination);
      setStats(normalized.stats);
    } catch (bookingError) {
      const message = getErrorMessage(bookingError);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [authLoading, filters.executor, filters.paymentStatus, filters.search, filters.status, pagination.limit, pagination.page, token]);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = useCallback(
    async (booking_id: string, nextStatus: BookingStatus): Promise<void> => {
      if (!token) return;

      const previousBookings = bookings;
      setMutatingBookingId(booking_id);
      setBookings((currentBookings) =>
        currentBookings.map((booking) => (booking.id === booking_id ? { ...booking, status: nextStatus } : booking))
      );

      try {
        await bookingService.updateBookingStatus({ token, booking_id, status: nextStatus });
        await fetchBookings();
      } catch (bookingError) {
        setBookings(previousBookings);
        const message = getErrorMessage(bookingError, 'Failed to update status');
        setError(message);
        toast.error(message);
      } finally {
        setMutatingBookingId(null);
      }
    },
    [bookings, fetchBookings, token]
  );

  const handleSearchSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      setFilters((currentFilters) => ({ ...currentFilters, search: searchInput.trim() }));
      setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
    },
    [searchInput]
  );

  const visibleBookings = useMemo(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus = filters.status === 'all' || booking.status === filters.status;
      const matchesSearch =
        !normalizedSearch ||
        booking.id.toLowerCase().includes(normalizedSearch) ||
        booking.buyer_id.toLowerCase().includes(normalizedSearch) ||
        booking.buyerName.toLowerCase().includes(normalizedSearch) ||
        booking.buyerPhone.toLowerCase().includes(normalizedSearch) ||
        booking.service_id.toLowerCase().includes(normalizedSearch) ||
        booking.serviceName.toLowerCase().includes(normalizedSearch) ||
        formatTaxonomyList(booking.categories, '').toLowerCase().includes(normalizedSearch) ||
        booking.executorName.toLowerCase().includes(normalizedSearch) ||
        booking.executor_id.toLowerCase().includes(normalizedSearch) ||
        booking.location.toLowerCase().includes(normalizedSearch) ||
        booking.notes.toLowerCase().includes(normalizedSearch);

      const matchesExecutor =
        filters.executor === 'all' ||
        (filters.executor === 'assigned' && booking.executorName !== 'Unassigned') ||
        (filters.executor === 'unassigned' && booking.executorName === 'Unassigned');

      const matchesPayment = filters.paymentStatus === 'all' || booking.paymentStatus === filters.paymentStatus;

      return matchesStatus && matchesSearch && matchesExecutor && matchesPayment;
    });
  }, [bookings, filters.executor, filters.paymentStatus, filters.search, filters.status]);

  return (
    <>
      <Helmet>
        <title>Bookings Dashboard - Manage Appointments & Schedules</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Bookings Dashboard"
          subtitle="Manage service appointments, update schedules, and track completions in a responsive seller workflow."
          onRefresh={() => void fetchBookings()}
          isRefreshing={loading}
          actions={
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link href="/seller/calendar/view" className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Calendar View
              </Link>
            </Button>
          }
        />

        <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <FilterBar
            controlsTitle="Booking controls"
            controlsSubtitle="Find a booking and change its status from one place."
            searchPlaceholder="Search by ID, client, service, or location"
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            onSearchSubmit={handleSearchSubmit}
            filters={[
              {
                key: 'status',
                title: 'Filter by status',
                value: filters.status,
                onChange: (value) => {
                  setFilters((currentFilters) => ({
                    ...currentFilters,
                    status: value as BookingFilterStatus,
                  }));
                  setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
                },
                options: [
                  { value: 'all', label: 'All Statuses' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'confirmed', label: 'Confirmed' },
                  { value: 'executor_assigned', label: 'Executor Assigned' },
                  { value: 'in_progress', label: 'In Progress' },
                  { value: 'paused', label: 'Paused' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'failed', label: 'Failed' },
                ],
              },
              {
                key: 'executor',
                title: 'Filter by executor assignment',
                value: filters.executor,
                onChange: (value) =>
                  setFilters((currentFilters) => ({
                    ...currentFilters,
                    executor: value as FiltersState['executor'],
                  })),
                options: [
                  { value: 'all', label: 'All Executors' },
                  { value: 'assigned', label: 'Assigned' },
                  { value: 'unassigned', label: 'Unassigned' },
                ],
              },
              {
                key: 'paymentStatus',
                title: 'Filter by payment status',
                value: filters.paymentStatus,
                onChange: (value) =>
                  setFilters((currentFilters) => ({
                    ...currentFilters,
                    paymentStatus: value as FiltersState['paymentStatus'],
                  })),
                options: [
                  { value: 'all', label: 'All Payments' },
                  { value: 'paid', label: 'Paid' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'refunded', label: 'Refunded' },
                ],
              },
            ]}
          />

          {/* Bottom Section: Stat Cards Grid */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-3 lg:grid-cols-6">
            <MetricCard label="Total" value={stats?.totalBookings ?? 0} icon={LayoutGrid} />
            <MetricCard label="Active" value={stats?.activeBookings ?? 0} icon={Clock} colorClass="border-blue-200 bg-blue-50/60 text-blue-700" />
            <MetricCard label="Upcoming" value={stats?.upcomingBookings ?? 0} icon={CheckCircle} />
            <MetricCard label="Completed" value={stats?.completedBookings ?? 0} icon={XCircle} />
            <MetricCard label="Cancelled" value={stats?.cancelledBookings ?? 0} icon={XCircle} />
            <MetricCard label="Active execs" value={stats?.activeExecutors ?? 0} icon={Users} />
          </div>
        </div>


        <div className="relative flex min-h-[400px] flex-col rounded-2xl border border-border bg-card shadow-sm">
          {loading ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-card/70 backdrop-blur-sm">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-6 py-3 font-semibold text-primary shadow-lg">
                <Calendar className="animate-pulse" aria-hidden="true" /> Loading bookings...
              </div>
            </div>
          ) : null}

          <div className="flex-1 overflow-x-auto">
            {error ? (
              <div className="p-6">
                <ErrorState
                  title="Failed to load bookings"
                  message={error}
                  onRetry={() => void fetchBookings()}
                />
              </div>
            ) : visibleBookings.length === 0 && !loading ? (
              <div className="p-6">
                <EmptyState
                  icon={Calendar}
                  title="No bookings"
                  description="There are currently no bookings to display."
                />
              </div>
            ) : (
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Booking
                    </th>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Service
                    </th>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Executor
                    </th>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Schedule & Location
                    </th>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Payment
                    </th>
                    <th scope="col" className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 bg-white">
                  {visibleBookings.map((booking) => {
                    const paymentMeta = PAYMENT_META[booking.paymentStatus] ?? {
                      label: booking.paymentStatus.replace(/_/g, ' '),
                      className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                    };
                    const priority = resolvePriority(booking);
                    const priorityMeta = PRIORITY_META[priority];
                    const quickAction = (() => {
                      switch (booking.status) {
                        case 'pending':
                          return { label: 'Confirm', nextStatus: 'confirmed' as BookingStatus };
                        case 'confirmed':
                        case 'executor_assigned':
                          return { label: 'Start', nextStatus: 'in_progress' as BookingStatus };
                        case 'paused':
                          return { label: 'Resume', nextStatus: 'in_progress' as BookingStatus };
                        case 'in_progress':
                          return { label: 'Complete', nextStatus: 'completed' as BookingStatus };
                        default:
                          return null;
                      }
                    })();

                    return (
                      <tr key={booking.id} className="group transition-colors hover:bg-slate-50/50">
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-violet-100/50 bg-gradient-to-br from-violet-50 to-fuchsia-50 font-bold text-violet-600 shadow-sm">
                              <Settings size={20} className="opacity-80" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-slate-900 transition-colors group-hover:text-violet-600">#{booking.id.slice(0, 8).toUpperCase()}</div>
                              <div className="mt-1 text-xs text-slate-500">Client: {booking.buyerName}</div>
                              <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                                <Phone size={12} /> {booking.buyerPhone || '—'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                              {booking.serviceImage ? (
                                <img
                                  src={buildCloudinaryUrl(booking.serviceImage, { width: 96, height: 96, crop: 'fill' })}
                                  alt={booking.serviceName}
                                  width={48}
                                  height={48}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">IMG</div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <div className="max-w-[180px] truncate text-sm font-semibold text-slate-900">{booking.serviceName}</div>
                              <div className="text-xs text-slate-500">{formatTaxonomyList(booking.categories)}</div>
                              <div className="text-xs text-slate-400">Service ID: {booking.service_id}</div>
                            </div>
                          </div>
                          {booking.notes ? (
                            <div className="mt-2 max-w-[240px] truncate text-[11px] italic text-slate-400" title={booking.notes}>
                              Note: {booking.notes}
                            </div>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-slate-900">{booking.executorName}</div>
                            <div className="text-xs text-slate-500">ID: {booking.executor_id}</div>
                            <div className="text-xs text-slate-500">Phone: {booking.executorPhone || '—'}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <div className="mb-1 flex items-center text-sm font-bold tracking-tight text-slate-800">
                            <CalendarCheck className="mr-2 text-violet-500" size={14} />
                            {formatDateTime(booking.bookingDate)}
                          </div>
                          <div className="flex max-w-max items-center rounded border border-l-2 border-l-violet-400 border-slate-100 bg-white px-2 py-1 text-xs font-medium text-slate-500 shadow-sm">
                            <Clock className="mr-1.5" size={12} />
                            {booking.timeSlot || '—'}
                          </div>
                          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                            <MapPin size={12} /> {booking.location || '—'}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <div className="space-y-2">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${paymentMeta.className}`}>{paymentMeta.label}</span>
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${priorityMeta.className}`}>{priorityMeta.label}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-top">
                          <StatusBadge status={booking.status} label={STATUS_META[booking.status]?.label} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right align-top">
  <div className="flex flex-col items-end gap-2.5">
    
    {/* Top Action Items Container */}
    <div className="flex w-full max-w-[170px] items-center gap-2">
      <button
        type="button"
        onClick={() => router.push(`/seller/bookings/${booking.id}`)}
        aria-label={`View details for booking ${booking.id.slice(0, 8).toUpperCase()}`}
        className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground shadow-sm transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary"
        title="View Details"
      >
        <Eye size={18} aria-hidden="true" />
      </button>

      {quickAction ? (
        <Button
          type="button"
          size="sm"
          disabled={mutatingBookingId === booking.id}
          onClick={() => void handleStatusChange(booking.id, quickAction.nextStatus)}
          className="h-[38px] flex-1 whitespace-nowrap rounded-xl text-xs font-semibold"
        >
          {quickAction.label}
        </Button>
      ) : (
        <div className="h-[38px] flex-1" />
      )}
    </div>

    {/* Dropdown Select Status Element */}
    <div className="relative w-full max-w-[170px]">
      <select
        aria-label={`Update status for booking ${booking.id.slice(0, 8).toUpperCase()}`}
        title="Update status"
        className="w-full cursor-pointer appearance-none rounded-xl border border-input bg-card py-2 pl-3 pr-9 text-left text-sm font-semibold text-foreground shadow-sm outline-none transition-colors hover:bg-muted/50 focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
        value={booking.status}
        onChange={(event) => void handleStatusChange(booking.id, event.target.value as BookingStatus)}
        disabled={mutatingBookingId === booking.id || booking.status === 'completed' || booking.status === 'cancelled' || booking.status === 'failed'}
      >
        {STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>
            {STATUS_META[status].label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>

    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={booking.status === 'completed' || booking.status === 'cancelled' || booking.status === 'failed'}
      onClick={() => setAssigningBookingId(booking.id)}
      className="w-full max-w-[170px] rounded-xl text-xs font-semibold border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
    >
      {booking.executor_id && booking.executor_id !== '—' ? 'Reassign Executor' : 'Assign Service Executor'}
    </Button>

  </div>
</td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {visibleBookings.length > 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/50 px-6 py-4 sm:flex-row sm:items-center">
              <div className="text-sm font-medium text-slate-500">
                Showing <span className="font-bold text-slate-700">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                <span className="font-bold text-slate-700">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of{' '}
                <span className="font-bold text-slate-700">{pagination.total}</span> results
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Previous bookings page"
                  onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: Math.max(1, currentPagination.page - 1) }))}
                  disabled={pagination.page === 1 || loading}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Next bookings page"
                  onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: Math.min(currentPagination.totalPages, currentPagination.page + 1) }))}
                  disabled={pagination.page >= pagination.totalPages || loading}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div >

      <AssignServiceExecutorModal
        isOpen={Boolean(assigningBookingId)}
        onClose={() => setAssigningBookingId(null)}
        token={token || ''}
        defaultBookingId={assigningBookingId || ''}
        onSuccess={() => void fetchBookings()}
      />
    </>
  );
};
