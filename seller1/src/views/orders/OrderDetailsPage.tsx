'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import {
  ArrowLeft as FiArrowLeft,
  CheckCircle as FiCheckCircle,
  ChevronRight,
  Clock as FiClock,
  CreditCard as FiCreditCard,
  FileText as FiFileText,
  MapPin as FiMapPin,
  Package as FiPackage,
  RefreshCw as FiRefreshCw,
  Truck as FiTruck,
  User as FiUser,
  XCircle as FiXCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

import {
  ActivityTimelineCard,
  InvoicePanel,
  LogisticsInfoCard,
  OperationalStatusBadge,
  OrderTimeline,
  PaymentSummaryCard,
  ShippingStatusCard,
} from '@/components/operations/OperationalWidgets';
import { orderService } from '../../services/orderService';
import { buildCloudinaryUrl } from '../../services/cloudinary';
import { useAuth } from '../../contexts/AuthContext';
import OrderInvoiceModal from '@/components/orders/OrderInvoiceModal';
import { AssignDeliveryAgentModal } from '@/components/workforce/WorkforceAssignmentModals';
import { formatCurrency as formatCurrencyInr } from '@/utils/formatters';

type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'pickup_requested'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'refunded';

type OrderAddress = {
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
};

type RawOrderItem = {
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
  subtotal?: number | string;
  subtotal_price?: number | string;
  order_item_total_amount?: number | string;
  total_price?: number | string;
  discount_amount?: number | string;
  tax_amount?: number | string;
  variation?: string;
  variant?: string;
  order_item_currency?: string;
  currency?: string;
  item_type?: string;
};

type RawOrder = {
  order_id?: string | number;
  order_number?: string;
  order_events?: any[];
  events?: any[];
  buyer_id?: string | number;
  buyer_full_name?: string;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone_number?: string;
  buyer_phone?: string;
  order_total_amount?: number | string;
  total_amount?: number | string;
  order_currency?: string;
  subtotal_amount?: number | string;
  tax_amount?: number | string;
  shipping_fee?: number | string;
  platform_fee?: number | string;
  cod_charges?: number | string;
  order_status?: string;
  status?: string;
  order_payment_method?: string;
  payment_method?: string;
  order_payment_status?: string;
  payment_status?: string;
  order_shipping_status?: string;
  delivery_status?: string;
  settlement_status?: string;
  order_created_at?: string;
  order_updated_at?: string;
  created_at?: string;
  updated_at?: string;
  invoice_id?: string | number;
  tracking_id?: string | number;
  delivery_id?: string | number;
  expected_delivery_at?: string;
  shipping_address_id?: string | number | null;
  shipping_provider?: string;
  tracking_number?: string;
  shipped_at?: string;
  order_placed_at?: string;
  seller_confirmed_at?: string;
  packed_at?: string;
  pickup_requested_at?: string;
  out_for_delivery_at?: string;
  delivered_at?: string;
  return_requested_at?: string;
  refund_processed_at?: string;
  return_status?: string;
  refund_status?: string;
  package_weight?: string | number;
  package_dimensions?: string;
  fragile?: boolean | string;
  packaging_type?: string;
  warehouse_location?: string;
  pickup_ready?: boolean | string;
  billing_address?: Partial<OrderAddress> & Record<string, unknown>;
  seller_notes?: string;
  notes?: string;
  order_shipping_address?: Partial<OrderAddress> & Record<string, unknown>;
  address?: Partial<OrderAddress> & Record<string, unknown>;
  order_items?: RawOrderItem[];
  items?: RawOrderItem[];
};

type OrderItem = {
  id: string;
  product_id: string;
  title: string;
  quantity: number;
  price: number;
  totalPrice: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  variation: string;
  thumbnail?: string;
  currency: string;
  itemType: string;
  sku: string;
};

type Order = {
  id: string;
  orderNumber: string;
  events: any[];
  invoiceId: string;
  trackingId: string;
  buyer_id: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryStatus: string;
  settlementStatus: string;
  totalAmount: number;
  currency: string;
  subtotalAmount: number;
  taxAmount: number;
  shippingFee: number;
  platformFee: number;
  codCharges: number;
  settlementAmount: number;
  createdAt: string;
  updatedAt: string;
  expectedDeliveryAt: string;
  shippingAddressId: string;
  shippingProvider: string;
  trackingNumber: string;
  shippedAt: string;
  orderPlacedAt: string;
  sellerConfirmedAt: string;
  packedAt: string;
  pickupRequestedAt: string;
  outForDeliveryAt: string;
  deliveredAt: string;
  returnRequestedAt: string;
  refundProcessedAt: string;
  returnStatus: string;
  refundStatus: string;
  packageWeight: string;
  packageDimensions: string;
  fragile: string;
  packagingType: string;
  warehouseLocation: string;
  pickupReady: string;
  sellerNotes: string;
  address: OrderAddress | null;
  billingAddress: OrderAddress | null;
  items: OrderItem[];
};

const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];
const ORDER_FLOW: OrderStatus[] = ['pending', 'confirmed', 'processing', 'packed', 'pickup_requested', 'shipped', 'in_transit', 'out_for_delivery', 'delivered'];

const STATUS_META: Record<OrderStatus, { label: string; className: string; icon: React.ReactNode }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', icon: <FiClock className="h-4 w-4" /> },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200', icon: <FiCheckCircle className="h-4 w-4" /> },
  processing: { label: 'Processing', className: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200', icon: <FiRefreshCw className="h-4 w-4" /> },
  packed: { label: 'Packed', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200', icon: <FiPackage className="h-4 w-4" /> },
  pickup_requested: { label: 'Pickup requested', className: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200', icon: <FiTruck className="h-4 w-4" /> },
  shipped: { label: 'Shipped', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200', icon: <FiTruck className="h-4 w-4" /> },
  in_transit: { label: 'In transit', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200', icon: <FiTruck className="h-4 w-4" /> },
  out_for_delivery: { label: 'Out for delivery', className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200', icon: <FiTruck className="h-4 w-4" /> },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', icon: <FiCheckCircle className="h-4 w-4" /> },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', icon: <FiXCircle className="h-4 w-4" /> },
  returned: { label: 'Returned', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200', icon: <FiXCircle className="h-4 w-4" /> },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200', icon: <FiXCircle className="h-4 w-4" /> },
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  cod_pending: { label: 'COD pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
  partially_refunded: { label: 'Partially refunded', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  failed: { label: 'Payment failed', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
};

const DELIVERY_META: Record<string, { label: string; className: string }> = {
  waiting_pickup: { label: 'Waiting pickup', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  picked_up: { label: 'Picked up', className: 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' },
  in_transit: { label: 'In transit', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  near_destination: { label: 'Near destination', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  delayed: { label: 'Delayed', className: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200' },
  failed: { label: 'Failed', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
};

function asString(value: unknown, fallback = '—'): string {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeStatus(value: string | undefined): OrderStatus {
  const normalized = asString(value, 'pending').toLowerCase();
  return STATUS_OPTIONS.includes(normalized as OrderStatus) ? (normalized as OrderStatus) : 'pending';
}

function normalizeMaybeStatus(value: string | undefined): string {
  return asString(value, 'pending').toLowerCase().replace(/\s+/g, '_');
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

function formatCurrency(amount: number, currency = 'INR'): string {
  return formatCurrencyInr(amount, currency || 'INR');
}

function paymentLabel(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'card') return 'Credit / Debit Card';
  if (normalized === 'upi') return 'UPI';
  if (normalized === 'net_banking') return 'Net Banking';
  if (normalized === 'wallet') return 'Wallet';
  if (normalized === 'cod') return 'Cash on Delivery';
  if (normalized === 'cod_pending') return 'Cash on Delivery';
  return value.replace(/_/g, ' ') || '—';
}

function addDays(value: string, days: number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  date.setDate(date.getDate() + days);
  return date.toISOString();
}

// Fixed relative paths to correct absolute import paths
function normalizeAddress(address: RawOrder['address']): OrderAddress | null {
  if (!address || typeof address !== 'object') return null;

  return {
    fullName: asString(address.full_name ?? address.fullName ?? address.buyer_full_name ?? address.name, '—'),
    phone: asString(address.phone_number ?? address.phone ?? address.phoneNumber, '—'),
    line1: asString(address.address_line_1 ?? address.address_line ?? address.addressLine1 ?? address.line1, '—'),
    city: asString(address.address_city ?? address.city, '—'),
    state: asString(address.address_state ?? address.state, '—'),
    pincode: asString(address.address_pin_code ?? address.pincode, '—'),
    country: asString(address.address_country ?? address.country, '—'),
  };
}

function normalizeNullableAddress(address: RawOrder['billing_address']): OrderAddress | null {
  return normalizeAddress(address as RawOrder['address']);
}

function normalizeOrder(order: RawOrder): Order {
  const rawItems = Array.isArray(order.order_items) ? order.order_items : Array.isArray(order.items) ? order.items : [];
  const createdAt = asString(order.order_created_at ?? order.created_at, '');
  const shippingAddress = normalizeAddress(order.order_shipping_address ?? order.address);
  const billingAddress = normalizeNullableAddress(order.billing_address) ?? shippingAddress;
  const orderCurrency = asString(order.order_currency, 'INR');
  const subtotalAmount = asNumber(order.subtotal_amount, 0);
  const taxAmount = asNumber(order.tax_amount, 0);
  const shippingFee = asNumber(order.shipping_fee, 0);
  const platformFee = asNumber(order.platform_fee, 0);
  const codCharges = asNumber(order.cod_charges, 0);
  const totalAmount = asNumber(order.order_total_amount ?? order.total_amount, subtotalAmount + taxAmount + shippingFee + codCharges);
  const settlementAmount = Math.max(0, totalAmount - platformFee - codCharges);

  return {
    id: asString(order.order_id, ''),
    orderNumber: asString(order.order_number, asString(order.order_id, '')),
    events: Array.isArray(order.order_events) ? order.order_events : Array.isArray(order.events) ? order.events : [],
    invoiceId: asString(order.invoice_id, `INV-${asString(order.order_id, '').slice(-8).toUpperCase()}`),
    trackingId: asString(order.tracking_id ?? order.delivery_id ?? order.tracking_number, '—'),
    buyer_id: asString(order.buyer_id),
    buyerName: asString(order.buyer_full_name ?? order.buyer_name ?? shippingAddress?.fullName, 'Anonymous buyer'),
    buyerEmail: asString(order.buyer_email, '—'),
    buyerPhone: asString(order.buyer_phone_number ?? order.buyer_phone ?? shippingAddress?.phone, '—'),
    status: normalizeStatus(order.order_status ?? order.status),
    paymentMethod: asString(order.order_payment_method ?? order.payment_method, 'cod'),
    paymentStatus: normalizeMaybeStatus(order.order_payment_status ?? order.payment_status),
    deliveryStatus: normalizeMaybeStatus(order.order_shipping_status ?? order.delivery_status),
    settlementStatus: normalizeMaybeStatus(order.settlement_status),
    totalAmount,
    currency: orderCurrency,
    subtotalAmount,
    taxAmount,
    shippingFee,
    platformFee,
    codCharges,
    settlementAmount,
    createdAt,
    updatedAt: asString(order.order_updated_at ?? order.updated_at, ''),
    expectedDeliveryAt: asString(order.expected_delivery_at, createdAt ? addDays(createdAt, 5) : ''),
    shippingAddressId: asString(order.shipping_address_id),
    shippingProvider: asString(order.shipping_provider, '—'),
    trackingNumber: asString(order.tracking_number, '—'),
    shippedAt: asString(order.shipped_at, ''),
    orderPlacedAt: asString(order.order_placed_at, createdAt),
    sellerConfirmedAt: asString(order.seller_confirmed_at, ''),
    packedAt: asString(order.packed_at, ''),
    pickupRequestedAt: asString(order.pickup_requested_at, ''),
    outForDeliveryAt: asString(order.out_for_delivery_at, ''),
    deliveredAt: asString(order.delivered_at, ''),
    returnRequestedAt: asString(order.return_requested_at, ''),
    refundProcessedAt: asString(order.refund_processed_at, ''),
    returnStatus: normalizeMaybeStatus(order.return_status),
    refundStatus: normalizeMaybeStatus(order.refund_status),
    packageWeight: asString(order.package_weight, '—'),
    packageDimensions: asString(order.package_dimensions, '—'),
    fragile: asString(order.fragile ?? 'false', 'false'),
    packagingType: asString(order.packaging_type, '—'),
    warehouseLocation: asString(order.warehouse_location, '—'),
    pickupReady: asString(order.pickup_ready ?? 'false', 'false'),
    sellerNotes: asString(order.seller_notes ?? order.notes, ''),
    address: shippingAddress,
    billingAddress,
    items: rawItems.map((item) => ({
      id: asString(item.order_item_id ?? item.product_id),
      product_id: asString(item.product_id),
      title: asString(item.order_item_name ?? item.title ?? item.product_name, 'Untitled item'),
      quantity: asNumber(item.order_item_quantity ?? item.quantity, 1),
      price: asNumber(item.order_item_price ?? item.price),
      totalPrice: asNumber(item.order_item_total_amount ?? item.total_price),
      subtotal: asNumber(item.subtotal ?? item.subtotal_price ?? item.order_item_total_amount ?? item.total_price),
      discountAmount: asNumber(item.discount_amount),
      taxAmount: asNumber(item.tax_amount),
      variation: asString(item.variation ?? item.variant, '—'),
      thumbnail: typeof (item.order_item_thumbnail ?? item.thumbnail) === 'string' ? (item.order_item_thumbnail ?? item.thumbnail) : undefined,
      currency: asString(item.order_item_currency ?? item.currency, orderCurrency),
      itemType: asString(item.item_type, 'product'),
      sku: asString(item.order_item_sku ?? item.sku ?? item.sku_code, asString(item.product_id)),
    })),
  };
}

function DetailItem({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

function Timeline({ status }: { status: OrderStatus }): JSX.Element {
  return <OrderTimeline status={status} />;
}

function ItemRow({ item }: { item: OrderItem }): JSX.Element {
  return (
    <li className="flex items-start gap-4 p-5 transition hover:bg-slate-50/80">
      <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        {item.thumbnail ? (
          <img
            src={buildCloudinaryUrl(item.thumbnail, { width: 128, height: 128, crop: 'fill' })}
            alt={item.title}
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <FiPackage className="h-6 w-6 text-slate-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-950">{item.title}</p>
        <p className="mt-1 text-xs text-slate-500">Product ID: {item.product_id}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium">Qty {item.quantity}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium capitalize">{item.itemType}</span>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-950">{formatCurrency(item.totalPrice, item.currency)}</p>
        <p className="text-xs text-slate-500">{formatCurrency(item.price, item.currency)} each</p>
      </div>
    </li>
  );
}

function getSellerAllowedActions(currentStatus: OrderStatus): Array<{ targetStatus: OrderStatus; label: string; tone: 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'neutral' }> {
  switch (currentStatus) {
    case 'pending':
      return [
        { targetStatus: 'confirmed', label: 'Confirm Order', tone: 'emerald' },
        { targetStatus: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'confirmed':
      return [
        { targetStatus: 'processing', label: 'Start Processing', tone: 'blue' },
        { targetStatus: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'processing':
      return [
        { targetStatus: 'packed', label: 'Mark as Packed', tone: 'violet' },
        { targetStatus: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'packed':
      return [
        { targetStatus: 'pickup_requested', label: 'Request Pickup', tone: 'blue' },
        { targetStatus: 'shipped', label: 'Mark as Shipped', tone: 'emerald' },
        { targetStatus: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'pickup_requested':
      return [
        { targetStatus: 'shipped', label: 'Mark as Shipped', tone: 'emerald' },
        { targetStatus: 'cancelled', label: 'Cancel Order', tone: 'rose' },
      ];
    case 'shipped':
      return [
        { targetStatus: 'in_transit', label: 'Mark In Transit', tone: 'blue' },
        { targetStatus: 'out_for_delivery', label: 'Out for Delivery', tone: 'blue' },
        { targetStatus: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'in_transit':
      return [
        { targetStatus: 'out_for_delivery', label: 'Out for Delivery', tone: 'blue' },
        { targetStatus: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'out_for_delivery':
      return [
        { targetStatus: 'delivered', label: 'Mark as Delivered', tone: 'emerald' },
      ];
    case 'delivered':
      return [
        { targetStatus: 'returned', label: 'Mark Return Requested', tone: 'amber' },
      ];
    case 'returned':
      return [
        { targetStatus: 'refunded', label: 'Issue Refund', tone: 'rose' },
      ];
    default:
      return [];
  }
}

export default function OrderDetailsPage(): JSX.Element {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const { token, currentUser, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isAssignDeliveryOpen, setIsAssignDeliveryOpen] = useState(false);

  const fetchOrder = useCallback(async (): Promise<void> => {
    if (!token || !id) {
      if (!authLoading) {
        setLoading(false);
      }
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await orderService.getOrderById({ token, order_id: id });
      const rawOrder = (response as { data?: { order?: RawOrder } }).data?.order;
      setOrder(rawOrder ? normalizeOrder(rawOrder) : null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Failed to load order details';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [authLoading, id, token]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const handleStatusChange = useCallback(
    async (nextStatus: OrderStatus): Promise<void> => {
      if (!token || !id || !order) return;

      const previousStatus = order.status;
      setStatusSaving(true);
      setOrder((currentOrder) => (currentOrder ? { ...currentOrder, status: nextStatus } : currentOrder));

      try {
        await orderService.updateOrderStatus({ token, order_id: id, status: nextStatus });
        await fetchOrder();
        toast.success('Order status updated');
      } catch (requestError) {
        const message = requestError instanceof Error ? requestError.message : 'Failed to update order status';
        setOrder((currentOrder) => (currentOrder ? { ...currentOrder, status: previousStatus } : currentOrder));
        toast.error(message);
      } finally {
        setStatusSaving(false);
      }
    },
    [fetchOrder, id, order, token]
  );

  const statusMeta = useMemo(() => (order ? STATUS_META[order.status] : null), [order]);
  const paymentMeta = useMemo(() => (order ? PAYMENT_META[order.paymentStatus.toLowerCase()] ?? PAYMENT_META.pending : null), [order]);
  const deliveryMeta = useMemo(() => (order ? DELIVERY_META[order.deliveryStatus.toLowerCase()] ?? DELIVERY_META.waiting_pickup : null), [order]);
  const settlementMeta = useMemo(() => {
    if (!order) return null;

    const normalized = order.settlementStatus.toLowerCase();
    if (normalized === 'completed') return { label: 'Settlement completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' };
    if (normalized === 'processing') return { label: 'Settlement processing', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' };
    if (normalized === 'pending') return { label: 'Settlement pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' };
    return { label: order.settlementStatus.replace(/_/g, ' '), className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' };
  }, [order]);
  const shippingAddress = order?.address;
  const billingAddress = order?.billingAddress ?? order?.address;
  const currency = order?.items[0]?.currency ?? order?.currency ?? 'INR';
  const subtotal = order?.subtotalAmount ?? order?.items.reduce((sum, item) => sum + item.totalPrice, 0) ?? 0;
  const tax = order?.taxAmount ?? 0;
  const shipping = order?.shippingFee ?? 0;
  const platformFee = order?.platformFee ?? 0;
  const codCharges = order?.codCharges ?? 0;
  const total = order?.totalAmount ?? subtotal + shipping + tax;
  const settlementAmount = order?.settlementAmount ?? Math.max(0, total - platformFee - codCharges);
  const expectedDeliveryLabel = order?.expectedDeliveryAt ? formatDateTime(order.expectedDeliveryAt) : '—';
  const allowedStatusActions = useMemo(() => {
    if (!order) return [];
    return getSellerAllowedActions(order.status).map((action) => ({
      label: action.label,
      tone: action.tone,
      onClick: () => void handleStatusChange(action.targetStatus),
    }));
  }, [handleStatusChange, order]);

  const quickActions = useMemo(() => {
    if (!order) return [];
    return [
      ...allowedStatusActions,
      { label: 'Assign Delivery Agent', tone: 'violet' as const, onClick: () => setIsAssignDeliveryOpen(true) },
      { label: 'Print invoice', tone: 'neutral' as const, onClick: () => setIsInvoiceOpen(true) },
      { label: 'Print shipping label', tone: 'neutral' as const, onClick: () => toast.info('Shipping label PDF pipeline is ready to connect.') },
      {
        label: 'Contact buyer',
        tone: 'blue' as const,
        onClick: () => {
          if (order.buyerPhone && order.buyerPhone !== '—') {
            window.open(`tel:${order.buyerPhone}`, '_self');
            return;
          }

          toast.info('Buyer contact information is not available in this order payload.');
        },
      },
    ];
  }, [allowedStatusActions, order]);

  const orderActivity = useMemo(() => {
    if (!order) return [];
    if (Array.isArray(order.events) && order.events.length > 0) {
      return [...order.events]
        .sort((a, b) => new Date(a.created_at || a.timestamp || 0).getTime() - new Date(b.created_at || b.timestamp || 0).getTime())
        .map((evt: any) => {
          const st = evt.status || evt.newStatus || evt.new_status;
          const tone =
            st === 'delivered' ? ('emerald' as const) :
            st === 'cancelled' ? ('rose' as const) :
            st === 'packed' ? ('violet' as const) : ('blue' as const);
          const actor = evt.actor_type || evt.actorType || 'system';
          return {
            label: evt.message || `Status updated to ${st || 'active'}`,
            value: `${formatDateTime(evt.created_at || evt.timestamp || evt.createdAt)} • by ${actor}`,
            tone,
          };
        });
    }

    return [
      { label: 'Order placed', value: order.orderPlacedAt ? formatDateTime(order.orderPlacedAt) : formatDateTime(order.createdAt), tone: 'blue' as const },
      ...(order.sellerConfirmedAt ? [{ label: 'Seller confirmed', value: formatDateTime(order.sellerConfirmedAt), tone: 'emerald' as const }] : []),
      ...(order.packedAt ? [{ label: 'Packed', value: formatDateTime(order.packedAt), tone: 'violet' as const }] : []),
      ...(order.pickupRequestedAt ? [{ label: 'Pickup requested', value: formatDateTime(order.pickupRequestedAt), tone: 'blue' as const }] : []),
      ...(order.shippedAt ? [{ label: 'Shipped', value: formatDateTime(order.shippedAt), tone: 'blue' as const }] : []),
      ...(order.deliveredAt ? [{ label: 'Delivered', value: formatDateTime(order.deliveredAt), tone: 'emerald' as const }] : []),
      ...(order.returnRequestedAt ? [{ label: 'Return requested', value: formatDateTime(order.returnRequestedAt), tone: 'amber' as const }] : []),
      ...(order.refundProcessedAt ? [{ label: 'Refund processed', value: formatDateTime(order.refundProcessedAt), tone: 'rose' as const }] : []),
    ];
  }, [order]);

  const documentActions = order
    ? [
        { label: 'Invoice', description: `Invoice ${order.invoiceId || 'Standard PDF'}`, tone: 'blue' as const, onClick: () => setIsInvoiceOpen(true) },
        { label: 'Shipping label', description: `Tracking ${order.trackingId}`, tone: 'violet' as const, onClick: () => toast.info('Shipping label generation is scaffolded for the backend PDF service.') },
        { label: 'Packaging slip', description: 'Warehouse picking sheet and box label', tone: 'emerald' as const, onClick: () => toast.info('Packaging slip generation is scaffolded for the backend PDF service.') },
        { label: 'Combined PDF export', description: 'Single operational export bundle', tone: 'neutral' as const, onClick: () => toast.info('Combined PDF export is scaffolded for the backend PDF service.') },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <Helmet>
        <title>{order ? `Order Details #${order.orderNumber || order.id.slice(-8).toUpperCase()}` : 'Order Details'} | OpenedTrade Seller Operations</title>
        <meta name="description" content="View comprehensive order details including customer details, logistics parameters, shipping address, invoice documents, return workflow, and settlement summary." />
      </Helmet>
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
                  <Link href="/seller/orders" className="hover:text-blue-700 transition-colors">Orders</Link>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span aria-current="page" className="font-semibold text-slate-900">
                    {order ? (order.orderNumber || `Order #${order.id.slice(-8).toUpperCase()}`) : 'Order Details'}
                  </span>
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Back to orders"
                  onClick={() => router.push('/seller/orders')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <FiArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="flex flex-col">
                  <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                    {order ? (order.orderNumber || `Order #${order.id.slice(-8).toUpperCase()}`) : 'Order Details'}
                  </h1>
                  {order && (
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      ID: {order.id} {order.orderNumber && order.orderNumber !== order.id ? `• Reference: ${order.orderNumber}` : ''}
                    </p>
                  )}
                  <p className="mt-1 text-sm leading-6 text-slate-700 sm:text-base">Track fulfillment, payment, and customer context in a seller-first order workspace.</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchOrder()}
                disabled={loading}
                className="gap-2 rounded-xl bg-white/90"
              >
                <FiRefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh
              </Button>
            </div>
            {order && (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta?.className ?? ''}`}>{statusMeta?.label ?? 'Pending'}</span>
                {paymentMeta && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${paymentMeta.className}`}>{paymentMeta.label}</span>}
                {deliveryMeta && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${deliveryMeta.className}`}>{deliveryMeta.label}</span>}
                {settlementMeta && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${settlementMeta.className}`}>{settlementMeta.label}</span>}
                <span className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 backdrop-blur">Updated {formatDateTime(order.updatedAt || order.createdAt)}</span>
              </div>
            )}
            {order && (
              <div className="flex flex-wrap gap-2 pt-2">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    disabled={statusSaving && action.label !== 'Print invoice' && action.label !== 'Print shipping label' && action.label !== 'Download PDF'}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                      action.tone === 'rose'
                        ? 'bg-rose-500 text-white hover:bg-rose-600'
                        : action.tone === 'amber'
                        ? 'bg-amber-500 text-white hover:bg-amber-600'
                        : action.tone === 'emerald'
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : action.tone === 'violet'
                        ? 'bg-violet-500 text-white hover:bg-violet-600'
                        : action.tone === 'blue'
                        ? 'bg-blue-500 text-white hover:bg-blue-600'
                        : 'bg-slate-950 text-white hover:bg-slate-800'
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {order && (
            <div className="rounded-3xl border border-white/20 bg-white/80 p-4 shadow-md backdrop-blur lg:min-w-[320px]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500 text-white shadow-md shadow-blue-500/20">
                  <FiRefreshCw className={statusSaving ? 'h-5 w-5 animate-spin' : 'h-5 w-5'} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Status control</p>
                  <p className="text-sm font-medium text-slate-700">Update order lifecycle</p>
                </div>
              </div>
              <select
                className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                value={order.status}
                disabled={getSellerAllowedActions(order.status).length === 0 || statusSaving}
                onChange={(event) => void handleStatusChange(event.target.value as OrderStatus)}
              >
                <option value={order.status}>{STATUS_META[order.status]?.label ?? order.status} (Current)</option>
                {getSellerAllowedActions(order.status).map((action) => (
                  <option key={action.targetStatus} value={action.targetStatus}>
                    → {action.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center text-indigo-600 animate-pulse bg-white rounded-3xl border border-slate-200 shadow-sm">
          Loading order details...
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500 mb-4 text-3xl">⚠️</div>
          <h2 className="text-xl font-bold text-slate-900">Failed to load order</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => void fetchOrder()}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <FiRefreshCw className="h-4 w-4" /> Try Again
          </button>
        </div>
      ) : !order ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-400 mb-4 text-3xl">📦</div>
          <h2 className="text-xl font-bold text-slate-900">Order not found</h2>
          <p className="mt-2 text-sm text-slate-500">The order with ID "{id}" could not be found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Fulfillment</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">Order timeline and shipping progress</h2>
              </div>
              <div className="rounded-2xl bg-blue-50 px-4 py-2 text-right shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Total</p>
                <p className="text-lg font-semibold text-blue-900">{formatCurrency(total, currency)}</p>
              </div>
            </div>
            <div className="p-6">
              <Timeline status={order.status} />
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Created</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Shipped at</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{order.shippedAt ? formatDateTime(order.shippedAt) : 'Not shipped yet'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Expected delivery</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{expectedDeliveryLabel}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Courier</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{order.shippingProvider}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiPackage className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Items</p>
                <h2 className="text-lg font-semibold text-slate-950">Purchased products</h2>
              </div>
            </div>
            {order.items.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
              </ul>
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">No item details were returned for this order.</div>
            )}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <LogisticsInfoCard
              title="Packaging & logistics"
              subtitle="Logistics"
              items={[
                { label: 'Package weight', value: order.packageWeight },
                { label: 'Package dimensions', value: order.packageDimensions },
                { label: 'Packaging type', value: order.packagingType },
                { label: 'Warehouse location', value: order.warehouseLocation },
                { label: 'Fragile', value: order.fragile },
                { label: 'Pickup ready', value: order.pickupReady },
              ]}
              footer="Courier, warehouse, and pickup automation can be wired here without changing the page layout."
            />

            <ShippingStatusCard
              title="Shipping & tracking"
              subtitle="Courier"
              status={{ label: deliveryMeta?.label ?? 'Waiting pickup', tone: 'blue' }}
              items={[
                { label: 'Tracking ID', value: order.trackingId },
                { label: 'Tracking number', value: order.trackingNumber },
                { label: 'Courier partner', value: order.shippingProvider },
                { label: 'Delivery status', value: order.deliveryStatus.replace(/_/g, ' ') },
                { label: 'Shipped at', value: order.shippedAt ? formatDateTime(order.shippedAt) : 'Not shipped yet' },
                { label: 'Expected delivery', value: expectedDeliveryLabel },
              ]}
            />
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <FiCreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Payment</p>
                <h2 className="text-lg font-semibold text-slate-950">Invoice, payment, and settlement</h2>
              </div>
            </div>
            <div className="p-6">
              <PaymentSummaryCard
                title="Settlement summary"
                subtitle="Payment"
                totalLabel={settlementMeta?.label ?? 'Settlement pending'}
                totalValue={formatCurrency(settlementAmount, currency)}
                settlementLabel="Breakdown from seller perspective"
                rows={[
                  { label: 'Subtotal', value: formatCurrency(subtotal, currency) },
                  { label: 'Tax', value: formatCurrency(tax, currency) },
                  { label: 'Shipping fee', value: formatCurrency(shipping, currency) },
                  { label: 'Platform fee', value: formatCurrency(platformFee, currency) },
                  { label: 'COD charges', value: formatCurrency(codCharges, currency) },
                  { label: 'Order total', value: formatCurrency(total, currency) },
                ]}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiFileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Invoice & documents</p>
                <h2 className="text-lg font-semibold text-slate-950">Printable marketplace documents</h2>
              </div>
            </div>
            <div className="mt-5">
              <InvoicePanel
                title="Document pipeline"
                subtitle="Printing"
                documents={documentActions}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 shadow-sm">
                <FiXCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Returns</p>
                <h2 className="text-lg font-semibold text-slate-950">Return and refund workflow</h2>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Return status</p>
                <p className="mt-3 text-sm font-semibold text-slate-950">{order.returnStatus.replace(/_/g, ' ')}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Refund status</p>
                <p className="mt-3 text-sm font-semibold text-slate-950">{order.refundStatus.replace(/_/g, ' ')}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Return requested</p>
                <p className="mt-3 text-sm font-semibold text-slate-950">{order.returnRequestedAt ? formatDateTime(order.returnRequestedAt) : '—'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Refund processed</p>
                <p className="mt-3 text-sm font-semibold text-slate-950">{order.refundProcessedAt ? formatDateTime(order.refundProcessedAt) : '—'}</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
                <FiFileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Internal notes</p>
                <h2 className="text-lg font-semibold text-slate-950">Seller notes and operational context</h2>
              </div>
            </div>
            <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              {order.sellerNotes ? (
                <p className="whitespace-pre-line text-sm leading-7 text-slate-700">{order.sellerNotes}</p>
              ) : (
                <p className="flex min-h-[120px] items-center justify-center text-sm italic text-slate-500">No internal notes recorded for this order.</p>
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
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Customer</p>
                <h2 className="text-lg font-semibold text-slate-950">Buyer details</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Buyer name" value={order.buyerName} />
              <DetailItem label="Buyer ID" value={order.buyer_id || '—'} />
              <DetailItem label="Buyer email" value={order.buyerEmail} />
              <DetailItem label="Buyer phone" value={order.buyerPhone} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <FiCreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Payment</p>
                <h2 className="text-lg font-semibold text-slate-950">Payment and settlement</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Payment method" value={paymentLabel(order.paymentMethod)} />
              <DetailItem label="Payment status" value={order.paymentStatus.replace(/_/g, ' ')} />
              <DetailItem label="Settlement status" value={settlementMeta?.label ?? order.settlementStatus.replace(/_/g, ' ')} />
              <DetailItem label="Settlement amount" value={formatCurrency(settlementAmount, currency)} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <FiMapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Address</p>
                <h2 className="text-lg font-semibold text-slate-950">Shipping and billing</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Shipping address ID" value={order.shippingAddressId || '—'} />
              <DetailItem label="Shipping address" value={shippingAddress ? [shippingAddress.line1, shippingAddress.city, shippingAddress.state].filter(Boolean).join(', ') : '—'} />
              <DetailItem label="Billing address" value={billingAddress ? [billingAddress.line1, billingAddress.city, billingAddress.state].filter(Boolean).join(', ') : '—'} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-900/10 bg-slate-950 p-6 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                <FiMapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Address</p>
                <h2 className="text-lg font-semibold">Delivery destination</h2>
              </div>
            </div>

            <div className="mt-5 rounded-3xl border border-white/10 bg-white/5 p-4">
              {shippingAddress ? (
                <div className="space-y-3 text-sm text-slate-200">
                  <p className="font-medium text-white">{shippingAddress.fullName}</p>
                  <p>{shippingAddress.line1}</p>
                  <p>{[shippingAddress.city, shippingAddress.state, shippingAddress.pincode].filter(Boolean).join(', ')}</p>
                  <p>{shippingAddress.country}</p>
                  <p className="pt-2 text-xs text-white/60">Phone: {shippingAddress.phone}</p>
                </div>
              ) : (
                <div className="space-y-3 text-sm text-slate-200">
                  <p className="text-slate-300">No structured address was returned by the API.</p>
                  <p className="text-xs text-white/60">Reference: {order.shippingAddressId}</p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <ActivityTimelineCard title="Operational activity" subtitle="Timeline" entries={orderActivity} />
          </section>
        </aside>
      </div>
      )}

      {isInvoiceOpen && order && (
        <OrderInvoiceModal
          order={order}
          currentUser={currentUser}
          onClose={() => setIsInvoiceOpen(false)}
        />
      )}

      {order && (
        <AssignDeliveryAgentModal
          isOpen={isAssignDeliveryOpen}
          onClose={() => setIsAssignDeliveryOpen(false)}
          token={token || ''}
          defaultOrderId={order.id}
          onSuccess={() => void fetchOrder()}
        />
      )}
    </div>
  );
}
