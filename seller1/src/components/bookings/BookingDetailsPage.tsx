'use client';

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingService } from '@/services/bookingService';
import { ArrowLeft as FiArrowLeft, Calendar as FiCalendar, Clock as FiClock, User as FiUser, FileText as FiFileText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const BookingDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth() as any;
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBooking = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await bookingService.getBookingById({ token, bookingId: id });
      setBooking(res.data?.booking);
    } catch (err: any) {
      setError(err.message || 'Failed to load booking details');
      toast.error(err.message || 'Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooking();
  }, [id, token]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      await bookingService.updateBookingStatus({ token, bookingId: id, status: newStatus });
      fetchBooking();
    } catch (err: any) {
      toast.error('Failed to update status: ' + err.message);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-indigo-600 animate-pulse">Loading booking details...</div>;
  if (error) return <div className="p-6 text-red-500 bg-red-50 rounded-lg shadow border border-red-200 m-6">Error: {error}</div>;
  if (!booking) return <div className="p-6 text-gray-500 m-6 text-center shadow rounded-lg border">Booking not found.</div>;

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-emerald-50 text-emerald-600 border-emerald-200';
      case 'cancelled': return 'bg-rose-50 text-rose-600 border-rose-200';
      case 'confirmed': return 'bg-indigo-50 text-indigo-600 border-indigo-200';
      default: return 'bg-amber-50 text-amber-600 border-amber-200';
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/seller/bookings')} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
            <FiArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">Booking #{booking.booking_id.toString().slice(-6)}</h1>
            <p className="text-sm text-slate-500 flex items-center gap-2">Booked on {new Date(booking.created_at).toLocaleDateString()}</p>
          </div>
        </div>

        <div className={`flex items-center gap-3 px-4 py-2 rounded-xl border ${getStatusStyles(booking.status)}`}>
          <div className="w-2 h-2 rounded-full bg-current animate-pulse" />
          <select
            className="text-sm font-semibold bg-transparent border-0 focus:ring-0 cursor-pointer p-0 capitalize text-inherit"
            value={booking.status}
            onChange={(event) => handleStatusChange(event.target.value)}
            disabled={booking.status === 'completed' || booking.status === 'cancelled'}
          >
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform duration-500 text-indigo-600">
            <FiCalendar size={120} />
          </div>
          <h2 className="flex items-center gap-2 font-semibold text-slate-800 text-lg mb-6 relative z-10">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><FiCalendar size={18} /></span>
            Service Schedule
          </h2>
          <div className="space-y-5 relative z-10">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Date</p>
              <p className="text-lg text-slate-800 font-medium">
                {new Date(booking.booking_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Time Slot</p>
              <p className="text-lg text-slate-800 font-medium flex items-center gap-2">
                <FiClock className="text-indigo-500" />
                {booking.time_slot}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800 text-lg mb-6">
            <span className="p-2 bg-violet-50 text-violet-600 rounded-lg"><FiUser size={18} /></span>
            Details & Service
          </h2>
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Buyer/Client ID</p>
              <p className="text-base text-slate-700 font-medium">{booking.buyer_id}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Service ID</p>
              <p className="text-base text-slate-700 font-medium bg-slate-50 border border-slate-100 py-1 px-3 rounded-md inline-block">{booking.service_id}</p>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 shadow-lg border border-slate-700 text-white">
          <h2 className="flex items-center gap-2 font-semibold text-slate-100 text-lg mb-4">
            <span className="p-2 bg-slate-800 rounded-lg"><FiFileText size={18} className="text-amber-400" /></span>
            Booking Notes & Request
          </h2>
          <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50">
            {booking.notes ? (
              <p className="text-slate-300 leading-relaxed min-h-[80px]">{booking.notes}</p>
            ) : (
              <p className="text-slate-500 italic flex items-center justify-center min-h-[80px]">No specific notes provided by client.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
