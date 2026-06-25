import React, { useEffect, useState, useMemo } from 'react';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, Filter, Phone, MapPin, Eye } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';

import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  status: string;
  booking: any;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/75',
  confirmed: 'bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100/75',
  executor_assigned: 'bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100/75',
  in_progress: 'bg-cyan-50 border-cyan-200 text-cyan-800 hover:bg-cyan-100/75',
  paused: 'bg-orange-50 border-orange-200 text-orange-800 hover:bg-orange-100/75',
  completed: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/75',
  cancelled: 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100/75',
  failed: 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200/75'
};

const CalendarViewPage: React.FC = () => {
  const { token } = useAuth() as any;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const fetchBookings = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await bookingService.getBookings({
        token,
        page: 1,
        limit: 100,
        status: statusFilter === 'all' ? 'all' : statusFilter
      });
      const list = response?.data?.bookings || response?.bookings || [];
      setBookings(list);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [token, statusFilter]);

  const parseSlot = (bookingDateStr: string, timeSlotStr: string): { start: Date; end: Date } => {
    const baseDate = new Date(bookingDateStr);
    if (isNaN(baseDate.getTime())) {
      const today = new Date();
      return { start: today, end: new Date(today.getTime() + 60 * 60 * 1000) };
    }

    const times = (timeSlotStr || '').split('-');
    if (times.length < 2) {
      const start = new Date(baseDate);
      start.setHours(9, 0, 0, 0);
      const end = new Date(baseDate);
      end.setHours(10, 0, 0, 0);
      return { start, end };
    }

    const parseTime = (timeStr: string) => {
      const clean = timeStr.trim().toUpperCase();
      const isPM = clean.includes('PM');
      const isAM = clean.includes('AM');
      const digits = clean.replace(/[APM]/g, '').trim().split(':');
      let hours = parseInt(digits[0] || '0', 10);
      const minutes = parseInt(digits[1] || '0', 10);

      if (isPM && hours < 12) hours += 12;
      if (isAM && hours === 12) hours = 0;
      return { hours, minutes };
    };

    try {
      const startT = parseTime(times[0]);
      const endT = parseTime(times[1]);

      const start = new Date(baseDate);
      start.setHours(startT.hours, startT.minutes, 0, 0);

      const end = new Date(baseDate);
      end.setHours(endT.hours, endT.minutes, 0, 0);

      return { start, end };
    } catch {
      const start = new Date(baseDate);
      start.setHours(9, 0, 0, 0);
      const end = new Date(baseDate);
      end.setHours(10, 0, 0, 0);
      return { start, end };
    }
  };

  const events = useMemo(() => {
    return bookings.map((booking) => {
      const dateStr = booking.booking_date || booking.bookingDate;
      const slotStr = booking.time_slot || booking.timeSlot;
      const { start, end } = parseSlot(dateStr, slotStr);

      const buyerName = booking.buyer_name || booking.buyerName || 'Anonymous client';
      const serviceName = booking.service_name || booking.serviceName || 'Service appointment';

      return {
        id: String(booking.booking_id || booking.bookingId),
        title: `${serviceName} (${buyerName})`,
        start,
        end,
        status: (booking.status || 'pending').toLowerCase(),
        booking
      };
    });
  }, [bookings]);

  const handleSelectEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
  };

  const eventPropGetter = (event: CalendarEvent) => {
    const baseColorClass = STATUS_COLORS[event.status] || 'bg-slate-100 border-slate-200 text-slate-800';
    return {
      className: `border border-solid rounded-lg px-2 py-0.5 text-xs font-semibold shadow-sm transition-all ${baseColorClass}`
    };
  };

  const breadcrumbs = [
    { label: 'Dashboard', href: '/seller/dashboard' },
    { label: 'Calendar' },
    { label: 'Grid View' }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar View"
        subtitle="Track your scheduled appointments, filter jobs by status, and plan slots in an interactive calendar grid."
        breadcrumbs={breadcrumbs}
        badgeText="Interactive Schedulers"
        badgeIcon={<CalendarIcon className="h-3.5 w-3.5 text-blue-600" />}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Filter Appointments</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                statusFilter === status
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Core Grid */}
        <Card className="lg:col-span-3 shadow-sm border-slate-100 overflow-hidden">
          <CardContent className="p-6">
            {loading ? (
              <div className="flex h-[600px] items-center justify-center">
                <LoadingSpinner className="h-8 w-8 text-blue-600" />
              </div>
            ) : (
              <div className="h-[600px] text-slate-800">
                <Calendar
                  localizer={localizer}
                  events={events}
                  startAccessor="start"
                  endAccessor="end"
                  defaultView={Views.MONTH}
                  views={['month', 'week', 'day']}
                  onSelectEvent={handleSelectEvent}
                  eventPropGetter={eventPropGetter}
                  style={{ height: '100%' }}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Selected Event Side Drawer or Details View */}
        <Card className="shadow-sm border-slate-100 overflow-hidden h-fit">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-blue-600" />
              Appointment Inspector
            </h3>
          </div>
          <CardContent className="p-6">
            {selectedEvent ? (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Service booked</span>
                  <h4 className="font-bold text-slate-900 text-lg leading-tight">
                    {selectedEvent.booking.service_name || selectedEvent.booking.serviceName || 'Service Job'}
                  </h4>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold mt-2 capitalize ${
                    STATUS_COLORS[selectedEvent.status] || 'bg-slate-100 text-slate-800'
                  }`}>
                    {selectedEvent.status}
                  </span>
                </div>

                <hr className="border-slate-100" />

                <div className="space-y-3">
                  <div className="flex gap-3">
                    <div className="rounded-lg bg-slate-50 p-2 h-fit text-slate-400">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Schedule Slot</span>
                      <span className="text-sm font-semibold text-slate-700">
                        {selectedEvent.booking.booking_date || selectedEvent.booking.bookingDate}
                      </span>
                      <span className="text-xs text-slate-500 block">
                        {selectedEvent.booking.time_slot || selectedEvent.booking.timeSlot || 'Not specified'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="rounded-lg bg-slate-50 p-2 h-fit text-slate-400">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Client Contact</span>
                      <span className="text-sm font-semibold text-slate-700">
                        {selectedEvent.booking.buyer_name || selectedEvent.booking.buyerName || 'Anonymous client'}
                      </span>
                      <span className="text-xs text-slate-500 block">
                        {selectedEvent.booking.buyer_phone || selectedEvent.booking.buyerPhone || 'No phone'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="rounded-lg bg-slate-50 p-2 h-fit text-slate-400">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Job Location</span>
                      <span className="text-xs text-slate-600 block leading-normal mt-0.5">
                        {selectedEvent.booking.location || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedEvent.booking.notes && (
                  <div className="bg-slate-50 rounded-xl p-3.5 text-xs text-slate-600 italic border border-slate-100">
                    "{selectedEvent.booking.notes}"
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/seller/bookings/${selectedEvent.id}`)}
                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 rounded-xl text-sm transition-all"
                  >
                    <Eye className="h-4 w-4" /> View Full Booking
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-2">
                <CalendarIcon className="h-10 w-10 mx-auto text-slate-200" />
                <p className="text-sm">Click an appointment on the grid to inspect details and perform status changes.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Styled Override for react-big-calendar */}
      <style jsx global>{`
        .rbc-calendar {
          font-family: inherit;
        }
        .rbc-header {
          font-weight: 700;
          color: #475569;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 12px 6px !important;
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
        }
        .rbc-month-view, .rbc-time-view {
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e2e8f0 !important;
        }
        .rbc-today {
          background-color: #eff6ff !important;
        }
        .rbc-event {
          background-color: transparent !important;
          border: none !important;
          padding: 0 !important;
        }
        .rbc-show-more {
          color: #2563eb !important;
          font-weight: 600;
          font-size: 11px;
        }
        .rbc-toolbar button {
          border: 1px solid #cbd5e1 !important;
          color: #475569 !important;
          font-weight: 600 !important;
          font-size: 13px !important;
          border-radius: 8px !important;
          margin-right: 4px;
          transition: all 0.2s;
        }
        .rbc-toolbar button:hover {
          background-color: #f1f5f9 !important;
          color: #0f172a !important;
        }
        .rbc-toolbar button.rbc-active {
          background-color: #0f172a !important;
          color: #ffffff !important;
          border-color: #0f172a !important;
        }
        .rbc-toolbar-label {
          font-weight: 700 !important;
          color: #0f172a !important;
          font-size: 16px !important;
        }
      `}</style>
    </div>
  );
};

export default CalendarViewPage;
