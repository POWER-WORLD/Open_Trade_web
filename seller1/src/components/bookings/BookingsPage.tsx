'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Helmet } from 'react-helmet';
import {
  Calendar,
  CalendarCheck,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  LayoutGrid,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Settings,
  Users,
  XCircle
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';

type BookingStatus = 'pending' | 'confirmed' | 'executor_assigned' | 'in_progress' | 'paused' | 'completed' | 'cancelled' | 'failed';
type BookingFilterStatus = BookingStatus | 'all';

interface RawBooking {
  booking_id?: string | number;
  bookingId?: string | number;
  buyer_id?: string | number;
  buyerId?: string | number;
  buyer_name?: string;
  buyerName?: string;
  buyer_phone?: string;
  buyerPhone?: string;
  service_id?: string | number;
  serviceId?: string | number;
  service_name?: string;
  serviceName?: string;
  service_image?: string;
  serviceImage?: string;
  service_thumbnail?: string;
  serviceThumbnail?: string;
  service_category?: string;
  serviceCategory?: string;
  status?: string;
  notes?: string;
  executor_id?: string | number;
  executorId?: string | number;
  executor_name?: string;
  executorName?: string;
  executor_phone?: string;
  executorPhone?: string;
  payment_status?: string;
  paymentStatus?: string;
  booking_date?: string;
  bookingDate?: string;
  time_slot?: string;
  timeSlot?: string;
  location?: string;
}

interface Booking {
  id: string;
  buyerId: string;
  serviceId: string;
  buyerName: string;
  buyerPhone: string;
  serviceName: string;
  serviceImage: string;
  serviceCategory: string;
  executorId: string;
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
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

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
    id: asString(rawBooking.booking_id ?? rawBooking.bookingId),
    buyerId: asString(rawBooking.buyer_id ?? rawBooking.buyerId),
    serviceId: asString(rawBooking.service_id ?? rawBooking.serviceId),
    buyerName: asString(rawBooking.buyer_name ?? rawBooking.buyerName, 'Anonymous client'),
    buyerPhone: asString(rawBooking.buyer_phone ?? rawBooking.buyerPhone, '—'),
    serviceName: asString(rawBooking.service_name ?? rawBooking.serviceName, 'Service booking'),
    serviceImage: asString(rawBooking.service_image ?? rawBooking.serviceImage ?? rawBooking.service_thumbnail ?? rawBooking.serviceThumbnail),
    serviceCategory: asString(rawBooking.service_category ?? rawBooking.serviceCategory, '—'),
    executorId: asString(rawBooking.executor_id ?? rawBooking.executorId, '—'),
    executorName: asString(rawBooking.executor_name ?? rawBooking.executorName, 'Unassigned'),
    executorPhone: asString(rawBooking.executor_phone ?? rawBooking.executorPhone, '—'),
    status: normalizedStatus,
    notes: asString(rawBooking.notes),
    bookingDate: asString(rawBooking.booking_date ?? rawBooking.bookingDate),
    timeSlot: asString(rawBooking.time_slot ?? rawBooking.timeSlot),
    location: asString(rawBooking.location, '—'),
    paymentStatus: normalizeMaybeStatus(rawBooking.payment_status ?? rawBooking.paymentStatus)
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

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
}

function BookingStatusBadge({ status }: { status: BookingStatus }): JSX.Element {
  const meta = STATUS_META[status];

  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>{meta.label}</span>;
}

export const BookingsPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<BookingStats | null>(null);
  const [pagination, setPagination] = useState<BookingPagination>({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState<FiltersState>({ status: 'all', search: '', executor: 'all', paymentStatus: 'all' });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutatingBookingId, setMutatingBookingId] = useState<string | null>(null);

  const fetchBookings = useCallback(async (): Promise<void> => {
    if (!token) return;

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
        paymentStatus: filters.paymentStatus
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
  }, [filters.executor, filters.paymentStatus, filters.search, filters.status, pagination.limit, pagination.page, token]);

  useEffect(() => {
    const loadIfVisible = () => {
      if (document.hidden) return;
      void fetchBookings();
    };

    if (!document.hidden) {
      void fetchBookings();
    }

    const intervalId = window.setInterval(() => {
      loadIfVisible();
    }, REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void fetchBookings();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchBookings]);

  const handleStatusChange = useCallback(
    async (bookingId: string, nextStatus: BookingStatus): Promise<void> => {
      if (!token) return;

      const previousBookings = bookings;
      setMutatingBookingId(bookingId);
      setBookings((currentBookings) =>
        currentBookings.map((booking) => (booking.id === bookingId ? { ...booking, status: nextStatus } : booking))
      );

      try {
        await bookingService.updateBookingStatus({ token, bookingId, status: nextStatus });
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
        booking.buyerId.toLowerCase().includes(normalizedSearch) ||
        booking.buyerName.toLowerCase().includes(normalizedSearch) ||
        booking.buyerPhone.toLowerCase().includes(normalizedSearch) ||
        booking.serviceId.toLowerCase().includes(normalizedSearch) ||
        booking.serviceName.toLowerCase().includes(normalizedSearch) ||
        booking.serviceCategory.toLowerCase().includes(normalizedSearch) ||
        booking.executorName.toLowerCase().includes(normalizedSearch) ||
        booking.executorId.toLowerCase().includes(normalizedSearch) ||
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

  if (error) {
    return <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-500">Error: {error}</div>;
  }

  return (
    <>
      <Helmet>
        <title>Bookings Dashboard - Manage Appointments & Schedules</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <Calendar className="h-3.5 w-3.5" />
                Live booking operations
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Bookings Dashboard</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                Manage service appointments, update schedules, and track completions in a responsive seller workflow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchBookings()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-blue-600"
              >
                <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                Refresh
              </button>

            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          {/* Top Section: Header, Search, and Filters */}
          <div className="flex flex-col gap-6">

            {/* Header & Search Bar Row */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-blue-700">Booking controls</p>
                <p className="mt-1 text-sm text-gray-500">Find a booking and change its status from one place.</p>
              </div>

              <form className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-xl" onSubmit={handleSearchSubmit}>
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search by ID, client, service, or location"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <button type="submit" className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto w-full whitespace-nowrap">
                  Search
                </button>
              </form>
            </div>

            {/* Filters Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:flex-wrap lg:gap-4 border-t border-slate-100 pt-4">
              {/* Status Filter */}
              <div className="relative flex items-center w-full lg:w-auto">
                <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
                <select
                  title="Filter by status"
                  value={filters.status}
                  onChange={(event) => {
                    setFilters((currentFilters) => ({ ...currentFilters, status: event.target.value as BookingFilterStatus }));
                    setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
                  }}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="executor_assigned">Executor Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="failed">Failed</option>
                </select>
                <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
              </div>

              {/* Executor Filter */}
              <div className="relative flex items-center w-full lg:w-auto">
                <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
                <select
                  title="Filter by executor assignment"
                  value={filters.executor}
                  onChange={(event) => setFilters((currentFilters) => ({ ...currentFilters, executor: event.target.value as FiltersState['executor'] }))}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
                >
                  <option value="all">All Executors</option>
                  <option value="assigned">Assigned</option>
                  <option value="unassigned">Unassigned</option>
                </select>
                <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
              </div>

              {/* Payment Filter */}
              <div className="relative flex items-center w-full lg:w-auto sm:col-span-2 md:col-span-1">
                <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
                <select
                  title="Filter by payment status"
                  value={filters.paymentStatus}
                  onChange={(event) => setFilters((currentFilters) => ({ ...currentFilters, paymentStatus: event.target.value as FiltersState['paymentStatus'] }))}
                  className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
                >
                  <option value="all">All Payments</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                </select>
                <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
              </div>
            </div>

          </div>

          {/* Bottom Section: Stat Cards Grid */}
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 border-t border-slate-100 pt-6">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <LayoutGrid className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Total</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.totalBookings ?? 0}</div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-blue-600">
                <Clock className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Active</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.activeBookings ?? 0}</div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <CheckCircle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Upcoming</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.upcomingBookings ?? 0}</div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <XCircle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Completed</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.completedBookings ?? 0}</div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <XCircle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Cancelled</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.cancelledBookings ?? 0}</div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <Users className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate">Active execs</span>
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 md:text-2xl truncate">{stats?.activeExecutors ?? 0}</div>
            </div>
          </div>
        </div>


        <div className="relative flex min-h-[400px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-sm">
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-6 py-3 font-semibold text-violet-600 shadow-lg animate-pulse">
                <Calendar className="animate-bounce" /> Loading bookings...
              </div>
            </div>
          ) : null}

          <div className="flex-1 overflow-x-auto">
            {visibleBookings.length === 0 && !loading ? (
              <div className="flex h-full flex-col items-center justify-center p-16 text-center">
                <div className="mb-5 rounded-full bg-slate-50 p-6 text-violet-200 shadow-inner">
                  <Calendar size={56} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">No bookings</h3>
                <p className="mt-2 max-w-sm text-slate-500">There are currently no bookings to display.</p>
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
                                <img src={booking.serviceImage} alt={booking.serviceName} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">IMG</div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <div className="max-w-[180px] truncate text-sm font-semibold text-slate-900">{booking.serviceName}</div>
                              <div className="text-xs text-slate-500">{booking.serviceCategory}</div>
                              <div className="text-xs text-slate-400">Service ID: {booking.serviceId}</div>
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
                            <div className="text-xs text-slate-500">ID: {booking.executorId}</div>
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
                          <BookingStatusBadge status={booking.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right align-top">
  <div className="flex flex-col items-end gap-2.5">
    
    {/* Top Action Items Container */}
    <div className="flex w-full max-w-[170px] items-center gap-2">
      <button
        type="button"
        onClick={() => navigate(`/seller/bookings/${booking.id}`)}
        className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 shadow-sm transition-all hover:border-violet-100 hover:bg-violet-50 hover:text-violet-600"
        title="View Details"
      >
        <Eye size={18} />
      </button>

      {quickAction ? (
        <button
          type="button"
          disabled={mutatingBookingId === booking.id}
          onClick={() => void handleStatusChange(booking.id, quickAction.nextStatus)}
          className="inline-flex h-[38px] flex-1 items-center justify-center rounded-xl bg-slate-950 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
        >
          {quickAction.label}
        </button>
      ) : (
        /* Empty layout spacer matching active button height when quickAction is null */
        <div className="h-[38px] flex-1" />
      )}
    </div>

    {/* Dropdown Select Status Element */}
    <div className="relative w-full max-w-[170px]">
      <select
        title="Update status"
        className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-slate-700 shadow-sm outline-none transition-colors hover:bg-slate-50 focus:ring-2 focus:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-60 text-left"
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
      <span className="absolute right-3 top-1/2 -translate-y-1/2 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
    </div>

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
                <button
                  type="button"
                  onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: Math.max(1, currentPagination.page - 1) }))}
                  disabled={pagination.page === 1 || loading}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: Math.min(currentPagination.totalPages, currentPagination.page + 1) }))}
                  disabled={pagination.page >= pagination.totalPages || loading}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div >
    </>
  );
};
