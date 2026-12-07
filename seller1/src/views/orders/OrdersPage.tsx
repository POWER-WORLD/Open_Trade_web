'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Filter,
  LayoutGrid,
  Search,
  Settings,
  Truck,
  Users,
  XCircle
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { orderService } from '@/services/orderService';
import { isAbortError } from '@/services/apiClient';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import { Button } from '@/components/ui/button';
import { CalendarSelect } from '@/components/ui/calendar-select';
import { formatDateTime, formatCurrency } from '@/utils/formatters';
import OrderInvoiceModal from '@/components/orders/OrderInvoiceModal';
import { AssignDeliveryAgentModal } from '@/components/workforce/WorkforceAssignmentModals';

type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'packed' | 'pickup_requested' | 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned' | 'refunded';
type OrderFilterStatus = OrderStatus | 'all';

interface RawOrderItem {
  order_item_id?: string | number;
  product_id?: string | number;
  order_item_name?: string;
  title?: string;
  product_name?: string;
  order_item_sku?: string;
  sku?: string;
  sku_code?: string;
  order_item_thumbnail?: string;
  thumbnail?: string;
  order_item_quantity?: number | string;
  quantity?: number | string;
  order_item_price?: number | string;
  price?: number | string;
  order_item_total_amount?: number | string;
  total_price?: number | string;
  order_item_currency?: string;
  currency?: string;
}

interface RawOrder {
  order_id?: string | number;
  order_number?: string;
  invoice_id?: string | number;
  tracking_id?: string | number;
  delivery_id?: string | number;
  buyer_id?: string | number;
  buyer_full_name?: string;
  buyer_name?: string;
  buyer_phone_number?: string;
  buyer_phone?: string;
  order_total_amount?: number | string;
  total_amount?: number | string;
  order_currency?: string;
  order_status?: string;
  status?: string;
  order_payment_method?: string;
  payment_method?: string;
  order_payment_status?: string;
  payment_status?: string;
  order_shipping_status?: string;
  delivery_status?: string;
  shipping_provider?: string;
  tracking_number?: string;
  expected_delivery_at?: string;
  return_status?: string;
  order_created_at?: string;
  order_updated_at?: string;
  created_at?: string;
  updated_at?: string;
  order_shipping_address?: Record<string, unknown>;
  address?: Record<string, unknown>;
  order_items?: RawOrderItem[];
  items?: RawOrderItem[];
}

interface OrderItem {
  id: string;
  product_id: string;
  title: string;
  sku: string;
  quantity: number;
  price: number;
  totalPrice: number;
  thumbnail?: string;
  currency?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  invoiceId: string;
  trackingId: string;
  buyer_id: string;
  buyerName: string;
  buyerPhone: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryStatus: string;
  shippingProvider: string;
  trackingNumber: string;
  expectedDeliveryAt: string;
  returnStatus: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  address: Record<string, unknown> | null;
  items: OrderItem[];
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface OrderStatsApi {
  total_orders?: number;
  total_revenue?: number | string;
  pending_count?: number;
  processing_count?: number;
  packed_count?: number;
  shipped_count?: number;
  delivered_count?: number;
  cancelled_count?: number;
  return_count?: number;
  refunded_count?: number;
  cod_pending_count?: number;
  delayed_delivery_count?: number;
  completed_count?: number;
}

interface ApiResponse {
  data?: {
    orders?: RawOrder[];
    items?: RawOrder[];
    pagination?: Partial<Pagination>;
    stats?: OrderStatsApi;
  };
  orders?: RawOrder[];
  items?: RawOrder[];
  pagination?: Partial<Pagination>;
  stats?: OrderStatsApi;
}

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  packedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  returnRequests: number;
  refundedOrders: number;
  codPendingOrders: number;
  delayedDeliveries: number;
  totalRevenue: number;
}

interface FiltersState {
  status: OrderFilterStatus;
  search: string;
  paymentStatus: 'all' | 'paid' | 'cod_pending' | 'refunded' | 'partially_refunded' | 'failed';
  paymentType: 'all' | 'cod' | 'prepaid';
  deliveryStatus: 'all' | 'waiting_pickup' | 'picked_up' | 'in_transit' | 'near_destination' | 'delivered' | 'delayed' | 'failed';
  fulfillment: 'all' | 'merchant' | 'platform' | 'dropship';
  channel: 'all' | 'direct' | 'wholesale' | 'marketplace';
  priority: 'all' | 'standard' | 'express' | 'critical';
  returnStatus: 'all' | 'none' | 'requested' | 'approved' | 'received' | 'refunded';
  deliveryPartner: string;
  region: string;
  dateRange: 'all' | '7d' | '30d' | '90d' | 'custom';
  dateFrom: string;
  dateTo: string;
  minValue: string;
  maxValue: string;
}

const STATUS_FILTERS: OrderFilterStatus[] = ['all', 'pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];
const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];
const PAGE_SIZE = 20;
const DEFAULT_FILTERS: FiltersState = {
  status: 'all',
  search: '',
  paymentStatus: 'all',
  paymentType: 'all',
  deliveryStatus: 'all',
  fulfillment: 'all',
  channel: 'all',
  priority: 'all',
  returnStatus: 'all',
  deliveryPartner: '',
  region: '',
  dateRange: 'all',
  dateFrom: '',
  dateTo: '',
  minValue: '',
  maxValue: ''
};

const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  processing: { label: 'Processing', className: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
  packed: { label: 'Packed', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  pickup_requested: { label: 'Pickup requested', className: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' },
  shipped: { label: 'Shipped', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  in_transit: { label: 'In transit', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  out_for_delivery: { label: 'Out for delivery', className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  returned: { label: 'Returned', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' }
};

const DELIVERY_META: Record<string, { label: string; className: string }> = {
  waiting_pickup: { label: 'Waiting pickup', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  picked_up: { label: 'Picked up', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  in_transit: { label: 'In transit', className: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
  near_destination: { label: 'Near destination', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  delayed: { label: 'Delayed', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  failed: { label: 'Failed', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' }
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  completed: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  cod_pending: { label: 'COD pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
  partially_refunded: { label: 'Partial refund', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  failed: { label: 'Failed', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' }
};

const RETURN_META: Record<string, { label: string; className: string }> = {
  none: { label: 'No return', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
  requested: { label: 'Requested', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  approved: { label: 'Approved', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  received: { label: 'Received', className: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' },
  refunded: { label: 'Refunded', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' }
};

const PRIORITY_META: Record<'standard' | 'express' | 'critical', { label: string; className: string }> = {
  standard: { label: 'Standard', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
  express: { label: 'Express', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  critical: { label: 'Critical', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' }
};

function asString(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getErrorMessage(error: unknown, fallback = 'Failed to load orders.'): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string' && error.trim()) return error;
  return fallback;
}

function normalizeOrderStatus(value: string | undefined): OrderStatus {
  const normalized = asString(value, 'pending').toLowerCase();
  return STATUS_OPTIONS.includes(normalized as OrderStatus) ? (normalized as OrderStatus) : 'pending';
}

function normalizeMaybeStatus(value: string | undefined): string {
  return asString(value, 'pending').toLowerCase().replace(/\s+/g, '_');
}

function normalizeOptionalStatus(value: string | undefined): string {
  const raw = asString(value, '').trim();
  return raw ? raw.toLowerCase().replace(/\s+/g, '_') : '';
}

function buyerNameFrom(order: RawOrder): string {
  const address = order.order_shipping_address ?? order.address;
  const addressName = address && typeof address === 'object' ? asString((address as Record<string, unknown>).full_name ?? (address as Record<string, unknown>).buyer_full_name, '') : '';
  return asString(order.buyer_full_name ?? order.buyer_name ?? addressName, 'Anonymous buyer');
}

function resolveRegion(order: Order): string {
  if (!order.address || typeof order.address !== 'object') return '';
  const address = order.address as Record<string, unknown>;
  const region = asString(address.address_city ?? address.address_state ?? address.region ?? address.state ?? address.city ?? address.address_country ?? address.country, '').trim();
  return region;
}

function resolveReturnStatus(order: Order): string {
  const normalized = normalizeOptionalStatus(order.returnStatus);
  if (!normalized || normalized === 'none' || normalized === 'na' || normalized === 'not_applicable') {
    return 'none';
  }
  return normalized;
}

function resolvePriority(order: Order): 'standard' | 'express' | 'critical' {
  if (['delayed', 'failed'].includes(order.deliveryStatus) || ['cancelled', 'returned', 'refunded'].includes(order.status)) {
    return 'critical';
  }
  if (['out_for_delivery', 'shipped', 'pickup_requested'].includes(order.status) || order.deliveryStatus === 'near_destination') {
    return 'express';
  }
  return 'standard';
}

function resolveChannel(order: Order): string {
  if (order.paymentMethod.includes('wholesale')) return 'wholesale';
  if (order.paymentMethod.includes('marketplace')) return 'marketplace';
  return 'direct';
}

function resolveFulfillment(order: Order): string {
  if (order.shippingProvider) return 'platform';
  return 'merchant';
}

function normalizeOrder(order: RawOrder): Order {
  const rawItems = Array.isArray(order.order_items) ? order.order_items : Array.isArray(order.items) ? order.items : [];
  const shippingAddr = order.order_shipping_address ?? order.address;
  const addrPhone = shippingAddr && typeof shippingAddr === 'object'
    ? asString((shippingAddr as Record<string, unknown>).phone_number ?? (shippingAddr as Record<string, unknown>).phone, '')
    : '';
  const orderCurrency = asString(order.order_currency, 'INR');

  return {
    id: asString(order.order_id),
    orderNumber: asString(order.order_number, asString(order.order_id)),
    invoiceId: asString(order.invoice_id),
    trackingId: asString(order.tracking_id ?? order.delivery_id),
    buyer_id: asString(order.buyer_id),
    buyerName: buyerNameFrom(order),
    buyerPhone: asString(order.buyer_phone_number ?? order.buyer_phone ?? addrPhone),
    status: normalizeOrderStatus(order.order_status ?? order.status),
    paymentMethod: asString(order.order_payment_method ?? order.payment_method, 'cod'),
    paymentStatus: normalizeMaybeStatus(order.order_payment_status ?? order.payment_status),
    deliveryStatus: normalizeMaybeStatus(order.order_shipping_status ?? order.delivery_status),
    shippingProvider: asString(order.shipping_provider),
    trackingNumber: asString(order.tracking_number),
    expectedDeliveryAt: asString(order.expected_delivery_at),
    returnStatus: normalizeOptionalStatus(order.return_status),
    totalAmount: asNumber(order.order_total_amount ?? order.total_amount),
    currency: orderCurrency,
    createdAt: asString(order.order_created_at ?? order.created_at),
    updatedAt: asString(order.order_updated_at ?? order.updated_at),
    address: shippingAddr && typeof shippingAddr === 'object' ? shippingAddr : null,
    items: rawItems.map((item) => ({
      id: asString(item.order_item_id ?? item.product_id),
      product_id: asString(item.product_id),
      title: asString(item.order_item_name ?? item.title ?? item.product_name, 'Untitled item'),
      sku: asString(item.order_item_sku ?? item.sku ?? item.sku_code),
      quantity: asNumber(item.order_item_quantity ?? item.quantity),
      price: asNumber(item.order_item_price ?? item.price),
      totalPrice: asNumber(item.order_item_total_amount ?? item.total_price),
      thumbnail: typeof (item.order_item_thumbnail ?? item.thumbnail) === 'string' ? (item.order_item_thumbnail ?? item.thumbnail) : undefined,
      currency: typeof (item.order_item_currency ?? item.currency) === 'string' ? (item.order_item_currency ?? item.currency) : orderCurrency
    }))
  };
}

function normalizeResponse(response: ApiResponse): { orders: Order[]; pagination: Pagination; stats: Stats } {
  const rawOrders = response.data?.orders ?? response.data?.items ?? response.orders ?? response.items ?? [];
  const orders = Array.isArray(rawOrders) ? rawOrders.map(normalizeOrder) : [];
  const stats = response.data?.stats ?? response.stats ?? {};
  const totalOrdersFallback = orders.length;
  const totalRevenueFallback = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const statusCounts = orders.reduce(
    (counts, order) => {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
      return counts;
    },
    {} as Record<OrderStatus, number>
  );
  const paymentStatusCounts = orders.reduce(
    (counts, order) => {
      const paymentStatus = order.paymentStatus.toLowerCase();
      counts[paymentStatus] = (counts[paymentStatus] ?? 0) + 1;
      return counts;
    },
    {} as Record<string, number>
  );
  const deliveryStatusCounts = orders.reduce(
    (counts, order) => {
      const deliveryStatus = order.deliveryStatus.toLowerCase();
      counts[deliveryStatus] = (counts[deliveryStatus] ?? 0) + 1;
      return counts;
    },
    {} as Record<string, number>
  );

  return {
    orders,
    pagination: {
      page: response.data?.pagination?.page ?? response.pagination?.page ?? 1,
      limit: response.data?.pagination?.limit ?? response.pagination?.limit ?? PAGE_SIZE,
      total: response.data?.pagination?.total ?? response.pagination?.total ?? orders.length,
      totalPages: response.data?.pagination?.totalPages ?? response.pagination?.totalPages ?? 1
    },
    stats: {
      totalOrders: asNumber(stats.total_orders, totalOrdersFallback),
      pendingOrders: asNumber(stats.pending_count, statusCounts.pending ?? 0),
      processingOrders: asNumber(stats.processing_count, statusCounts.processing ?? 0),
      packedOrders: asNumber(stats.packed_count, statusCounts.packed ?? 0),
      shippedOrders: asNumber(stats.shipped_count, (statusCounts.shipped ?? 0) + (statusCounts.pickup_requested ?? 0) + (statusCounts.in_transit ?? 0) + (statusCounts.out_for_delivery ?? 0)),
      deliveredOrders: asNumber(stats.delivered_count ?? stats.completed_count, statusCounts.delivered ?? 0),
      cancelledOrders: asNumber(stats.cancelled_count, statusCounts.cancelled ?? 0),
      returnRequests: asNumber(stats.return_count, statusCounts.returned ?? 0),
      refundedOrders: asNumber(stats.refunded_count, statusCounts.refunded ?? 0),
      codPendingOrders: asNumber(stats.cod_pending_count, paymentStatusCounts.cod_pending ?? 0),
      delayedDeliveries: asNumber(stats.delayed_delivery_count, deliveryStatusCounts.delayed ?? 0),
      totalRevenue: asNumber(stats.total_revenue, totalRevenueFallback)
    }
  };
}

function StatusBadge({ status }: { status: OrderStatus }): JSX.Element {
  const meta = STATUS_META[status] ?? { label: status, className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' };
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>{meta.label}</span>;
}

export default function OrdersPage(): JSX.Element {
  const { token, currentUser } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    processingOrders: 0,
    packedOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    returnRequests: 0,
    refundedOrders: 0,
    codPendingOrders: 0,
    delayedDeliveries: 0,
    totalRevenue: 0
  });
  const [filters, setFilters] = useState<FiltersState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [mutatingOrderId, setMutatingOrderId] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [invoiceModalOrder, setInvoiceModalOrder] = useState<Order | null>(null);
  const [assigningOrderId, setAssigningOrderId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleFilterChange = useCallback((key: keyof FiltersState, value: any): void => {
    setFilters((currentFilters) => ({ ...currentFilters, [key]: value }));
    setCurrentPage(1);
  }, []);

  const fetchOrders = useCallback(async (signal?: AbortSignal): Promise<void> => {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      const response = (await orderService.getOrders({
        token,
        page: currentPage,
        limit: PAGE_SIZE,
        status: filters.status,
        search: filters.search,
        payment_status: filters.paymentStatus,
        payment_type: filters.paymentType,
        delivery_status: filters.deliveryStatus,
        fulfillment: filters.fulfillment,
        channel: filters.channel,
        priority: filters.priority,
        return_status: filters.returnStatus,
        delivery_partner: filters.deliveryPartner,
        region: filters.region,
        date_range: filters.dateRange,
        date_from: filters.dateFrom,
        date_to: filters.dateTo,
        min_value: filters.minValue,
        max_value: filters.maxValue,
        signal
      })) as ApiResponse;

      if (signal?.aborted) return;
      const normalized = normalizeResponse(response);
      setOrders(normalized.orders);
      setPagination(normalized.pagination);
      setStats(normalized.stats);
    } catch (orderError) {
      if (isAbortError(orderError) || signal?.aborted) return;
      const message = getErrorMessage(orderError);
      setError(message);
      toast.error(message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [
    currentPage,
    filters.channel,
    filters.dateFrom,
    filters.dateRange,
    filters.dateTo,
    filters.deliveryPartner,
    filters.deliveryStatus,
    filters.fulfillment,
    filters.maxValue,
    filters.minValue,
    filters.paymentStatus,
    filters.paymentType,
    filters.priority,
    filters.region,
    filters.returnStatus,
    filters.search,
    filters.status,
    token
  ]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchOrders(controller.signal);
    return () => controller.abort();
  }, [fetchOrders]);

  const handleSearchSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      handleFilterChange('search', searchInput.trim());
    },
    [handleFilterChange, searchInput]
  );

  const visibleOrders = orders;

  const updateOrderStatus = useCallback(
    async (order_id: string, nextStatus: OrderStatus): Promise<void> => {
      if (!token) return;

      const previousOrders = orders;
      setMutatingOrderId(order_id);
      setOrders((currentOrders) => currentOrders.map((order) => (order.id === order_id ? { ...order, status: nextStatus } : order)));

      try {
        await orderService.updateOrderStatus({ token, order_id, status: nextStatus });
        await fetchOrders();
      } catch (orderError) {
        setOrders(previousOrders);
        const message = getErrorMessage(orderError, 'Failed to update order status.');
        setError(message);
        toast.error(message);
      } finally {
        setMutatingOrderId(null);
      }
    },
    [fetchOrders, orders, token]
  );

  const allVisibleSelected = useMemo(
    () => visibleOrders.length > 0 && visibleOrders.every((order) => selectedOrderIds.includes(order.id)),
    [selectedOrderIds, visibleOrders]
  );

  const toggleOrderSelection = useCallback((order_id: string): void => {
    setSelectedOrderIds((current) => (current.includes(order_id) ? current.filter((id) => id !== order_id) : [...current, order_id]));
  }, []);

  const toggleSelectAll = useCallback((): void => {
    setSelectedOrderIds((current) => {
      if (visibleOrders.length === 0) return current;
      return allVisibleSelected ? current.filter((id) => !visibleOrders.some((order) => order.id === id)) : [...new Set([...current, ...visibleOrders.map((order) => order.id)])];
    });
  }, [allVisibleSelected, visibleOrders]);

  const handleBulkAction = useCallback(async (): Promise<void> => {
    if (!token) return;
    if (!bulkAction) {
      toast.error('Select a bulk action first.');
      return;
    }
    if (selectedOrderIds.length === 0) {
      toast.error('Select at least one order.');
      return;
    }

    const statusMap: Record<string, OrderStatus> = {
      mark_packed: 'packed',
      request_pickup: 'pickup_requested',
      mark_shipped: 'shipped',
      mark_delivered: 'delivered'
    };

    if (bulkAction in statusMap) {
      const nextStatus = statusMap[bulkAction];
      setBulkUpdating(true);
      try {
        const BULK_BATCH_SIZE = 4;
        for (let i = 0; i < selectedOrderIds.length; i += BULK_BATCH_SIZE) {
          const chunk = selectedOrderIds.slice(i, i + BULK_BATCH_SIZE);
          await Promise.all(
            chunk.map((order_id) => orderService.updateOrderStatus({ token, order_id, status: nextStatus }))
          );
        }
        await fetchOrders();
        toast.success(`Updated ${selectedOrderIds.length} orders.`);
        setSelectedOrderIds([]);
      } catch (bulkError) {
        const message = getErrorMessage(bulkError, 'Failed to update selected orders.');
        setError(message);
        toast.error(message);
      } finally {
        setBulkUpdating(false);
        setBulkAction('');
      }
      return;
    }

    if (bulkAction === 'download_invoice') {
      const targetOrder = visibleOrders.find((o) => selectedOrderIds.includes(o.id)) || visibleOrders[0];
      if (targetOrder) {
        setInvoiceModalOrder(targetOrder);
      } else {
        toast.error('No order selected.');
      }
      setBulkAction('');
      return;
    }

    toast.success('Bulk documents are managed from each order profile.');
    setBulkAction('');
  }, [bulkAction, fetchOrders, selectedOrderIds, token, visibleOrders]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <Helmet>
        <title>Orders Management | OpenedTrade Seller Dashboard</title>
        <meta name="description" content="View, search, filter, and manage your products' purchase orders. Perform bulk actions, track shipments, and review payment settlements." />
      </Helmet>
      <PageHeader
        title="Orders Dashboard"
        subtitle="Monitor order flow, update fulfillment state, and keep every transaction in sync with a modern seller workflow."
        onRefresh={() => void fetchOrders()}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link to="/seller/shipping" className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4" aria-hidden="true" />
              Shipping Settings
            </Link>
          </Button>
        }
      />

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-6">
          {/* Top Row: Header & Search Form */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-blue-700">Order controls</p>
              <p className="mt-1 text-sm text-gray-500">Search orders and filter fulfillment state in one place.</p>
            </div>

            <form className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-2xl" onSubmit={handleSearchSubmit}>
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by order id, buyer, SKU, or tracking"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
              </div>

              <button type="submit" className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto w-full whitespace-nowrap">
                Search
              </button>
            </form>
          </div>

          {/* Bottom Row: Filters & Action Buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:gap-4 border-t border-slate-100 pt-4">

            {/* Status Filter */}
            <div className="relative flex items-center w-full lg:w-auto">
              <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                title="Filter by status"
                value={filters.status}
                onChange={(event) => handleFilterChange('status', event.target.value as OrderFilterStatus)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="packed">Packed</option>
                <option value="pickup_requested">Pickup requested</option>
                <option value="shipped">Shipped</option>
                <option value="out_for_delivery">Out for delivery</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="returned">Returned</option>
                <option value="refunded">Refunded</option>
              </select>
              <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
            </div>

            {/* Payment Status Filter */}
            <div className="relative flex items-center w-full lg:w-auto">
              <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                title="Filter by payment status"
                value={filters.paymentStatus}
                onChange={(event) => handleFilterChange('paymentStatus', event.target.value as FiltersState['paymentStatus'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
              >
                <option value="all">All Payments</option>
                <option value="paid">Paid</option>
                <option value="cod_pending">COD Pending</option>
                <option value="refunded">Refunded</option>
                <option value="partially_refunded">Partially Refunded</option>
                <option value="failed">Failed</option>
              </select>
              <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
            </div>

            {/* Delivery Status Filter */}
            <div className="relative flex items-center w-full lg:w-auto sm:col-span-2 md:col-span-1 lg:col-span-auto">
              <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                title="Filter by delivery status"
                value={filters.deliveryStatus}
                onChange={(event) => handleFilterChange('deliveryStatus', event.target.value as FiltersState['deliveryStatus'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500 lg:min-w-[160px]"
              >
                <option value="all">All Deliveries</option>
                <option value="waiting_pickup">Waiting Pickup</option>
                <option value="picked_up">Picked Up</option>
                <option value="in_transit">In Transit</option>
                <option value="near_destination">Near Destination</option>
                <option value="delivered">Delivered</option>
                <option value="delayed">Delayed</option>
                <option value="failed">Failed</option>
              </select>
              <span className="absolute right-3 p-1 pointer-events-none text-slate-400 text-xs">▼</span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 w-full sm:col-span-2 md:col-span-3 lg:w-auto lg:ml-auto">
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((current) => !current)}
                className="inline-flex flex-1 lg:flex-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 whitespace-nowrap"
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>{showAdvancedFilters ? 'Hide filters' : 'Advanced filters'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setSearchInput('');
                  setCurrentPage(1);
                }}
                className="inline-flex flex-1 lg:flex-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 whitespace-nowrap"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative flex items-center">
              <Users className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by channel"
                value={filters.channel}
                onChange={(event) => handleFilterChange('channel', event.target.value as FiltersState['channel'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All channels</option>
                <option value="direct">Direct</option>
                <option value="wholesale">Wholesale</option>
                <option value="marketplace">Marketplace</option>
              </select>
            </div>
            <div className="relative flex items-center">
              <Truck className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by fulfillment"
                value={filters.fulfillment}
                onChange={(event) => handleFilterChange('fulfillment', event.target.value as FiltersState['fulfillment'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All fulfillment</option>
                <option value="merchant">Merchant fulfilled</option>
                <option value="platform">Platform fulfilled</option>
                <option value="dropship">Dropship</option>
              </select>
            </div>
            <div className="relative flex items-center">
              <Clock className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by priority"
                value={filters.priority}
                onChange={(event) => handleFilterChange('priority', event.target.value as FiltersState['priority'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All priorities</option>
                <option value="standard">Standard</option>
                <option value="express">Express</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="relative flex items-center">
              <AlertCircle className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by return status"
                value={filters.returnStatus}
                onChange={(event) => handleFilterChange('returnStatus', event.target.value as FiltersState['returnStatus'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All return states</option>
                <option value="none">No return</option>
                <option value="requested">Requested</option>
                <option value="approved">Approved</option>
                <option value="received">Received</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div className="relative flex items-center">
              <CheckCircle className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
              <select
                title="Filter by payment type"
                value={filters.paymentType}
                onChange={(event) => handleFilterChange('paymentType', event.target.value as FiltersState['paymentType'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All payment types</option>
                <option value="cod">COD</option>
                <option value="prepaid">Prepaid</option>
              </select>
            </div>
            <div className="relative">
              <input
                type="text"
                value={filters.deliveryPartner}
                onChange={(event) => handleFilterChange('deliveryPartner', event.target.value)}
                placeholder="Delivery partner"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-400"
              />
            </div>
            <div className="relative">
              <input
                type="text"
                value={filters.region}
                onChange={(event) => handleFilterChange('region', event.target.value)}
                placeholder="Region or city"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-slate-400"
              />
            </div>
            <div className="relative flex items-center">
              <CalendarCheck className="absolute left-3 z-10 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                title="Filter by date range"
                value={filters.dateRange}
                onChange={(event) => handleFilterChange('dateRange', event.target.value as FiltersState['dateRange'])}
                className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100"
              >
                <option value="all">All dates</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="custom">Custom range</option>
              </select>
            </div>
            {filters.dateRange === 'custom' && (
              <div className="flex items-center gap-2">
                <CalendarSelect
                  mode="date"
                  size="sm"
                  clearable
                  ariaLabel="Filter from date"
                  placeholder="From YYYY-MM-DD"
                  value={filters.dateFrom}
                  onChange={(nextDate) => handleFilterChange('dateFrom', nextDate)}
                />
                <CalendarSelect
                  mode="date"
                  size="sm"
                  clearable
                  align="right"
                  ariaLabel="Filter to date"
                  placeholder="To YYYY-MM-DD"
                  value={filters.dateTo}
                  onChange={(nextDate) => handleFilterChange('dateTo', nextDate)}
                />
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={filters.minValue}
                onChange={(event) => handleFilterChange('minValue', event.target.value)}
                placeholder="Min value"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-slate-400"
              />
              <input
                type="number"
                value={filters.maxValue}
                onChange={(event) => handleFilterChange('maxValue', event.target.value)}
                placeholder="Max value"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-slate-400"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 border-t border-slate-100 pt-6">
          <MetricCard label="Orders" value={stats.totalOrders} icon={LayoutGrid} />
          <MetricCard label="Pending" value={stats.pendingOrders} icon={Clock} />
          <MetricCard label="Processing" value={stats.processingOrders} icon={CheckCircle} />
          <MetricCard label="Packed" value={stats.packedOrders} icon={CheckCircle} />
          <MetricCard label="Shipped" value={stats.shippedOrders} icon={Truck} />
          <MetricCard label="Delivered" value={stats.deliveredOrders} icon={CheckCircle} />
          <MetricCard label="Revenue" value={formatCurrency(stats.totalRevenue)} icon={XCircle} />
          <MetricCard label="Returns" value={stats.returnRequests} icon={XCircle} />
        </div>

      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        {!loading && visibleOrders.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="text-sm text-slate-600">
              {selectedOrderIds.length} selected • {visibleOrders.length} on this page
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkAction}
                onChange={(event) => setBulkAction(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">Bulk actions</option>
                <option value="mark_packed">Mark as packed</option>
                <option value="request_pickup">Request pickup</option>
                <option value="mark_shipped">Mark as shipped</option>
                <option value="mark_delivered">Mark as delivered</option>
                <option value="download_invoice">Download invoices</option>
                <option value="download_labels">Download labels</option>
              </select>
              <button
                type="button"
                disabled={bulkUpdating || !bulkAction}
                onClick={() => void handleBulkAction()}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {bulkUpdating ? 'Applying...' : 'Apply'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderIds([])}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
              >
                Clear
              </button>
            </div>
          </div>
        )}
        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-300 border-t-slate-950" />
          </div>
        ) : error ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="rounded-full bg-rose-50 p-5 text-3xl text-rose-500 ring-8 ring-rose-50/50">⚠️</div>
            <h2 className="text-xl font-semibold text-slate-900">Failed to load orders</h2>
            <p className="max-w-md text-sm text-slate-500">
              {error}. Please try again later or check your network connection.
            </p>
            <button
              type="button"
              onClick={() => void fetchOrders()}
              className="mt-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Try Again
            </button>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="rounded-full bg-slate-100 px-5 py-5 text-3xl">📦</div>
            <h2 className="text-xl font-semibold text-slate-900">No orders found</h2>
            <p className="max-w-md text-sm text-slate-500">
              Try a different search or status filter. New buyer orders will appear here automatically once they are created.
            </p>
            <Link to="/seller/bookings" className="mt-2 rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white">
              Review bookings instead
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300 text-slate-900"
                    />
                  </th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Order</th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Items</th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Buyer</th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Delivery</th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Payment</th>
                  <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                  <th className="px-4 py-4 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleOrders.map((order) => {
                  const currency = order.items[0]?.currency ?? order.currency ?? 'INR';
                  const primaryItem = order.items[0];
                  const priority = resolvePriority(order);
                  const priorityMeta = PRIORITY_META[priority];
                  const deliveryMeta = DELIVERY_META[order.deliveryStatus] ?? {
                    label: order.deliveryStatus.replace(/_/g, ' '),
                    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                  };
                  const paymentMeta = PAYMENT_META[order.paymentStatus] ?? {
                    label: order.paymentStatus.replace(/_/g, ' '),
                    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                  };
                  const returnStatus = resolveReturnStatus(order);
                  const returnMeta = RETURN_META[returnStatus] ?? RETURN_META.none;
                  const channel = resolveChannel(order);
                  const fulfillment = resolveFulfillment(order);
                  const region = resolveRegion(order);

                  return (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-4 align-top">
                        <input
                          type="checkbox"
                          checked={selectedOrderIds.includes(order.id)}
                          onChange={() => toggleOrderSelection(order.id)}
                          className="h-4 w-4 rounded border-slate-300 text-slate-900"
                        />
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-slate-900 tracking-tight">{order.orderNumber || `#${order.id.slice(0, 8).toUpperCase()}`}</span>
                          </div>
                          <div className="text-xs text-slate-500">Invoice: {order.invoiceId || '—'}</div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityMeta.className}`}>{priorityMeta.label}</span>
                            <span className="capitalize">{channel} channel</span>
                            <span className="capitalize">{fulfillment} fulfillment</span>
                          </div>
                          <div className="text-xs text-slate-500">Placed {formatDateTime(order.createdAt)}</div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-slate-900">{primaryItem?.title ?? 'Items'}</div>
                          <div className="text-xs text-slate-500">
                            SKU: {primaryItem?.sku || primaryItem?.product_id || '—'} • Qty {primaryItem?.quantity ?? '—'}
                          </div>
                          {order.items.length > 1 && <div className="text-xs text-slate-500">+{order.items.length - 1} more item(s)</div>}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-slate-900">{order.buyerName}</div>
                          <div className="text-xs text-slate-500">{order.buyerPhone || 'No phone on file'}</div>
                          <div className="text-xs text-slate-500">Region: {region || '—'}</div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${deliveryMeta.className}`}>{deliveryMeta.label}</span>
                          <div className="text-xs text-slate-500">Courier: {order.shippingProvider || '—'}</div>
                          <div className="text-xs text-slate-500">Tracking: {order.trackingNumber || order.trackingId || '—'}</div>
                          <div className="text-xs text-slate-500">ETA: {order.expectedDeliveryAt ? formatDateTime(order.expectedDeliveryAt) : '—'}</div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-slate-900">{formatCurrency(order.totalAmount, currency)}</div>
                          <div className="text-xs text-slate-500 capitalize">{order.paymentMethod.replace(/_/g, ' ')}</div>
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${paymentMeta.className}`}>{paymentMeta.label}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-2">
                          <StatusBadge status={order.status} />
                          {returnStatus !== 'none' && (
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${returnMeta.className}`}>{returnMeta.label}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-col items-end gap-2.5">
                          {/* Status Select Element */}
                          <select
                            value={order.status}
                            disabled={mutatingOrderId === order.id}
                            onChange={(event) => void updateOrderStatus(order.id, event.target.value as OrderStatus)}
                            className="w-full max-w-[160px] rounded-xl border border-slate-200 bg-white px-3 py-[9px] text-sm text-slate-700 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_META[status].label}
                              </option>
                            ))}
                          </select>

                          {/* View Details Link Action Button */}
                          <Link
                            to={`/seller/orders/${order.id}`}
                            className="inline-flex w-full max-w-[160px] items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Eye className="h-4 w-4 shrink-0" />
                            <span>View details</span>
                          </Link>

                          {/* View/Print Invoice Button */}
                          <button
                            type="button"
                            onClick={() => setInvoiceModalOrder(order)}
                            className="inline-flex w-full max-w-[160px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 whitespace-nowrap"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span>Invoice</span>
                          </button>

                          {/* Assign Delivery Agent Button */}
                          <button
                            type="button"
                            disabled={['delivered', 'cancelled', 'returned', 'refunded'].includes(order.status)}
                            onClick={() => setAssigningOrderId(order.id)}
                            className="inline-flex w-full max-w-[160px] items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            <Truck className="h-3.5 w-3.5 shrink-0" />
                            <span>Assign Agent</span>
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
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-sm text-slate-500">
          Page <span className="font-semibold text-slate-900">{currentPage}</span> of{' '}
          <span className="font-semibold text-slate-900">{pagination.totalPages}</span> • {pagination.total} orders total
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1 || loading}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={currentPage >= pagination.totalPages || loading}
            onClick={() => setCurrentPage((p) => p + 1)}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {invoiceModalOrder && (
        <OrderInvoiceModal
          order={invoiceModalOrder}
          currentUser={currentUser}
          onClose={() => setInvoiceModalOrder(null)}
        />
      )}

      <AssignDeliveryAgentModal
        isOpen={Boolean(assigningOrderId)}
        onClose={() => setAssigningOrderId(null)}
        token={token || ''}
        defaultOrderId={assigningOrderId || ''}
        onSuccess={() => void fetchOrders()}
      />
    </div>
  );
}
