'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Clock3,
  Filter,
  MessageSquare,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  TrendingUp,
  UsersRound,
  Wallet
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { bookingService } from '@/services/bookingService';
import { isAbortError } from '@/services/apiClient';
import { getInquiries } from '@/services/communicationService';
import { orderService } from '@/services/orderService';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';

type CustomerSegment = 'vip' | 'repeat' | 'active' | 'new' | 'at_risk';
type CustomerSourceFilter = 'all' | 'buyers' | 'booking_clients' | 'mixed' | 'needs_follow_up';
type CustomerSortKey = 'recent' | 'value' | 'activity' | 'orders';

interface RawOrder {
  order_id?: string | number;
  buyer_id?: string | number;
  buyer_name?: string;
  total_amount?: number | string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  address?: Record<string, unknown>;
}

interface RawBooking {
  booking_id?: string | number;
  buyer_id?: string | number;
  service_id?: string | number;
  status?: string;
  notes?: string;
  booking_date?: string;
  time_slot?: string;
  created_at?: string;
  updated_at?: string;
}

interface InquiryProfile {
  displayName?: string;
  avatar?: string;
  role?: string;
  statusText?: string;
}

interface RawInquiry {
  inquiry_id?: string | number;
  buyer_id?: string;
  subject?: string;
  message_content?: string;
  status?: string;
  priority?: string;
  is_read_by_seller?: boolean;
  created_at?: string;
  updated_at?: string;
  buyer_profile?: {
    display_name?: string;
    avatar?: string;
    role?: string;
    status_text?: string;
  };
  replies?: Array<{ message_content?: string; message_created_at?: string; sender_role?: string }>;
}

interface OrderRecord {
  id: string;
  buyer_id: string;
  buyerName: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface BookingRecord {
  id: string;
  buyer_id: string;
  service_id: string;
  status: string;
  notes: string;
  bookingDate: string;
  createdAt: string;
  timeSlot: string;
}

interface InquiryRecord {
  id: string;
  buyer_id: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  isReadBySeller: boolean;
  createdAt: string;
  updatedAt: string;
  customerName: string;
}

interface CustomerActivity {
  type: 'order' | 'booking' | 'inquiry';
  id: string;
  title: string;
  detail: string;
  status: string;
  at: string;
  route?: string;
  amount?: number;
}

interface CustomerRecord {
  id: string;
  displayName: string;
  orderCount: number;
  bookingCount: number;
  inquiryCount: number;
  openInquiryCount: number;
  totalSpent: number;
  firstActivityAt: string;
  lastActivityAt: string;
  latestOrder?: OrderRecord;
  latestBooking?: BookingRecord;
  latestInquiry?: InquiryRecord;
  activities: CustomerActivity[];
  sourceTags: string[];
  segment: CustomerSegment;
  engagementScore: number;
}

interface LoadState {
  orders: OrderRecord[];
  bookings: BookingRecord[];
  inquiries: InquiryRecord[];
}

const ORDER_LIMIT = 200;
const BOOKING_LIMIT = 200;
const INQUIRY_LIMIT = 200;
const CUSTOMERS_PAGE_SIZE = 20;

const useIsDesktop = (): boolean => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isDesktop;
};

const SEGMENT_LABELS: Record<CustomerSegment, string> = {
  vip: 'VIP',
  repeat: 'Repeat',
  active: 'Active',
  new: 'New',
  at_risk: 'At risk'
};

const SEGMENT_BADGES: Record<CustomerSegment, string> = {
  vip: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  repeat: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  new: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  at_risk: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
};

const FILTER_SEGMENTS: Array<{ value: CustomerSegment | 'all'; label: string }> = [
  { value: 'all', label: 'All segments' },
  { value: 'vip', label: 'VIP' },
  { value: 'repeat', label: 'Repeat' },
  { value: 'active', label: 'Active' },
  { value: 'new', label: 'New' },
  { value: 'at_risk', label: 'At risk' }
];

const SOURCE_FILTERS: Array<{ value: CustomerSourceFilter; label: string }> = [
  { value: 'all', label: 'All sources' },
  { value: 'buyers', label: 'Buyers only' },
  { value: 'booking_clients', label: 'Booking clients' },
  { value: 'mixed', label: 'Mixed source' },
  { value: 'needs_follow_up', label: 'Needs follow-up' }
];

const SORT_OPTIONS: Array<{ value: CustomerSortKey; label: string }> = [
  { value: 'recent', label: 'Most recent activity' },
  { value: 'value', label: 'Highest spend' },
  { value: 'activity', label: 'Most active' },
  { value: 'orders', label: 'Most orders' }
];

function asString(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function safeTime(value: string): number {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatRelativeTime(value: string): string {
  const time = safeTime(value);
  if (!time) return '—';

  const diffMs = Date.now() - time;
  const diffMinutes = Math.max(1, Math.floor(diffMs / 60000));

  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}

function formatCurrency(value: number): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return `INR ${value.toFixed(2)}`;
  }
}

function initialsFromName(name: string, id: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return id.slice(0, 2).toUpperCase();
  }

  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || id.slice(0, 2).toUpperCase();
}

function normalizeOrder(rawOrder: RawOrder): OrderRecord {
  const addressName = rawOrder.address && typeof rawOrder.address === 'object'
    ? asString((rawOrder.address as Record<string, unknown>).full_name, '')
    : '';

  return {
    id: asString(rawOrder.order_id),
    buyer_id: asString(rawOrder.buyer_id),
    buyerName: asString(rawOrder.buyer_name ?? addressName, 'Anonymous buyer'),
    totalAmount: asNumber(rawOrder.total_amount),
    status: asString(rawOrder.status, 'pending'),
    createdAt: asString(rawOrder.created_at ?? rawOrder.updated_at)
  };
}

function normalizeBooking(rawBooking: RawBooking): BookingRecord {
  return {
    id: asString(rawBooking.booking_id),
    buyer_id: asString(rawBooking.buyer_id),
    service_id: asString(rawBooking.service_id),
    status: asString(rawBooking.status, 'pending'),
    notes: asString(rawBooking.notes),
    bookingDate: asString(rawBooking.booking_date),
    createdAt: asString(rawBooking.created_at ?? rawBooking.updated_at ?? rawBooking.booking_date),
    timeSlot: asString(rawBooking.time_slot)
  };
}

function normalizeInquiry(rawInquiry: RawInquiry): InquiryRecord {
  return {
    id: asString(rawInquiry.inquiry_id),
    buyer_id: asString(rawInquiry.buyer_id),
    subject: asString(rawInquiry.subject, 'Customer inquiry'),
    message: asString(rawInquiry.message_content),
    status: asString(rawInquiry.status, 'open'),
    priority: asString(rawInquiry.priority, 'medium'),
    isReadBySeller: Boolean(rawInquiry.is_read_by_seller),
    createdAt: asString(rawInquiry.created_at),
    updatedAt: asString(rawInquiry.updated_at ?? rawInquiry.created_at),
    customerName: asString(rawInquiry.buyer_profile?.display_name, '')
  };
}

function extractArray<T>(response: unknown, keys: string[]): T[] {
  if (!response || typeof response !== 'object') return [];

  const source = response as Record<string, unknown>;
  const data = source.data && typeof source.data === 'object' ? (source.data as Record<string, unknown>) : null;

  for (const container of [data, source]) {
    if (!container) continue;

    for (const key of keys) {
      const value = container[key];
      if (Array.isArray(value)) {
        return value as T[];
      }
    }
  }

  return [];
}

function customerNameFromSources(customerId: string, order?: OrderRecord, inquiry?: InquiryRecord): string {
  const orderName = order?.buyerName?.trim() || '';
  const inquiryName = inquiry?.customerName?.trim() || '';
  const preferred = orderName || inquiryName;

  if (preferred && !/^anonymous buyer$/i.test(preferred)) {
    return preferred;
  }

  return `Customer ${customerId.slice(-6).toUpperCase()}`;
}

function daysSince(value: string): number {
  const time = safeTime(value);
  if (!time) return Number.POSITIVE_INFINITY;
  return Math.floor((Date.now() - time) / 86400000);
}

function deriveSegment(customer: {
  orderCount: number;
  bookingCount: number;
  inquiryCount: number;
  openInquiryCount: number;
  totalSpent: number;
  lastActivityAt: string;
}): CustomerSegment {
  const totalInteractions = customer.orderCount + customer.bookingCount + customer.inquiryCount;
  const lastSeenDays = daysSince(customer.lastActivityAt);

  if (customer.totalSpent >= 5000 || customer.orderCount >= 4) {
    return 'vip';
  }

  if (totalInteractions >= 4 || customer.orderCount >= 2 || customer.bookingCount >= 2) {
    return 'repeat';
  }

  if (customer.openInquiryCount > 0 && lastSeenDays > 30) {
    return 'at_risk';
  }

  if (lastSeenDays <= 30) {
    return 'active';
  }

  return 'new';
}

function calculateEngagementScore(customer: {
  orderCount: number;
  bookingCount: number;
  inquiryCount: number;
  openInquiryCount: number;
  totalSpent: number;
  lastActivityAt: string;
}): number {
  const recencyBonus = Math.max(0, 30 - Math.min(30, daysSince(customer.lastActivityAt)));
  const rawScore =
    customer.orderCount * 15 +
    customer.bookingCount * 12 +
    customer.inquiryCount * 6 +
    Math.min(30, Math.floor(customer.totalSpent / 250)) +
    recencyBonus -
    customer.openInquiryCount * 5;

  return Math.max(0, Math.min(100, Math.round(rawScore)));
}

function buildCustomerDirectory(state: LoadState): CustomerRecord[] {
  const customerMap = new Map<string, CustomerRecord & { orderActivity: OrderRecord[]; bookingActivity: BookingRecord[]; inquiryActivity: InquiryRecord[] }>();

  const getCustomer = (customerId: string): CustomerRecord & { orderActivity: OrderRecord[]; bookingActivity: BookingRecord[]; inquiryActivity: InquiryRecord[] } => {
    const existing = customerMap.get(customerId);
    if (existing) return existing;

    const created: CustomerRecord & { orderActivity: OrderRecord[]; bookingActivity: BookingRecord[]; inquiryActivity: InquiryRecord[] } = {
      id: customerId,
      displayName: `Customer ${customerId.slice(-6).toUpperCase()}`,
      orderCount: 0,
      bookingCount: 0,
      inquiryCount: 0,
      openInquiryCount: 0,
      totalSpent: 0,
      firstActivityAt: '',
      lastActivityAt: '',
      activities: [],
      sourceTags: [],
      segment: 'new',
      engagementScore: 0,
      orderActivity: [],
      bookingActivity: [],
      inquiryActivity: []
    };

    customerMap.set(customerId, created);
    return created;
  };

  const touchActivity = (customer: CustomerRecord & { orderActivity: OrderRecord[]; bookingActivity: BookingRecord[]; inquiryActivity: InquiryRecord[] }, time: string) => {
    if (!time || !safeTime(time)) return;
    if (!customer.firstActivityAt || safeTime(time) < safeTime(customer.firstActivityAt)) {
      customer.firstActivityAt = time;
    }
    if (!customer.lastActivityAt || safeTime(time) > safeTime(customer.lastActivityAt)) {
      customer.lastActivityAt = time;
    }
  };

  for (const order of state.orders) {
    if (!order.buyer_id) continue;
    const customer = getCustomer(order.buyer_id);
    customer.orderCount += 1;
    customer.totalSpent += order.totalAmount;
    customer.orderActivity.push(order);
    customer.displayName = customer.displayName.startsWith('Customer ') || customer.displayName === ''
      ? customerNameFromSources(order.buyer_id, order)
      : customer.displayName;
    touchActivity(customer, order.createdAt);
  }

  for (const booking of state.bookings) {
    if (!booking.buyer_id) continue;
    const customer = getCustomer(booking.buyer_id);
    customer.bookingCount += 1;
    customer.bookingActivity.push(booking);
    customer.displayName = customer.displayName.startsWith('Customer ')
      ? customerNameFromSources(booking.buyer_id)
      : customer.displayName;
    touchActivity(customer, booking.createdAt || booking.bookingDate);
  }

  for (const inquiry of state.inquiries) {
    if (!inquiry.buyer_id) continue;
    const customer = getCustomer(inquiry.buyer_id);
    customer.inquiryCount += 1;
    customer.inquiryActivity.push(inquiry);
    if (customer.displayName.startsWith('Customer ') && inquiry.customerName) {
      customer.displayName = inquiry.customerName;
    }
    const isOpenInquiry = !['resolved', 'closed'].includes(inquiry.status.toLowerCase());
    if (isOpenInquiry) {
      customer.openInquiryCount += 1;
    }
    touchActivity(customer, inquiry.updatedAt || inquiry.createdAt);
  }

  const customers = Array.from(customerMap.values()).map((customer) => {
    const latestOrder = [...customer.orderActivity].sort((left, right) => safeTime(right.createdAt) - safeTime(left.createdAt))[0];
    const latestBooking = [...customer.bookingActivity].sort((left, right) => safeTime(right.createdAt || right.bookingDate) - safeTime(left.createdAt || left.bookingDate))[0];
    const latestInquiry = [...customer.inquiryActivity].sort((left, right) => safeTime(right.updatedAt || right.createdAt) - safeTime(left.updatedAt || left.createdAt))[0];

    const activities: CustomerActivity[] = [
      ...customer.orderActivity.map((order) => ({
        type: 'order' as const,
        id: order.id,
        title: `Order ${order.id}`,
        detail: `${order.buyerName} · ${formatCurrency(order.totalAmount)}`,
        status: order.status,
        at: order.createdAt,
        route: `/seller/orders/${order.id}`,
        amount: order.totalAmount
      })),
      ...customer.bookingActivity.map((booking) => ({
        type: 'booking' as const,
        id: booking.id,
        title: `Booking ${booking.id}`,
        detail: booking.service_id ? `Service ${booking.service_id}` : 'Service booking',
        status: booking.status,
        at: booking.createdAt || booking.bookingDate,
        route: `/seller/bookings/${booking.id}`
      })),
      ...customer.inquiryActivity.map((inquiry) => ({
        type: 'inquiry' as const,
        id: inquiry.id,
        title: inquiry.subject,
        detail: inquiry.priority ? `${inquiry.priority} priority inquiry` : 'Customer inquiry',
        status: inquiry.status,
        at: inquiry.updatedAt || inquiry.createdAt,
        route: '/seller/inquiries'
      }))
    ]
      .filter((activity) => Boolean(activity.at))
      .sort((left, right) => safeTime(right.at) - safeTime(left.at))
      .slice(0, 8);

    const sourceTags = [
      customer.orderCount > 0 ? 'Buyer' : '',
      customer.bookingCount > 0 ? 'Booking client' : '',
      customer.inquiryCount > 0 ? 'Support' : '',
      customer.totalSpent >= 5000 ? 'High value' : ''
    ].filter(Boolean);

    const lastActivityAt = customer.lastActivityAt || latestOrder?.createdAt || latestBooking?.createdAt || latestInquiry?.updatedAt || latestInquiry?.createdAt || '';

    const derivedSnapshot = {
      orderCount: customer.orderCount,
      bookingCount: customer.bookingCount,
      inquiryCount: customer.inquiryCount,
      openInquiryCount: customer.openInquiryCount,
      totalSpent: customer.totalSpent,
      lastActivityAt
    };

    return {
      id: customer.id,
      displayName: customer.displayName,
      orderCount: customer.orderCount,
      bookingCount: customer.bookingCount,
      inquiryCount: customer.inquiryCount,
      openInquiryCount: customer.openInquiryCount,
      totalSpent: customer.totalSpent,
      firstActivityAt: customer.firstActivityAt || lastActivityAt,
      lastActivityAt,
      latestOrder,
      latestBooking,
      latestInquiry,
      activities,
      sourceTags,
      segment: deriveSegment(derivedSnapshot),
      engagementScore: calculateEngagementScore(derivedSnapshot)
    };
  });

  return customers.sort((left, right) => safeTime(right.lastActivityAt) - safeTime(left.lastActivityAt));
}



function segmentText(segment: CustomerSegment): string {
  return SEGMENT_LABELS[segment];
}

function activityIcon(activityType: CustomerActivity['type']): JSX.Element {
  if (activityType === 'order') return <ShoppingBag className="h-4 w-4" />;
  if (activityType === 'booking') return <CalendarClock className="h-4 w-4" />;
  return <MessageSquare className="h-4 w-4" />;
}

const CustomersPage: React.FC = () => {
  const { token } = useAuth() as any;
  const navigate = useNavigate();

  const [state, setState] = useState<LoadState>({ orders: [], bookings: [], inquiries: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [partialNotice, setPartialNotice] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchText, setSearchText] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<CustomerSegment | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<CustomerSourceFilter>('all');
  const [sortBy, setSortBy] = useState<CustomerSortKey>('recent');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const isDesktop = useIsDesktop();

  const loadCustomers = useCallback(async (signal?: AbortSignal): Promise<void> => {
    if (!token) return;

    setLoading(true);
    setError('');
    setPartialNotice('');

    try {
      const [ordersResult, bookingsResult, inquiriesResult] = await Promise.allSettled([
        orderService.getOrders({ token, page: 1, limit: ORDER_LIMIT, status: 'all', search: '', signal }),
        bookingService.getBookings({ token, page: 1, limit: BOOKING_LIMIT, status: 'all', search: '', signal }),
        getInquiries({ token, searchParams: { scope: 'seller', page: 1, limit: INQUIRY_LIMIT }, signal })
      ]);
      if (signal?.aborted) return;

      const nextOrders = ordersResult.status === 'fulfilled' ? extractArray<RawOrder>(ordersResult.value, ['orders', 'items']) : [];
      const nextBookings = bookingsResult.status === 'fulfilled' ? extractArray<RawBooking>(bookingsResult.value, ['bookings', 'items']) : [];
      const nextInquiries = inquiriesResult.status === 'fulfilled' ? extractArray<RawInquiry>(inquiriesResult.value, ['inquiries', 'items']) : [];

      const nextState: LoadState = {
        orders: nextOrders.map(normalizeOrder),
        bookings: nextBookings.map(normalizeBooking),
        inquiries: nextInquiries.map(normalizeInquiry)
      };

      const failures = [ordersResult, bookingsResult, inquiriesResult].filter((result) => result.status === 'rejected').length;

      if (failures === 3) {
        const allAborted = [ordersResult, bookingsResult, inquiriesResult].every(
          (result) => result.status === 'rejected' && isAbortError(result.reason)
        );
        if (allAborted) return;
        throw new Error('Unable to load customer data from bookings, orders, or inquiries.');
      }

      if (failures > 0) {
        setPartialNotice('Some source data could not be loaded. Showing the customer records that are available.');
      }

      setState(nextState);
    } catch (loadError) {
      if (isAbortError(loadError) || signal?.aborted) return;
      const message = loadError instanceof Error ? loadError.message : 'Failed to load customer management data.';
      setError(message);
      toast.error(message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    void loadCustomers(controller.signal);
    return () => controller.abort();
  }, [loadCustomers]);

  const customers = useMemo(() => buildCustomerDirectory(state), [state]);

  useEffect(() => {
    if (customers.length === 0) {
      setSelectedCustomerId('');
      return;
    }

    setSelectedCustomerId((previousId) => {
      const stillExists = customers.some((customer) => customer.id === previousId);
      return stillExists ? previousId : customers[0].id;
    });
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    const nextCustomers = customers.filter((customer) => {
      const matchesSegment = segmentFilter === 'all' || customer.segment === segmentFilter;
      const matchesSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'buyers' && customer.orderCount > 0 && customer.bookingCount === 0) ||
        (sourceFilter === 'booking_clients' && customer.bookingCount > 0) ||
        (sourceFilter === 'mixed' && customer.orderCount > 0 && customer.bookingCount > 0) ||
        (sourceFilter === 'needs_follow_up' && (customer.openInquiryCount > 0 || customer.segment === 'at_risk'));

      const searchableText = [
        customer.id,
        customer.displayName,
        customer.segment,
        customer.sourceTags.join(' '),
        customer.activities.map((activity) => `${activity.title} ${activity.detail}`).join(' ')
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      return matchesSegment && matchesSource && matchesSearch;
    });

    return [...nextCustomers].sort((left, right) => {
      if (sortBy === 'value') return right.totalSpent - left.totalSpent;
      if (sortBy === 'activity') return (right.orderCount + right.bookingCount + right.inquiryCount) - (left.orderCount + left.bookingCount + left.inquiryCount);
      if (sortBy === 'orders') return right.orderCount - left.orderCount;
      return safeTime(right.lastActivityAt) - safeTime(left.lastActivityAt);
    });
  }, [customers, searchText, segmentFilter, sourceFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / CUSTOMERS_PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText, segmentFilter, sourceFilter, sortBy]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * CUSTOMERS_PAGE_SIZE;
    return filteredCustomers.slice(start, start + CUSTOMERS_PAGE_SIZE);
  }, [currentPage, filteredCustomers]);

  const selectedCustomer = useMemo(
    () => filteredCustomers.find((customer) => customer.id === selectedCustomerId) || filteredCustomers[0] || customers.find((customer) => customer.id === selectedCustomerId) || customers[0] || null,
    [customers, filteredCustomers, selectedCustomerId]
  );

  const summary = useMemo(() => {
    const uniqueCustomers = customers.length;
    const repeatCustomers = customers.filter((customer) => customer.segment === 'repeat' || customer.segment === 'vip').length;
    const bookingClients = customers.filter((customer) => customer.bookingCount > 0).length;
    const openInquiries = customers.reduce((total, customer) => total + customer.openInquiryCount, 0);
    const totalSpend = customers.reduce((total, customer) => total + customer.totalSpent, 0);
    const activeCustomers = customers.filter((customer) => daysSince(customer.lastActivityAt) <= 30).length;

    return {
      uniqueCustomers,
      repeatCustomers,
      bookingClients,
      openInquiries,
      totalSpend,
      activeCustomers
    };
  }, [customers]);

  return (
    <>
      <Helmet>
        <title>Customer Command Center - Seller Management</title>
      </Helmet>

      <main className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Customer Command Center"
          subtitle="This page combines orders, bookings, and inquiries into a single customer directory so you can spot repeat buyers, high-value clients, and customers who need a response quickly."
          variant="gradient"
          badgeText="Customer command center"
          badgeIcon={<UsersRound className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Customers' }
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadCustomers()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-blue-600"
              >
                <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => navigate('/seller/orders')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50"
              >
                Open orders
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          }
        />

        {partialNotice ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{partialNotice}</p>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <MetricCard icon={UsersRound} label="Total customers" value={summary.uniqueCustomers} helper="Distinct buyer and booking identities" variant="bordered" className="bg-white border-slate-200 text-blue-600" />
          <MetricCard icon={Star} label="Repeat / VIP" value={summary.repeatCustomers} helper="High-value and returning customers" variant="bordered" className="bg-white border-slate-200 text-yellow-600" />
          <MetricCard icon={CalendarClock} label="Booking clients" value={summary.bookingClients} helper="Customers with service bookings" variant="bordered" className="bg-white border-slate-200 text-purple-600" />
          <MetricCard icon={MessageSquare} label="Open inquiries" value={summary.openInquiries} helper="Unresolved customer questions" variant="bordered" className="bg-white border-slate-200 text-rose-600" />
          <MetricCard icon={Wallet} label="Order revenue" value={formatCurrency(summary.totalSpend)} helper="Combined spend from seller orders" variant="bordered" className="bg-white border-slate-200 text-green-600" />
          <MetricCard icon={TrendingUp} label="Active in 30 days" value={summary.activeCustomers} helper="Recent activity across all sources" variant="bordered" className="bg-white border-slate-200 text-emerald-600" />
        </div>

        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Customer controls">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">Customer controls</p>
              <p className="text-sm text-slate-500">Search by customer, source, or activity and filter the list to the segment you want to manage.</p>
            </div>

            <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center xl:justify-end">
              <form
                className="flex w-full gap-3 xl:max-w-2xl"
                onSubmit={(event) => {
                  event.preventDefault();
                  setSearchText(searchInput.trim());
                }}
              >
                <div className="relative w-full min-w-xl">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search customers, IDs, bookings, and inquiries..."
                    className="w-full  rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Search
                </button>
              </form>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[34rem] mt-3">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={segmentFilter}
                onChange={(event) => setSegmentFilter(event.target.value as CustomerSegment | 'all')}
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition focus:border-slate-400"
                title="Segment filter"
              >
                {FILTER_SEGMENTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={sourceFilter}
                onChange={(event) => setSourceFilter(event.target.value as CustomerSourceFilter)}
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition focus:border-slate-400"
                title="Source filter"
              >
                {SOURCE_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as CustomerSortKey)}
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition focus:border-slate-400"
                title="Sort customers"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.95fr)]">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" aria-label="Customer directory">
            {loading ? (
              <div className="flex min-h-[420px] items-center justify-center px-6 py-20 text-slate-500">
                <div className="animate-pulse rounded-xl border border-slate-100 bg-white px-6 py-3 font-semibold text-violet-600 shadow-lg">
                  <div className="flex items-center gap-3">
                    <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                    Loading customers...
                  </div>
                </div>
              </div>
            ) : error ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-20 text-center">
                <div className="mb-4 rounded-full bg-rose-50 p-5 text-3xl text-rose-500 shadow-inner">
                  ⚠️
                </div>
                <h3 className="text-xl font-semibold text-slate-900">Failed to load customers</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => void loadCustomers()}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <RefreshCw className="h-4 w-4" /> Try Again
                </button>
              </div>
            ) : filteredCustomers.length === 0 && !loading ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-20 text-center">
                <div className="mb-4 rounded-full bg-slate-50 p-5 text-violet-200 shadow-inner">
                  <UsersRound size={52} />
                </div>
                <h3 className="text-xl font-semibold text-slate-900">No customers found</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Adjust the segment, source, or search filters to reveal the customer records that match your current view.
                </p>
              </div>
            ) : null}

            {!loading && filteredCustomers.length > 0 ? (
              <>
                {!isDesktop ? (
                  <div className="space-y-3 p-4">
                    {paginatedCustomers.map((customer) => {
                      const isSelected = customer.id === selectedCustomer?.id;
                      return (
                        <article
                          key={customer.id}
                          className={`rounded-2xl border p-4 shadow-sm transition ${isSelected ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerId(customer.id)}
                            className="w-full text-left"
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-emerald-700 text-sm font-semibold text-white">
                                {initialsFromName(customer.displayName, customer.id)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="truncate text-sm font-semibold text-slate-900">{customer.displayName}</p>
                                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${SEGMENT_BADGES[customer.segment]}`}>
                                    {segmentText(customer.segment)}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-500">ID {customer.id}</p>
                                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 font-medium">{customer.orderCount} orders</div>
                                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 font-medium">{customer.bookingCount} bookings</div>
                                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 font-medium">{customer.inquiryCount} inquiries</div>
                                  <div className="rounded-xl bg-slate-50 px-2.5 py-2 font-medium">{formatRelativeTime(customer.lastActivityAt)}</div>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {customer.sourceTags.slice(0, 3).map((tag) => (
                                    <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                      {tag}
                                    </span>
                                  ))}
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                    {formatCurrency(customer.totalSpent)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </button>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => navigate('/seller/messages')}
                              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                              title="Open messages"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (customer.latestOrder?.id) {
                                  navigate(`/seller/orders/${customer.latestOrder.id}`);
                                } else if (customer.latestBooking?.id) {
                                  navigate(`/seller/bookings/${customer.latestBooking.id}`);
                                }
                              }}
                              className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                              title="Open latest record"
                              disabled={!customer.latestOrder?.id && !customer.latestBooking?.id}
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-visible">
                    <table className="min-w-full table-fixed divide-y divide-slate-100">
                      <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                        <tr>
                          <th scope="col" className="w-[30%] px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Customer</th>
                          <th scope="col" className="w-[24%] px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Relationship</th>
                          <th scope="col" className="w-[16%] px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Value</th>
                          <th scope="col" className="w-[20%] px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Last activity</th>
                          <th scope="col" className="w-[10%] px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100/80 bg-white">
                        {paginatedCustomers.map((customer) => {
                          const isSelected = customer.id === selectedCustomer?.id;
                          return (
                            <tr
                              key={customer.id}
                              className={`cursor-pointer transition-colors hover:bg-slate-50 ${isSelected ? 'bg-emerald-50/60' : ''}`}
                              onClick={() => setSelectedCustomerId(customer.id)}
                            >
                              <td className="px-5 py-4 align-top">
                                <div className="flex items-start gap-4">
                                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-emerald-700 font-semibold text-white shadow-sm">
                                    {initialsFromName(customer.displayName, customer.id)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <div className="break-words text-sm font-semibold text-slate-900">{customer.displayName}</div>
                                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${SEGMENT_BADGES[customer.segment]}`}>
                                        {segmentText(customer.segment)}
                                      </span>
                                    </div>
                                    <div className="mt-1 break-words text-xs text-slate-500">Customer ID: {customer.id}</div>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {customer.sourceTags.slice(0, 3).map((tag) => (
                                        <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                          {tag}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 align-top text-sm text-slate-600">
                                <div className="space-y-2 break-words">
                                  <div className="flex items-center gap-2 text-slate-800">
                                    <BadgeCheck className="h-4 w-4 text-violet-600" />
                                    <span className="font-medium">{customer.orderCount > 0 ? `${customer.orderCount} order${customer.orderCount === 1 ? '' : 's'}` : 'No orders yet'}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-slate-800">
                                    <CalendarClock className="h-4 w-4 text-violet-600" />
                                    <span className="font-medium">{customer.bookingCount > 0 ? `${customer.bookingCount} booking${customer.bookingCount === 1 ? '' : 's'}` : 'No bookings yet'}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-slate-800">
                                    <MessageSquare className="h-4 w-4 text-violet-600" />
                                    <span className="font-medium">{customer.inquiryCount > 0 ? `${customer.inquiryCount} inquiry${customer.inquiryCount === 1 ? '' : 'ies'}` : 'No inquiries yet'}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4 align-top text-sm text-slate-600">
                                <div className="break-words font-semibold text-slate-900">{formatCurrency(customer.totalSpent)}</div>
                                <div className="mt-1 text-xs text-slate-500">Engagement score: {customer.engagementScore}/100</div>
                                {customer.openInquiryCount > 0 ? (
                                  <div className="mt-2 inline-flex rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                                    {customer.openInquiryCount} open inquiry{customer.openInquiryCount === 1 ? '' : 'ies'}
                                  </div>
                                ) : null}
                              </td>
                              <td className="px-5 py-4 align-top text-sm text-slate-600">
                                <div className="font-medium text-slate-900">{formatRelativeTime(customer.lastActivityAt)}</div>
                                <div className="mt-1 text-xs text-slate-500">{formatDateTime(customer.lastActivityAt)}</div>
                                <div className="mt-2 text-xs text-slate-500">First seen {formatRelativeTime(customer.firstActivityAt)}</div>
                              </td>
                              <td className="px-5 py-4 align-top text-right">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setSelectedCustomerId(customer.id);
                                    }}
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
                                    title="Inspect customer"
                                  >
                                    <UsersRound className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      navigate('/seller/messages');
                                    }}
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
                                    title="Open messages"
                                  >
                                    <MessageSquare className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      if (customer.latestOrder?.id) {
                                        navigate(`/seller/orders/${customer.latestOrder.id}`);
                                      } else if (customer.latestBooking?.id) {
                                        navigate(`/seller/bookings/${customer.latestBooking.id}`);
                                      }
                                    }}
                                    className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                                    title="Open latest record"
                                    disabled={!customer.latestOrder?.id && !customer.latestBooking?.id}
                                  >
                                    <ArrowRight className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-xs text-slate-600">
                    <span>
                      Showing {(currentPage - 1) * CUSTOMERS_PAGE_SIZE + 1}–
                      {Math.min(currentPage * CUSTOMERS_PAGE_SIZE, filteredCustomers.length)} of {filteredCustomers.length} customers
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={currentPage === 1}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="px-2 font-semibold text-slate-800">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                        disabled={currentPage === totalPages}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </section>

          <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start" aria-label="Customer details">
            {selectedCustomer ? (
              <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50 to-blue-600 p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 to-blue-700 text-lg font-semibold text-white ring-1 ring-white/10">
                      {initialsFromName(selectedCustomer.displayName, selectedCustomer.id)}
                    </div>
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wide text-blue-700">Selected customer</div>
                      <h2 className="mt-1 text-xl font-semibold text-slate-900">{selectedCustomer.displayName}</h2>
                      <p className="mt-1 text-sm text-slate-500">ID {selectedCustomer.id}</p>
                    </div>
                  </div>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${SEGMENT_BADGES[selectedCustomer.segment]}`}>
                    {segmentText(selectedCustomer.segment)}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Orders</div>
                    <div className="mt-1 text-2xl font-semibold text-slate-900">{selectedCustomer.orderCount}</div>
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Bookings</div>
                    <div className="mt-1 text-2xl font-semibold text-slate-900">{selectedCustomer.bookingCount}</div>
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Open inquiries</div>
                    <div className="mt-1 text-2xl font-semibold text-slate-900">{selectedCustomer.openInquiryCount}</div>
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-sm backdrop-blur">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Engagement</div>
                    <div className="mt-1 text-2xl font-semibold text-slate-900">{selectedCustomer.engagementScore}</div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Wallet className="h-4 w-4 text-blue-600" />
                    Order revenue tracked
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCurrency(selectedCustomer.totalSpent)}</p>
                  <p className="mt-1 text-sm text-slate-600">Bookings are counted as service activity, not monetary spend, to keep totals accurate.</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/seller/messages')}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-300 bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-blue-600"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Open messages
                  </button>
                  <button
                    type="button"
                    onClick={() => selectedCustomer.latestBooking?.id && navigate(`/seller/bookings/${selectedCustomer.latestBooking.id}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!selectedCustomer.latestBooking?.id}
                  >
                    <CalendarClock className="h-4 w-4" />
                    Latest booking
                  </button>
                  <button
                    type="button"
                    onClick={() => selectedCustomer.latestOrder?.id && navigate(`/seller/orders/${selectedCustomer.latestOrder.id}`)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!selectedCustomer.latestOrder?.id}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Latest order
                  </button>
                </div>
              </section>
            ) : null}

            {selectedCustomer ? (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Activity snapshot</p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">Recent customer movement</h3>
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Top 8 events</div>
                </div>

                <div className="mt-4 space-y-3">
                  {selectedCustomer.activities.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                      No recorded activity for this customer yet.
                    </div>
                  ) : (
                    selectedCustomer.activities.map((activity) => (
                      <button
                        key={`${activity.type}-${activity.id}`}
                        type="button"
                        onClick={() => activity.route && navigate(activity.route)}
                        className="flex w-full items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-left transition hover:border-slate-200 hover:bg-white"
                      >
                        <div className={`mt-0.5 rounded-xl p-2 ${activity.type === 'order' ? 'bg-violet-100 text-violet-700' : activity.type === 'booking' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                          {activityIcon(activity.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">{activity.title}</p>
                            <span className="text-[11px] font-medium text-slate-500">{formatRelativeTime(activity.at)}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{activity.detail}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                            <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">{activity.status}</span>
                            {activity.amount !== undefined ? <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">{formatCurrency(activity.amount)}</span> : null}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </section>
            ) : null}

            {selectedCustomer ? (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-slate-500" />
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Timing and context</p>
                </div>

                <div className="mt-4 space-y-3 text-sm text-slate-600">
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">First seen</div>
                    <div className="mt-1 font-medium text-slate-900">{formatDateTime(selectedCustomer.firstActivityAt)}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Last seen</div>
                    <div className="mt-1 font-medium text-slate-900">{formatDateTime(selectedCustomer.lastActivityAt)}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current signals</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedCustomer.sourceTags.length > 0 ? (
                        selectedCustomer.sourceTags.map((tag) => (
                          <span key={tag} className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                          No source tags yet
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </main >
    </>
  );
};

export default CustomersPage;

