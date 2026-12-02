"use client";

import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Search, RefreshCw, AlertCircle } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';

interface BookingRecord {
  booking_id?: string;
  buyer_id?: string;
  provider_id?: string;
  service_id?: string;
  booking_status?: string;
  service_price?: number;
  booking_time_slot?: string;
  booking_created_at?: string;
  booking_updated_at?: string;
}

const PAGE_SIZE = 25;

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [serverSummary, setServerSummary] = useState<{ totalValue?: number } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadBookings = async () => {
      setIsLoading(true);
      setError('');
      try {
        const url = buildAdminQueryUrl('/api/admin/bookings', {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        });

        const payload = await adminFetchJson<unknown>(url, {
          signal: controller.signal,
          bypassCache: reloadToken > 0,
        });

        if (controller.signal.aborted) return;

        const parsed = extractPaginatedList<BookingRecord>(
          payload,
          ['bookings', 'items'],
          page,
          PAGE_SIZE
        );

        setBookings(parsed.items);
        setTotalItems(parsed.total);
        setTotalPages(parsed.totalPages);
        setIsServerPaginated(parsed.isPaginated);
        setServerSummary((parsed.summary as { totalValue?: number } | undefined) ?? null);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setBookings([]);
        setTotalItems(0);
        setTotalPages(1);
        setServerSummary(null);
        setError(err instanceof Error ? err.message : 'Unable to load bookings.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadBookings();
    return () => controller.abort();
  }, [page, debouncedSearch, statusFilter, reloadToken]);

  const filteredBookings = useMemo(() => {
    if (isServerPaginated) {
      return bookings;
    }

    let result = bookings;
    if (statusFilter !== 'all') {
      result = result.filter((b) => {
        const status = (b.booking_status || '').toLowerCase();
        return status === statusFilter.toLowerCase();
      });
    }
    const query = debouncedSearch.trim().toLowerCase();
    if (query) {
      result = result.filter((b) => {
        const booking_id = (b.booking_id || '').toLowerCase();
        const buyer_id = (b.buyer_id || '').toLowerCase();
        const provider_id = (b.provider_id || '').toLowerCase();
        const service_id = (b.service_id || '').toLowerCase();
        return (
          booking_id.includes(query) ||
          buyer_id.includes(query) ||
          provider_id.includes(query) ||
          service_id.includes(query)
        );
      });
    }
    return result;
  }, [bookings, isServerPaginated, statusFilter, debouncedSearch]);

  const visibleBookings = useMemo(() => {
    if (isServerPaginated) {
      return filteredBookings;
    }
    const start = (page - 1) * PAGE_SIZE;
    return filteredBookings.slice(start, start + PAGE_SIZE);
  }, [filteredBookings, isServerPaginated, page]);

  const effectiveTotalItems = isServerPaginated ? totalItems : filteredBookings.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));

  const totalValue = useMemo(() => {
    if (typeof serverSummary?.totalValue === 'number') {
      return serverSummary.totalValue;
    }
    return bookings.reduce((sum, b) => sum + (Number(b.service_price) || 0), 0);
  }, [bookings, serverSummary]);

  const getStatusBadgeClass = (status?: string) => {
    const s = status?.toLowerCase() || '';
    if (s === 'completed') {
      return 'border-zinc-900 bg-zinc-900 text-white';
    }
    if (s === 'cancelled') {
      return 'border-zinc-200 bg-zinc-50 text-zinc-500';
    }
    return 'border-zinc-200 bg-zinc-100 text-zinc-900 font-medium';
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumbs={[{ label: 'Bookings' }]}
        icon={CalendarCheck}
        title="Bookings Management"
        subtitle="Monitor and manage service bookings across buyers and registered service providers."
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} total
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search booking ID, buyer, provider..."
                className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-xs transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setReloadToken((prev) => prev + 1)}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Bookings</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{effectiveTotalItems.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Booking Value</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Page Count</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{visibleBookings.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status Filter</p>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full bg-white border border-zinc-200 rounded-lg py-1.5 px-2.5 text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-900">
          <AlertCircle className="h-4 w-4 text-zinc-900 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {isLoading ? (
        <TableSkeleton columns={7} rows={6} />
      ) : visibleBookings.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm whitespace-nowrap sm:whitespace-normal">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/75 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Booking ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Buyer ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Provider ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Service ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Fee / Price</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {visibleBookings.map((b) => {
                  const booking_id = b.booking_id || 'n/a';
                  const buyer_id = b.buyer_id || 'N/A';
                  const provider_id = b.provider_id || 'N/A';
                  const service_id = b.service_id || 'N/A';
                  const service_price = Number(b.service_price || 0);
                  const booking_status = b.booking_status || 'Pending';
                  const dateStr = b.booking_created_at;

                  return (
                    <tr key={booking_id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="px-4 sm:px-6 py-3 sm:py-4 font-mono font-medium text-zinc-900">{booking_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-700">{buyer_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-700">{provider_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-500 text-xs">{service_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 font-semibold text-zinc-900">
                        ${service_price.toFixed(2)}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] sm:text-xs uppercase tracking-wider font-semibold ${getStatusBadgeClass(booking_status)}`}>
                          {booking_status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-500 text-xs">
                        {dateStr ? new Date(dateStr).toLocaleString() : 'N/A'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            totalPages={effectiveTotalPages}
            totalItems={effectiveTotalItems}
            pageSize={PAGE_SIZE}
            currentCount={visibleBookings.length}
            itemLabel="bookings"
            isLoading={isLoading}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description={searchTerm || statusFilter !== 'all' ? "No bookings match your selected search query or status filter." : "There are currently no bookings recorded in the system."}
        />
      )}
    </div>
  );
}
