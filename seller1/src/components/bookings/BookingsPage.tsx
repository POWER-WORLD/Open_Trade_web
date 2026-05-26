'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Helmet } from 'react-helmet';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  LayoutGrid,
  RefreshCw,
  Search,
  Settings,
  Users,
  XCircle
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';

type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
type BookingFilterStatus = BookingStatus | 'all';

interface RawBooking {
  booking_id?: string | number;
  bookingId?: string | number;
  buyer_id?: string | number;
  buyerId?: string | number;
  service_id?: string | number;
  serviceId?: string | number;
  status?: string;
  notes?: string;
  booking_date?: string;
  bookingDate?: string;
  time_slot?: string;
  timeSlot?: string;
}

interface Booking {
  id: string;
  buyerId: string;
  serviceId: string;
  status: BookingStatus;
  notes: string;
  bookingDate: string;
  timeSlot: string;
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
  completed_count?: number;
  cancelled_count?: number;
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
  completedBookings: number;
  cancelledBookings: number;
}

const STATUS_FILTERS: BookingFilterStatus[] = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];
const STATUS_OPTIONS: BookingStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];
const PAGE_SIZE = 10;
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

const STATUS_META: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' }
};

interface FiltersState {
  status: BookingFilterStatus;
  search: string;
}

function asString(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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
    status: normalizedStatus,
    notes: asString(rawBooking.notes),
    bookingDate: asString(rawBooking.booking_date ?? rawBooking.bookingDate),
    timeSlot: asString(rawBooking.time_slot ?? rawBooking.timeSlot)
  };
}

function normalizeResponse(response: BookingApiResponse): { bookings: Booking[]; pagination: BookingPagination; stats: BookingStats } {
  const rawBookings = response.data?.bookings ?? response.data?.items ?? response.bookings ?? response.items ?? [];
  const bookings = Array.isArray(rawBookings) ? rawBookings.map(normalizeBooking) : [];
  const stats = response.data?.stats ?? response.stats ?? {};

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
      pendingBookings: asNumber(stats.pending_count, bookings.filter((booking) => booking.status === 'pending').length),
      completedBookings: asNumber(stats.completed_count, bookings.filter((booking) => booking.status === 'completed').length),
      cancelledBookings: asNumber(stats.cancelled_count, bookings.filter((booking) => booking.status === 'cancelled').length)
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
  const [filters, setFilters] = useState<FiltersState>({ status: 'all', search: '' });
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
        search: filters.search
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
  }, [filters.search, filters.status, pagination.limit, pagination.page, token]);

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

  const visibleOrders = useMemo(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesSearch =
        !normalizedSearch ||
        booking.id.toLowerCase().includes(normalizedSearch) ||
        booking.buyerId.toLowerCase().includes(normalizedSearch) ||
        booking.serviceId.toLowerCase().includes(normalizedSearch) ||
        booking.notes.toLowerCase().includes(normalizedSearch);

      return matchesSearch;
    });
  }, [bookings, filters.search]);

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

        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">Booking controls</p>
              <p className="mt-1 text-sm text-gray-500">Find a booking and change its status from one place.</p>
            </div>

            <form className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-2xl" onSubmit={handleSearchSubmit}>
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by ID, Buyer, or Service..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
              </div>

              <button type="submit" className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                Search
              </button>
            </form>
            <div className="relative flex items-center">
              <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by status"
                value={filters.status}
                onChange={(event) => {
                  setFilters((currentFilters) => ({ ...currentFilters, status: event.target.value as BookingFilterStatus }));
                  setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
                }}
                className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>


          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <LayoutGrid className="h-4 w-4" />
                <span>Total</span>
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{stats?.totalBookings ?? 0}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-blue/50 px-4 py-3 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <Clock className="h-4 w-4" />
                <span>Pending</span>
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{stats?.pendingBookings ?? 0}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <CheckCircle className="h-4 w-4" />
                <span>Completed</span>
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{stats?.completedBookings ?? 0}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-slate-500">
                <XCircle className="h-4 w-4" />
                <span>Cancelled</span>
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">{stats?.cancelledBookings ?? 0}</div>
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
            {visibleOrders.length === 0 && !loading ? (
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
                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Booking Info
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Service
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Schedule
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 bg-white">
                  {visibleOrders.map((booking) => (
                    <tr key={booking.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="whitespace-nowrap px-6 py-4 align-top">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-violet-100/50 bg-gradient-to-br from-violet-50 to-fuchsia-50 font-bold text-violet-600 shadow-sm">
                            <Settings size={20} className="opacity-80" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900 transition-colors group-hover:text-violet-600">#{booking.id.slice(0, 8).toUpperCase()}</div>
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                              Client: <span className="flex items-center gap-1 rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-600"><Users size={10} />{booking.buyerId}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-[200px] px-6 py-4 text-sm text-slate-600">
                        <div className="truncate font-semibold tracking-tight text-slate-800">{booking.serviceId}</div>
                        {booking.notes ? (
                          <div className="mt-1 truncate text-[11px] italic text-slate-400" title={booking.notes}>
                            Note: {booking.notes}
                          </div>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap bg-slate-50/30 px-6 py-4">
                        <div className="mb-1 flex items-center text-sm font-bold tracking-tight text-slate-800">
                          <CalendarCheck className="mr-2 text-violet-500" size={14} />
                          {formatDateTime(booking.bookingDate)}
                        </div>
                        <div className="flex max-w-max items-center rounded border border-l-2 border-l-violet-400 border-slate-100 bg-white px-2 py-1 text-xs font-medium text-slate-500 shadow-sm">
                          <Clock className="mr-1.5" size={12} />
                          {booking.timeSlot || '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/seller/bookings/${booking.id}`)}
                          className="inline-flex items-center justify-center rounded-xl border border-transparent p-2.5 text-slate-400 shadow-sm transition-all hover:border-violet-100 hover:bg-violet-50 hover:text-violet-600"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                        <select
                          title="Update status"
                          className="cursor-pointer rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-sm font-semibold text-slate-700 shadow-sm outline-none transition-colors hover:bg-slate-50 focus:ring-2 focus:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                          value={booking.status}
                          onChange={(event) => void handleStatusChange(booking.id, event.target.value as BookingStatus)}
                          disabled={mutatingBookingId === booking.id || booking.status === 'completed' || booking.status === 'cancelled'}
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_META[status].label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {visibleOrders.length > 0 ? (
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
