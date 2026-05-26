'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft as FiArrowLeft,
  BadgeDollarSign as FiBadgeDollarSign,
  Calendar as FiCalendar,
  CheckCircle as FiCheckCircle,
  Clock as FiClock,
  FileText as FiFileText,
  MapPin as FiMapPin,
  Phone as FiPhone,
  RefreshCw as FiRefreshCw,
  User as FiUser,
  XCircle as FiXCircle,
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';

type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

type BookingAddress = {
  label: string;
  line1: string;
  city: string;
  state: string;
  country: string;
};

type RawBooking = {
  booking_id?: string | number;
  bookingId?: string | number;
  buyer_id?: string | number;
  buyerId?: string | number;
  buyer_name?: string;
  buyerName?: string;
  service_id?: string | number;
  serviceId?: string | number;
  service_name?: string;
  serviceName?: string;
  provider_id?: string | number;
  providerId?: string | number;
  provider_name?: string;
  providerName?: string;
  status?: string;
  notes?: string;
  booking_date?: string;
  bookingDate?: string;
  time_slot?: string;
  timeSlot?: string;
  duration?: string | number;
  price?: string | number;
  payment_status?: string;
  paymentStatus?: string;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  location?: string;
  address?: Partial<BookingAddress> & {
    address_line?: string;
    addressLine1?: string;
    line1?: string;
  };
  contact_phone?: string;
  contactPhone?: string;
};

type Booking = {
  id: string;
  buyerId: string;
  buyerName: string;
  serviceId: string;
  serviceName: string;
  providerId: string;
  providerName: string;
  status: BookingStatus;
  notes: string;
  bookingDate: string;
  timeSlot: string;
  duration: string;
  price: number;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  location: string;
  contactPhone: string;
  address: BookingAddress | null;
};

const STATUS_OPTIONS: BookingStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];
const PAGE_SIZE_STATUS: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
};

const BOOKING_FLOW: BookingStatus[] = ['pending', 'confirmed', 'completed'];

function asString(value: unknown, fallback = '—'): string {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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
        minute: '2-digit',
      });
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
}

function formatCurrency(amount: number): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

function normalizeStatus(value: string | undefined): BookingStatus {
  const normalized = asString(value, 'pending').toLowerCase();
  return STATUS_OPTIONS.includes(normalized as BookingStatus) ? (normalized as BookingStatus) : 'pending';
}

function normalizeBooking(rawBooking: RawBooking): Booking {
  const address = rawBooking.address;
  const normalizedAddress =
    address && typeof address === 'object'
      ? {
          label: asString(address.label ?? address.line1 ?? address.city ?? address.state, 'Service address'),
          line1: asString(address.line1 ?? address.address_line ?? address.addressLine1 ?? rawBooking.location, '—'),
          city: asString(address.city),
          state: asString(address.state),
          country: asString(address.country),
        }
      : null;

  return {
    id: asString(rawBooking.booking_id ?? rawBooking.bookingId, ''),
    buyerId: asString(rawBooking.buyer_id ?? rawBooking.buyerId),
    buyerName: asString(rawBooking.buyer_name ?? rawBooking.buyerName, 'Anonymous client'),
    serviceId: asString(rawBooking.service_id ?? rawBooking.serviceId),
    serviceName: asString(rawBooking.service_name ?? rawBooking.serviceName, 'Service booking'),
    providerId: asString(rawBooking.provider_id ?? rawBooking.providerId),
    providerName: asString(rawBooking.provider_name ?? rawBooking.providerName, 'Assigned provider'),
    status: normalizeStatus(rawBooking.status),
    notes: asString(rawBooking.notes, ''),
    bookingDate: asString(rawBooking.booking_date ?? rawBooking.bookingDate, ''),
    timeSlot: asString(rawBooking.time_slot ?? rawBooking.timeSlot, 'Flexible'),
    duration: asString(rawBooking.duration, 'Not specified'),
    price: asNumber(rawBooking.price),
    paymentStatus: asString(rawBooking.payment_status ?? rawBooking.paymentStatus, 'pending'),
    createdAt: asString(rawBooking.created_at ?? rawBooking.createdAt, ''),
    updatedAt: asString(rawBooking.updated_at ?? rawBooking.updatedAt, ''),
    location: asString(rawBooking.location, 'On location'),
    contactPhone: asString(rawBooking.contact_phone ?? rawBooking.contactPhone, '—'),
    address: normalizedAddress,
  };
}

function getStatusBadge(status: BookingStatus): { label: string; className: string } {
  return PAGE_SIZE_STATUS[status];
}

function BookingTimeline({ status }: { status: BookingStatus }): JSX.Element {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
        <FiXCircle className="h-4 w-4" />
        Booking cancelled
      </div>
    );
  }

  const currentIndex = BOOKING_FLOW.indexOf(status);

  return (
    <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      {BOOKING_FLOW.map((step, index) => {
        const done = index <= currentIndex;
        const active = index === currentIndex;
        const meta = PAGE_SIZE_STATUS[step];

        return (
          <div key={step} className="flex flex-col items-center gap-2 text-center">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold transition ${
                done ? (active ? 'border-slate-900 bg-slate-900 text-white shadow-md' : 'border-emerald-500 bg-emerald-500 text-white') : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              {done && !active ? <FiCheckCircle className="h-4 w-4" /> : <FiClock className="h-4 w-4" />}
            </div>
            <div>
              <p className={`text-xs font-semibold ${done ? 'text-slate-900' : 'text-slate-400'}`}>{meta.label}</p>
              <p className="text-[11px] text-slate-500">{index === 0 ? 'Request' : index === 1 ? 'Approved' : 'Finished'}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

export const BookingDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  const fetchBooking = useCallback(async (): Promise<void> => {
    if (!token || !id) return;

    try {
      setLoading(true);
      setError('');
      const response = await bookingService.getBookingById({ token, bookingId: id });
      const rawBooking = (response as { data?: { booking?: RawBooking } }).data?.booking;
      setBooking(rawBooking ? normalizeBooking(rawBooking) : null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Failed to load booking details';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void fetchBooking();
  }, [fetchBooking]);

  const handleStatusChange = useCallback(
    async (nextStatus: BookingStatus): Promise<void> => {
      if (!token || !id || !booking) return;

      const previousStatus = booking.status;
      setStatusSaving(true);
      setBooking((currentBooking) => (currentBooking ? { ...currentBooking, status: nextStatus } : currentBooking));

      try {
        await bookingService.updateBookingStatus({ token, bookingId: id, status: nextStatus });
        await fetchBooking();
        toast.success('Booking status updated');
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : 'Failed to update booking status';
        setBooking((currentBooking) => (currentBooking ? { ...currentBooking, status: previousStatus } : currentBooking));
        toast.error(message);
      } finally {
        setStatusSaving(false);
      }
    },
    [booking, fetchBooking, id, token]
  );

  const statusBadge = useMemo(() => (booking ? getStatusBadge(booking.status) : null), [booking]);
  const paymentBadge = useMemo(() => (booking ? PAYMENT_META[booking.paymentStatus.toLowerCase()] ?? PAYMENT_META.pending : null), [booking]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-indigo-600 animate-pulse">Loading booking details...</div>;
  }

  if (error) {
    return <div className="m-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-sm">Error: {error}</div>;
  }

  if (!booking) {
    return <div className="m-6 rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500 shadow-sm">Booking not found.</div>;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 p-4 sm:p-6 lg:p-8">
      <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
        <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
              <FiCalendar className="h-3.5 w-3.5" />
              Booking operations overview
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/seller/bookings')}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
              >
                <FiArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Booking #{booking.id.slice(-8).toUpperCase()}</h1>
                <p className="mt-1 text-sm leading-6 text-slate-700 sm:text-base">Review the appointment, service context, and client notes in a seller-friendly workflow.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusBadge?.className ?? ''}`}>{statusBadge?.label ?? 'Pending'}</span>
              {paymentBadge && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${paymentBadge.className}`}>{paymentBadge.label}</span>}
              <span className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 backdrop-blur">Updated {formatDateTime(booking.updatedAt || booking.createdAt)}</span>
            </div>
          </div>

          <div className="rounded-3xl border border-white/20 bg-white/80 p-4 shadow-md backdrop-blur lg:min-w-[280px]">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500 text-white shadow-md shadow-blue-500/20">
                <FiRefreshCw className={statusSaving ? 'h-5 w-5 animate-spin' : 'h-5 w-5'} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Status control</p>
                <p className="text-sm font-medium text-slate-700">Update booking lifecycle</p>
              </div>
            </div>
            <select
              className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              value={booking.status}
              disabled={booking.status === 'completed' || booking.status === 'cancelled' || statusSaving}
              onChange={(event) => void handleStatusChange(event.target.value as BookingStatus)}
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Appointment</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">Service schedule and progress</h2>
              </div>
              <div className="rounded-2xl bg-blue-50 px-4 py-2 text-right">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Price</p>
                <p className="text-lg font-semibold text-blue-900">{formatCurrency(booking.price)}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <FiCalendar className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em]">Booking date</span>
                </div>
                <p className="mt-3 text-lg font-semibold text-slate-950">{formatDate(booking.bookingDate)}</p>
                <p className="mt-1 text-sm text-slate-600">Requested at {booking.timeSlot}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <FiClock className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em]">Duration & payment</span>
                </div>
                <p className="mt-3 text-lg font-semibold text-slate-950">{booking.duration}</p>
                <p className="mt-1 text-sm text-slate-600">{paymentBadge?.label ?? 'Payment pending'}</p>
              </div>
            </div>

            <div className="mt-6">
              <BookingTimeline status={booking.status} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiFileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Notes</p>
                <h2 className="text-lg font-semibold text-slate-950">Client request and service instructions</h2>
              </div>
            </div>
            <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              {booking.notes ? (
                <p className="whitespace-pre-line text-sm leading-7 text-slate-700">{booking.notes}</p>
              ) : (
                <p className="flex min-h-[120px] items-center justify-center text-sm italic text-slate-500">No specific notes were provided by the client.</p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <FiUser className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Client</p>
                <h2 className="text-lg font-semibold text-slate-950">Buyer details</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Client name" value={booking.buyerName} />
              <DetailItem label="Buyer ID" value={booking.buyerId || '—'} />
              <div className="grid grid-cols-[auto,1fr] gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <FiPhone className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Contact</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">{booking.contactPhone}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <FiBadgeDollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Service</p>
                <h2 className="text-lg font-semibold text-slate-950">Marketplace reference</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Service name" value={booking.serviceName} />
              <DetailItem label="Service ID" value={booking.serviceId || '—'} />
              <DetailItem label="Provider" value={booking.providerName} />
              <DetailItem label="Provider ID" value={booking.providerId || '—'} />
              <DetailItem label="Location" value={booking.address ? `${booking.address.line1}${booking.address.city ? `, ${booking.address.city}` : ''}${booking.address.state ? `, ${booking.address.state}` : ''}` : booking.location} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-900/10 bg-slate-950 p-6 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                <FiMapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Address</p>
                <h2 className="text-lg font-semibold">Service location</h2>
              </div>
            </div>

            <div className="mt-5 rounded-3xl border border-white/10 bg-white/5 p-4">
              {booking.address ? (
                <div className="space-y-3 text-sm text-slate-200">
                  <p className="font-medium text-white">{booking.address.label}</p>
                  <p>{booking.address.line1}</p>
                  <p>{[booking.address.city, booking.address.state, booking.address.country].filter(Boolean).join(', ')}</p>
                </div>
              ) : (
                <p className="text-sm text-slate-300">{booking.location}</p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Activity</p>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <span>Created</span>
                <span className="font-semibold text-slate-900">{formatDateTime(booking.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <span>Last updated</span>
                <span className="font-semibold text-slate-900">{formatDateTime(booking.updatedAt || booking.createdAt)}</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default BookingDetailsPage;
