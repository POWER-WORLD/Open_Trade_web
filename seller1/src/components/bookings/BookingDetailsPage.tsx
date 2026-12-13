'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  ArrowLeft as FiArrowLeft,
  BadgeDollarSign as FiBadgeDollarSign,
  Calendar as FiCalendar,
  CheckCircle as FiCheckCircle,
  ChevronRight,
  Clock as FiClock,
  FileText as FiFileText,
  MapPin as FiMapPin,
  Phone as FiPhone,
  RefreshCw as FiRefreshCw,
  User as FiUser,
  XCircle as FiXCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatTaxonomyList, normalizeTaxonomyValues } from '@/lib/taxonomy';

import {
  ActivityTimelineCard,
  AssignmentCard,
  BookingTimeline as SharedBookingTimeline,
  LogisticsInfoCard,
  OperationalStatusBadge,
  PaymentSummaryCard,
  ServiceProgressCard,
} from '@/components/operations/OperationalWidgets';
import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { AssignServiceExecutorModal } from '@/components/workforce/WorkforceAssignmentModals';
import { formatCurrency as formatCurrencyInr } from '@/utils/formatters';

type BookingStatus = 'pending' | 'confirmed' | 'executor_assigned' | 'in_progress' | 'paused' | 'completed' | 'cancelled' | 'failed';

type BookingAddress = {
  label: string;
  line1: string;
  city: string;
  state: string;
  country: string;
};

type RawBooking = {
  booking_id?: string | number;
  buyer_id?: string | number;
  buyer_full_name?: string;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_phone?: string;
  service_id?: string | number;
  service_name?: string;
  categories?: string[] | string;
  subcategories?: string[] | string;
  package_selected?: string;
  addons?: string;
  estimated_duration?: string | number;
  service_requirements?: string;
  service_notes?: string;
  provider_id?: string | number;
  provider_name?: string;
  executor_id?: string | number;
  executor_name?: string;
  executor_phone?: string;
  executor_status?: string;
  arrival_eta?: string;
  status?: string;
  notes?: string;
  special_instructions?: string;
  booking_date?: string;
  time_slot?: string;
  duration?: string | number;
  price?: string | number;
  booking_amount?: string | number;
  currency?: string;
  taxes?: string | number;
  tax_amount?: string | number;
  platform_fee?: string | number;
  seller_settlement_amount?: string | number;
  executor_payout?: string | number;
  payment_status?: string;
  settlement_status?: string;
  booking_created_at?: string;
  booking_updated_at?: string;
  created_at?: string;
  updated_at?: string;
  location?: string;
  customer_address?: Partial<BookingAddress> & Record<string, unknown>;
  address?: Partial<BookingAddress> & {
    address_line?: string;
    line1?: string;
  };
  contact_phone?: string;
  customer_otp_verified?: string | boolean;
  customer_signature?: string;
  before_images?: string[] | string;
  after_images?: string[] | string;
  completion_notes?: string;
  reschedule_reason?: string;
  cancellation_reason?: string;
  refund_eligible?: string | boolean;
};

type Booking = {
  id: string;
  bookingReference: string;
  buyer_id: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  service_id: string;
  serviceName: string;
  categories: string[];
  subcategories: string[];
  packageSelected: string;
  addons: string;
  serviceRequirements: string;
  serviceNotes: string;
  provider_id: string;
  providerName: string;
  executor_id: string;
  executorName: string;
  executorPhone: string;
  executorStatus: string;
  arrivalEta: string;
  status: BookingStatus;
  notes: string;
  specialInstructions: string;
  bookingDate: string;
  timeSlot: string;
  duration: string;
  price: number;
  bookingAmount: number;
  taxAmount: number;
  platformFee: number;
  sellerSettlementAmount: number;
  executorPayout: number;
  paymentStatus: string;
  settlementStatus: string;
  createdAt: string;
  updatedAt: string;
  location: string;
  contactPhone: string;
  address: BookingAddress | null;
  customerAddress: BookingAddress | null;
  beforeImages: string[];
  afterImages: string[];
  completionNotes: string;
  customerOtpVerified: string;
  customerSignature: string;
  rescheduleReason: string;
  cancellationReason: string;
  refundEligible: string;
};

const STATUS_OPTIONS: BookingStatus[] = ['pending', 'confirmed', 'executor_assigned', 'in_progress', 'paused', 'completed', 'cancelled', 'failed'];
const PAGE_SIZE_STATUS: Record<BookingStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  executor_assigned: { label: 'Executor assigned', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  in_progress: { label: 'In progress', className: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' },
  paused: { label: 'Paused', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  failed: { label: 'Failed', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
};

const SETTLEMENT_META: Record<string, { label: string; className: string }> = {
  pending: { label: 'Settlement pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  processing: { label: 'Settlement processing', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  completed: { label: 'Settlement completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
};

const BOOKING_FLOW: BookingStatus[] = ['pending', 'confirmed', 'executor_assigned', 'in_progress', 'paused', 'completed'];

function asString(value: unknown, fallback = '—'): string {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => asString(item)).filter((item) => item !== '—');
  }

  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }

  return [];
}

function normalizeFlag(value: unknown): string {
  if (value === true || value === 'true') return 'yes';
  if (value === false || value === 'false') return 'no';
  return asString(value, '—');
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
  return formatCurrencyInr(amount, 'INR');
}

function normalizeStatus(value: string | undefined): BookingStatus {
  const normalized = asString(value, 'pending').toLowerCase();
  return STATUS_OPTIONS.includes(normalized as BookingStatus) ? (normalized as BookingStatus) : 'pending';
}

function normalizeMaybeStatus(value: string | undefined): string {
  return asString(value, 'pending').toLowerCase().replace(/\s+/g, '_');
}

function normalizeNullableAddress(address: RawBooking['customer_address'] | RawBooking['address']): BookingAddress | null {
  if (!address || typeof address !== 'object') return null;

  return {
    label: asString((address as Record<string, unknown>).label ?? (address as Record<string, unknown>).name, 'Service address'),
    line1: asString((address as Record<string, unknown>).line1 ?? (address as Record<string, unknown>).address_line, '—'),
    city: asString((address as Record<string, unknown>).city, '—'),
    state: asString((address as Record<string, unknown>).state, '—'),
    country: asString((address as Record<string, unknown>).country, '—'),
  };
}

function normalizeBooking(rawBooking: RawBooking): Booking {
  const createdAt = asString(rawBooking.booking_created_at ?? rawBooking.created_at, '');
  const normalizedAddress = normalizeNullableAddress(rawBooking.customer_address ?? rawBooking.address);
  const paymentStatus = normalizeMaybeStatus(rawBooking.payment_status);
  const settlementStatus = normalizeMaybeStatus(rawBooking.settlement_status);
  const bookingAmount = asNumber(rawBooking.booking_amount ?? rawBooking.price);
  const taxAmount = asNumber(rawBooking.taxes ?? rawBooking.tax_amount);
  const platformFee = asNumber(rawBooking.platform_fee);
  const sellerSettlementAmount = asNumber(rawBooking.seller_settlement_amount, Math.max(0, bookingAmount + taxAmount - platformFee));
  const executorPayout = asNumber(rawBooking.executor_payout);

  return {
    id: asString(rawBooking.booking_id, ''),
    bookingReference: asString(rawBooking.booking_id, '').slice(-8).toUpperCase(),
    buyer_id: asString(rawBooking.buyer_id),
    buyerName: asString(rawBooking.buyer_full_name ?? rawBooking.buyer_name, 'Anonymous client'),
    buyerEmail: asString(rawBooking.buyer_email, '—'),
    buyerPhone: asString(rawBooking.buyer_phone_number ?? rawBooking.buyer_phone, '—'),
    service_id: asString(rawBooking.service_id),
    serviceName: asString(rawBooking.service_name, 'Service booking'),
    categories: normalizeTaxonomyValues(rawBooking.categories),
    subcategories: normalizeTaxonomyValues(rawBooking.subcategories),
    packageSelected: asString(rawBooking.package_selected, '—'),
    addons: asString(rawBooking.addons, '—'),
    serviceRequirements: asString(rawBooking.service_requirements, '—'),
    serviceNotes: asString(rawBooking.service_notes, '—'),
    provider_id: asString(rawBooking.provider_id),
    providerName: asString(rawBooking.provider_name, 'Assigned provider'),
    executor_id: asString(rawBooking.executor_id, '—'),
    executorName: asString(rawBooking.executor_name, 'Unassigned'),
    executorPhone: asString(rawBooking.executor_phone, '—'),
    executorStatus: asString(rawBooking.executor_status, 'unassigned'),
    arrivalEta: asString(rawBooking.arrival_eta, '—'),
    status: normalizeStatus(rawBooking.status),
    notes: asString(rawBooking.notes, ''),
    specialInstructions: asString(rawBooking.special_instructions, '—'),
    bookingDate: asString(rawBooking.booking_date, ''),
    timeSlot: asString(rawBooking.time_slot, 'Flexible'),
    duration: asString(rawBooking.duration, 'Not specified'),
    price: bookingAmount,
    bookingAmount,
    taxAmount,
    platformFee,
    sellerSettlementAmount,
    executorPayout,
    paymentStatus,
    settlementStatus,
    createdAt,
    updatedAt: asString(rawBooking.booking_updated_at ?? rawBooking.updated_at, ''),
    location: asString(rawBooking.location, 'On location'),
    contactPhone: asString(rawBooking.contact_phone, '—'),
    address: normalizedAddress,
    customerAddress: normalizedAddress,
    beforeImages: asStringArray(rawBooking.before_images),
    afterImages: asStringArray(rawBooking.after_images),
    completionNotes: asString(rawBooking.completion_notes, '—'),
    customerOtpVerified: normalizeFlag(rawBooking.customer_otp_verified),
    customerSignature: asString(rawBooking.customer_signature, '—'),
    rescheduleReason: asString(rawBooking.reschedule_reason, '—'),
    cancellationReason: asString(rawBooking.cancellation_reason, '—'),
    refundEligible: normalizeFlag(rawBooking.refund_eligible),
  };
}

function getStatusBadge(status: BookingStatus): { label: string; className: string } {
  return PAGE_SIZE_STATUS[status];
}

function BookingTimeline({ status }: { status: BookingStatus }): JSX.Element {
  return <SharedBookingTimeline status={status} />;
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
  const params = useParams<{ id?: string | string[] }>();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] ?? '' : rawId ?? '';
  const router = useRouter();
  const { token, loading: authLoading } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [isAssignExecutorOpen, setIsAssignExecutorOpen] = useState(false);

  const fetchBooking = useCallback(async (): Promise<void> => {
    if (!id) {
      setLoading(false);
      return;
    }
    if (!token) {
      if (!authLoading) setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await bookingService.getBookingById({ token, booking_id: id });
      const rawBooking = (response as { data?: { booking?: RawBooking } }).data?.booking;
      setBooking(rawBooking ? normalizeBooking(rawBooking) : null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Failed to load booking details';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [authLoading, id, token]);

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
        await bookingService.updateBookingStatus({ token, booking_id: id, status: nextStatus });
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
  const settlementBadge = useMemo(() => (booking ? SETTLEMENT_META[booking.settlementStatus.toLowerCase()] ?? SETTLEMENT_META.pending : null), [booking]);
  const customerAddress = booking?.customerAddress ?? booking?.address;
  const currentProgress = useMemo(() => {
    if (!booking) return 0;

    const progressMap: Record<BookingStatus, number> = {
      pending: 10,
      confirmed: 25,
      executor_assigned: 45,
      in_progress: 70,
      paused: 80,
      completed: 100,
      cancelled: 0,
      failed: 0,
    };

    return progressMap[booking.status];
  }, [booking]);
  const quickActions = booking
    ? [
        { label: 'Assign Service Executor', tone: 'blue' as const, onClick: () => setIsAssignExecutorOpen(true) },
        { label: 'Cancel booking', tone: 'rose' as const, onClick: () => void handleStatusChange('cancelled') },
        {
          label: 'Contact customer',
          tone: 'emerald' as const,
          onClick: () => {
            const phone = booking.contactPhone !== '—' ? booking.contactPhone : booking.buyerPhone;
            if (phone && phone !== '—') {
              window.open(`tel:${phone}`, '_self');
              return;
            }

            toast.info('Customer contact number is not present in this payload.');
          },
        },
      ]
    : [];
  const bookingActivities = booking
    ? [
        { label: 'Booking created', value: formatDateTime(booking.createdAt), tone: 'blue' as const },
        { label: 'Executor assigned', value: booking.executorName !== 'Unassigned' ? booking.executorName : '—', tone: 'violet' as const },
        { label: 'Service started', value: booking.status === 'in_progress' || booking.status === 'paused' || booking.status === 'completed' ? 'Yes' : '—', tone: 'emerald' as const },
        { label: 'Paused', value: booking.status === 'paused' ? 'Active pause' : '—', tone: 'amber' as const },
        { label: 'Completed', value: booking.status === 'completed' ? 'Completed' : '—', tone: 'emerald' as const },
        { label: 'Updated', value: formatDateTime(booking.updatedAt || booking.createdAt), tone: 'blue' as const },
      ]
    : [];
  const serviceProofItems = booking
    ? [
        { label: 'Before images', value: booking.beforeImages.length > 0 ? `${booking.beforeImages.length} image(s)` : '—' },
        { label: 'After images', value: booking.afterImages.length > 0 ? `${booking.afterImages.length} image(s)` : '—' },
        { label: 'OTP verification', value: booking.customerOtpVerified },
        { label: 'Customer signature', value: booking.customerSignature },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
        <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-600">
                <li className="inline-flex items-center gap-1.5">
                  <span>Sales Management</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <Link href="/seller/bookings" className="hover:text-blue-700 transition-colors">Bookings</Link>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span aria-current="page" className="font-semibold text-slate-900">
                    {booking ? `Booking #${booking.id.slice(-8).toUpperCase()}` : 'Booking Details'}
                  </span>
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Back to bookings"
                  onClick={() => router.push('/seller/bookings')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <div>
                  <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                    {booking ? `Booking #${booking.id.slice(-8).toUpperCase()}` : 'Booking Details'}
                  </h1>
                  <p className="mt-1 text-sm leading-6 text-slate-700 sm:text-base">Review the appointment, service context, and client notes in a seller-friendly workflow.</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchBooking()}
                disabled={loading}
                className="gap-2 rounded-xl bg-white/90"
              >
                <FiRefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh
              </Button>
            </div>
            {booking && (
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={booking.status} label={statusBadge?.label} />
                {paymentBadge && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${paymentBadge.className}`}>{paymentBadge.label}</span>}
                {settlementBadge && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${settlementBadge.className}`}>{settlementBadge.label}</span>}
                <span className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 backdrop-blur">Updated {formatDateTime(booking.updatedAt || booking.createdAt)}</span>
              </div>
            )}
            {booking && (
              <div className="flex flex-wrap gap-2 pt-2">
                {quickActions.map((action) => {
                  const toneClasses: Record<string, string> = {
                    rose: 'bg-rose-500 text-white hover:bg-rose-600',
                    amber: 'bg-amber-500 text-white hover:bg-amber-600',
                    emerald: 'bg-emerald-500 text-white hover:bg-emerald-600',
                    violet: 'bg-violet-500 text-white hover:bg-violet-600',
                    blue: 'bg-blue-500 text-white hover:bg-blue-600',
                  };
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={action.onClick}
                      className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                        toneClasses[action.tone] || toneClasses.blue
                      }`}
                    >
                      {action.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {booking && (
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
                aria-label="Update booking lifecycle status"
                className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                value={booking.status}
                disabled={booking.status === 'completed' || booking.status === 'cancelled' || booking.status === 'failed' || statusSaving}
                onChange={(event) => void handleStatusChange(event.target.value as BookingStatus)}
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="executor_assigned">Executor Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center gap-3 rounded-3xl border border-border bg-card text-muted-foreground shadow-sm">
          <LoadingSpinner size="default" label="Loading booking details" />
          <span>Loading booking details...</span>
        </div>
      ) : error ? (
        <ErrorState
          title="Failed to load booking"
          message={error}
          onRetry={() => void fetchBooking()}
        />
      ) : !booking ? (
        <EmptyState
          icon={FiCalendar}
          title="Booking not found"
          description={`The booking with ID "${id}" could not be found.`}
          actionLabel="Back to bookings"
          onAction={() => router.push('/seller/bookings')}
        />
      ) : (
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

            <div className="mt-6">
              <ServiceProgressCard
                title="Work session progress"
                subtitle="Execution"
                progressLabel={PAGE_SIZE_STATUS[booking.status].label}
                progressValue={currentProgress}
                steps={['Created', 'Confirmed', 'Executor assigned', 'In progress', 'Paused', 'Completed']}
                currentStep={PAGE_SIZE_STATUS[booking.status].label}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiBadgeDollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Service</p>
                <h2 className="text-lg font-semibold text-slate-950">Service details and instructions</h2>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailItem label="Service name" value={booking.serviceName} />
              <DetailItem label="Service categories" value={formatTaxonomyList(booking.categories)} />
              <DetailItem label="Selected package" value={booking.packageSelected} />
              <DetailItem label="Addons" value={booking.addons} />
              <DetailItem label="Estimated duration" value={booking.duration} />
              <DetailItem label="Service requirements" value={booking.serviceRequirements} />
            </div>
            <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Service notes</p>
              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{booking.serviceNotes}</p>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <LogisticsInfoCard
              title="Completion proof"
              subtitle="Verification"
              items={serviceProofItems}
              footer={
                <div className="space-y-2">
                  <p>Completion notes: {booking.completionNotes}</p>
                  <p>Customer instructions: {booking.specialInstructions}</p>
                </div>
              }
            />

            <LogisticsInfoCard
              title="Rescheduling and cancellation"
              subtitle="Workflow"
              items={[
                { label: 'Reschedule reason', value: booking.rescheduleReason },
                { label: 'Cancellation reason', value: booking.cancellationReason },
                { label: 'Refund eligibility', value: booking.refundEligible },
                { label: 'Last updated', value: formatDateTime(booking.updatedAt || booking.createdAt) },
              ]}
              footer="The layout is future-ready for time-slot changes, reassignments, and cancellation policy automation."
            />
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <PaymentSummaryCard
              title="Settlement summary"
              subtitle="Payment"
              totalLabel={settlementBadge?.label ?? 'Settlement pending'}
              totalValue={formatCurrency(booking.sellerSettlementAmount)}
              settlementLabel="Seller revenue and executor payout breakdown"
              rows={[
                { label: 'Booking amount', value: formatCurrency(booking.bookingAmount) },
                { label: 'Taxes', value: formatCurrency(booking.taxAmount) },
                { label: 'Platform fee', value: formatCurrency(booking.platformFee) },
                { label: 'Seller settlement', value: formatCurrency(booking.sellerSettlementAmount) },
                { label: 'Executor payout', value: formatCurrency(booking.executorPayout) },
                { label: 'Payment status', value: paymentBadge?.label ?? 'Pending' },
              ]}
            />
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiFileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Notes</p>
                <h2 className="text-lg font-semibold text-slate-950">Internal notes and execution context</h2>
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
              <DetailItem label="Buyer ID" value={booking.buyer_id || '—'} />
              <DetailItem label="Email" value={booking.buyerEmail} />
              <DetailItem label="Phone" value={booking.buyerPhone} />
              <DetailItem label="Special instructions" value={booking.specialInstructions} />
            </div>
          </section>

          <AssignmentCard
            title="Executor information"
            subtitle="Assignment"
            items={[
              { label: 'Assigned executor', value: booking.executorName },
              { label: 'Executor status', value: booking.executorStatus.replace(/_/g, ' ') },
              { label: 'Executor phone', value: booking.executorPhone },
              { label: 'Expertise subcategories', value: formatTaxonomyList(booking.subcategories) },
              { label: 'Arrival ETA', value: booking.arrivalEta },
            ]}
            actionLabel={booking.executor_id && booking.executor_id !== '—' ? 'Reassign Executor' : 'Assign Service Executor'}
            actionTone="violet"
            onAction={() => setIsAssignExecutorOpen(true)}
            disabledAction={statusSaving}
          />

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <FiMapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Address</p>
                <h2 className="text-lg font-semibold text-slate-950">Customer service location</h2>
              </div>
            </div>

            <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 p-4">
              {customerAddress ? (
                <div className="space-y-3 text-sm text-slate-700">
                  <p className="font-medium text-slate-950">{customerAddress.label}</p>
                  <p>{customerAddress.line1}</p>
                  <p>{[customerAddress.city, customerAddress.state, customerAddress.country].filter(Boolean).join(', ')}</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">{booking.location}</p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <ActivityTimelineCard title="Activity" subtitle="Timeline" entries={bookingActivities} />
          </section>
        </aside>
      </div>
      )}

      {booking && (
        <AssignServiceExecutorModal
          isOpen={isAssignExecutorOpen}
          onClose={() => setIsAssignExecutorOpen(false)}
          token={token || ''}
          defaultBookingId={booking.id}
          onSuccess={() => void fetchBooking()}
        />
      )}
    </div>
  );
};

export default BookingDetailsPage;
