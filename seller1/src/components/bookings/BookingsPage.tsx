'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingService } from '@/services/bookingService';
import {
  Calendar, Search, Eye, Filter, ChevronLeft, ChevronRight,
  CheckCircle, Clock, XCircle, LayoutGrid, CalendarCheck, Settings, Users
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const BookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ status: 'all', search: '' });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { token } = useAuth() as any;

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await bookingService.getBookings({
        token,
        page: pagination.page,
        limit: pagination.limit,
        status: filters.status,
        search: filters.search
      });

      setBookings(res.data?.bookings || []);
      if (res.data?.stats) setStats(res.data.stats);
      if (res.data?.pagination) setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err.message || 'Failed to load bookings');
      toast.error(err.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token, pagination.page, pagination.limit, filters.status, filters.search]);

  useEffect(() => {
    fetchBookings();
    const interval = setInterval(() => {
      fetchBookings();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchBookings]);

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      await bookingService.updateBookingStatus({ token, bookingId, status: newStatus });
      fetchBookings();
    } catch (err: any) {
      toast.error('Failed to update status: ' + err.message);
    }
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters((current) => ({ ...current, search: searchInput }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><CheckCircle size={12}/>Completed</span>;
      case 'confirmed': return <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><CalendarCheck size={12}/>Confirmed</span>;
      case 'cancelled': return <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><XCircle size={12}/>Cancelled</span>;
      default: return <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><Clock size={12}/>Pending</span>;
    }
  };

  if (error) return <div className="p-6 text-red-500 bg-red-50 border border-red-200 rounded-xl m-6">Error: {error}</div>;

  return (
    <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <span className="p-2.5 bg-violet-50 text-violet-600 rounded-xl shadow-sm"><Calendar size={24} /></span>
            Bookings Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-2">Manage service appointments, update schedules, and track completions.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(139,92,246,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-violet-50 text-violet-600 rounded-xl"><LayoutGrid size={24} /></div>
            <div><p className="text-sm font-medium text-slate-500">Total Bookings</p><h3 className="text-2xl font-bold text-slate-900">{stats.total_bookings}</h3></div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(139,92,246,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl"><Clock size={24} /></div>
            <div><p className="text-sm font-medium text-slate-500">Pending Approvals</p><h3 className="text-2xl font-bold text-slate-900">{stats.pending_count}</h3></div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(139,92,246,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle size={24} /></div>
            <div><p className="text-sm font-medium text-slate-500">Completed Jobs</p><h3 className="text-2xl font-bold text-slate-900">{stats.completed_count}</h3></div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(139,92,246,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-rose-50 text-rose-600 rounded-xl"><XCircle size={24} /></div>
            <div><p className="text-sm font-medium text-slate-500">Cancelled</p><h3 className="text-2xl font-bold text-slate-900">{stats.cancelled_count}</h3></div>
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-96 flex">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by ID, Buyer, or Service..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-all"
          />
          <button type="submit" className="hidden" />
        </form>

        <div className="flex w-full sm:w-auto items-center gap-3">
          <div className="relative flex items-center">
            <Filter className="absolute left-3 text-slate-400 z-10" size={16} />
            <select
              title="Filter by status"
              value={filters.status}
              onChange={(event) => {
                setFilters((current) => ({ ...current, status: event.target.value }));
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              className="pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-xl focus:ring-2 focus:ring-violet-500 outline-none appearance-none font-medium transition-colors hover:bg-slate-100 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col relative min-h-[400px]">
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
            <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-lg border border-slate-100 text-violet-600 font-semibold animate-pulse">
              <Calendar className="animate-bounce" /> Loading bookings...
            </div>
          </div>
        )}

        <div className="flex-1 overflow-x-auto">
          {bookings.length === 0 && !loading ? (
            <div className="p-16 text-center flex flex-col items-center justify-center h-full">
              <div className="p-6 bg-slate-50 text-violet-200 rounded-full mb-5 shadow-inner">
                <Calendar size={56} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">No bookings</h3>
              <p className="text-slate-500 max-w-sm mt-2">There are currently no bookings to display.</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50/80">
                <tr>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Booking Info</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Service</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Schedule</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white">
                {bookings.map((booking) => (
                  <tr key={booking.booking_id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 flex-shrink-0 rounded-xl bg-gradient-to-br from-violet-50 to-fuchsia-50 text-violet-600 flex items-center justify-center font-bold border border-violet-100/50 shadow-sm">
                          <Settings size={20} className="opacity-80" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900 group-hover:text-violet-600 transition-colors">#{booking.booking_id.slice(0, 8).toUpperCase()}</div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            Client: <span className="font-mono text-slate-600 bg-slate-100 px-1 py-0.5 rounded flex items-center gap-1"><Users size={10} />{booking.buyer_id}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 max-w-[200px] truncate">
                      <div className="font-semibold text-slate-800 tracking-tight">{booking.service_id}</div>
                      {booking.notes && <div className="text-[11px] text-slate-400 italic mt-1 truncate" title={booking.notes}>Note: {booking.notes}</div>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap bg-slate-50/30">
                      <div className="flex items-center text-sm font-bold text-slate-800 tracking-tight mb-1">
                        <CalendarCheck className="mr-2 text-violet-500 text-xs" size={14} />
                        {new Date(booking.booking_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </div>
                      <div className="flex items-center text-xs text-slate-500 font-medium bg-white px-2 py-1 rounded border border-slate-100 max-w-max border-l-2 border-l-violet-400 shadow-sm">
                        <Clock className="mr-1.5" size={12} />
                        {booking.time_slot}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(booking.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-3">
                      <button
                        onClick={() => navigate(`/seller/bookings/${booking.booking_id}`)}
                        className="inline-flex items-center justify-center p-2.5 text-slate-400 hover:text-violet-600 hover:bg-violet-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-violet-100"
                        title="View Details"
                      >
                        <Eye size={18} />
                      </button>
                      <select
                        title="Update status"
                        className="text-sm font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl py-2 pl-3 pr-8 focus:ring-2 focus:ring-violet-500 outline-none shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                        value={booking.status}
                        onChange={(event) => handleStatusChange(booking.booking_id, event.target.value)}
                        disabled={booking.status === 'completed' || booking.status === 'cancelled'}
                      >
                        <option value="pending" disabled={booking.status !== 'pending'}>Set Pending</option>
                        <option value="confirmed">Confirm</option>
                        <option value="completed">Mark Completed</option>
                        <option value="cancelled">Cancel</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {bookings.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between rounded-b-2xl">
            <div className="text-sm text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-700">{(pagination.page - 1) * pagination.limit + 1}</span> to <span className="font-bold text-slate-700">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of <span className="font-bold text-slate-700">{pagination.total}</span> results
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))} disabled={pagination.page === 1} className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                <ChevronLeft size={18} />
              </button>
              <button onClick={() => setPagination((current) => ({ ...current, page: Math.min(current.totalPages, current.page + 1) }))} disabled={pagination.page >= pagination.totalPages} className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
