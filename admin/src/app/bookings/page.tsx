"use client";

import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Search, RefreshCw, AlertCircle } from 'lucide-react';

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

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadBookings = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await fetch('/api/admin/bookings', { cache: 'no-store' });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error || 'Unable to load bookings.');
        }
        setBookings(Array.isArray(payload) ? payload : Array.isArray(payload?.bookings) ? payload.bookings : []);
      } catch (err) {
        setBookings([]);
        setError(err instanceof Error ? err.message : 'Unable to load bookings.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadBookings();
  }, [reloadToken]);

  const filteredBookings = useMemo(() => {
    let result = bookings;
    if (statusFilter !== 'all') {
      result = result.filter((b) => {
        const status = (b.booking_status || '').toLowerCase();
        return status === statusFilter.toLowerCase();
      });
    }
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (b) => {
          const bookingId = (b.booking_id || '').toLowerCase();
          const buyerId = (b.buyer_id || '').toLowerCase();
          const providerId = (b.provider_id || '').toLowerCase();
          const serviceId = (b.service_id || '').toLowerCase();
          return (
            bookingId.includes(query) ||
            buyerId.includes(query) ||
            providerId.includes(query) ||
            serviceId.includes(query)
          );
        }
      );
    }
    return result;
  }, [bookings, statusFilter, searchTerm]);

  const totalValue = useMemo(() => {
    return bookings.reduce((sum, b) => sum + (Number(b.service_price) || 0), 0);
  }, [bookings]);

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-zinc-900" />
            Bookings Management
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">
            Monitor and manage service provider bookings across buyers and service executors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search booking ID, buyer, provider..."
              className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-sm transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Bookings</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{bookings.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Booking Value</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Filtered Count</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{filteredBookings.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status Filter</p>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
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

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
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
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-zinc-700" />
                      Loading bookings...
                    </div>
                  </td>
                </tr>
              ) : filteredBookings.length > 0 ? (
                filteredBookings.map((b) => {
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
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                    No bookings found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
