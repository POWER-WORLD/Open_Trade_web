import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft as FiArrowLeft,
  Calendar as FiCalendar,
  CheckCircle as FiCheckCircle,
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

import { orderService } from '../../services/orderService';
import { useAuth } from '../../contexts/AuthContext';

type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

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
  orderItemId?: string | number;
  product_id?: string | number;
  productId?: string | number;
  title?: string;
  thumbnail?: string;
  quantity?: number | string;
  price?: number | string;
  total_price?: number | string;
  totalPrice?: number | string;
  currency?: string;
  itemType?: string;
  item_type?: string;
};

type RawOrder = {
  order_id?: string | number;
  orderId?: string | number;
  buyer_id?: string | number;
  buyerId?: string | number;
  buyer_name?: string;
  buyerName?: string;
  total_amount?: number | string;
  totalAmount?: number | string;
  status?: string;
  payment_method?: string;
  paymentMethod?: string;
  payment_status?: string;
  paymentStatus?: string;
  delivery_status?: string;
  deliveryStatus?: string;
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  shipping_address_id?: string | number | null;
  shippingAddressId?: string | number | null;
  shipping_provider?: string;
  shippingProvider?: string;
  tracking_number?: string;
  trackingNumber?: string;
  shipped_at?: string;
  shippedAt?: string;
  seller_notes?: string;
  sellerNotes?: string;
  notes?: string;
  address?: Partial<OrderAddress> & Record<string, unknown>;
  items?: RawOrderItem[];
};

type OrderItem = {
  id: string;
  productId: string;
  title: string;
  quantity: number;
  price: number;
  totalPrice: number;
  thumbnail?: string;
  currency: string;
  itemType: string;
};

type Order = {
  id: string;
  buyerId: string;
  buyerName: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryStatus: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  shippingAddressId: string;
  shippingProvider: string;
  trackingNumber: string;
  shippedAt: string;
  sellerNotes: string;
  address: OrderAddress | null;
  items: OrderItem[];
};

const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const ORDER_FLOW: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

const STATUS_META: Record<OrderStatus, { label: string; className: string; icon: React.ReactNode }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', icon: <FiClock className="h-4 w-4" /> },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200', icon: <FiCheckCircle className="h-4 w-4" /> },
  shipped: { label: 'Shipped', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200', icon: <FiTruck className="h-4 w-4" /> },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', icon: <FiCheckCircle className="h-4 w-4" /> },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', icon: <FiXCircle className="h-4 w-4" /> },
};

const PAYMENT_META: Record<string, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  pending: { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  refunded: { label: 'Refunded', className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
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

function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function paymentLabel(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'card') return 'Credit / Debit Card';
  if (normalized === 'upi') return 'UPI';
  if (normalized === 'net_banking') return 'Net Banking';
  if (normalized === 'wallet') return 'Wallet';
  if (normalized === 'cod') return 'Cash on Delivery';
  return value.replace(/_/g, ' ') || '—';
}

function normalizeAddress(address: RawOrder['address']): OrderAddress | null {
  if (!address || typeof address !== 'object') return null;

  return {
    fullName: asString(address.full_name ?? address.fullName ?? address.name, '—'),
    phone: asString(address.phone ?? address.phoneNumber, '—'),
    line1: asString(address.address_line ?? address.addressLine1 ?? address.line1, '—'),
    city: asString(address.city, '—'),
    state: asString(address.state, '—'),
    pincode: asString(address.pincode, '—'),
    country: asString(address.country, '—'),
  };
}

function normalizeOrder(order: RawOrder): Order {
  const rawItems = Array.isArray(order.items) ? order.items : [];

  return {
    id: asString(order.order_id ?? order.orderId, ''),
    buyerId: asString(order.buyer_id ?? order.buyerId),
    buyerName: asString(order.buyer_name ?? order.buyerName, 'Anonymous buyer'),
    status: normalizeStatus(order.status),
    paymentMethod: asString(order.payment_method ?? order.paymentMethod, 'cod'),
    paymentStatus: asString(order.payment_status ?? order.paymentStatus, 'pending'),
    deliveryStatus: asString(order.delivery_status ?? order.deliveryStatus, 'pending'),
    totalAmount: asNumber(order.total_amount ?? order.totalAmount),
    createdAt: asString(order.created_at ?? order.createdAt, ''),
    updatedAt: asString(order.updated_at ?? order.updatedAt, ''),
    shippingAddressId: asString(order.shipping_address_id ?? order.shippingAddressId),
    shippingProvider: asString(order.shipping_provider ?? order.shippingProvider, '—'),
    trackingNumber: asString(order.tracking_number ?? order.trackingNumber, '—'),
    shippedAt: asString(order.shipped_at ?? order.shippedAt, ''),
    sellerNotes: asString(order.seller_notes ?? order.sellerNotes ?? order.notes, ''),
    address: normalizeAddress(order.address),
    items: rawItems.map((item) => ({
      id: asString(item.order_item_id ?? item.orderItemId ?? item.product_id ?? item.productId),
      productId: asString(item.product_id ?? item.productId),
      title: asString(item.title, 'Untitled item'),
      quantity: asNumber(item.quantity, 1),
      price: asNumber(item.price),
      totalPrice: asNumber(item.total_price ?? item.totalPrice),
      thumbnail: typeof item.thumbnail === 'string' ? item.thumbnail : undefined,
      currency: asString(item.currency, 'USD'),
      itemType: asString(item.itemType ?? item.item_type, 'product'),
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
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
        <FiXCircle className="h-4 w-4" />
        Order cancelled
      </div>
    );
  }

  const currentIndex = ORDER_FLOW.indexOf(status);

  return (
    <div className="grid grid-cols-4 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      {ORDER_FLOW.map((step, index) => {
        const done = index <= currentIndex;
        const active = index === currentIndex;
        const meta = STATUS_META[step];

        return (
          <div key={step} className="flex flex-col items-center gap-2 text-center">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full border text-white transition ${
                done ? (active ? 'border-slate-950 bg-slate-950' : 'border-emerald-500 bg-emerald-500') : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              {done && !active ? <FiCheckCircle className="h-4 w-4" /> : meta.icon}
            </div>
            <div>
              <p className={`text-xs font-semibold ${done ? 'text-slate-900' : 'text-slate-400'}`}>{meta.label}</p>
              <p className="text-[11px] text-slate-500">{index === 0 ? 'Placed' : index === 1 ? 'Processing' : index === 2 ? 'Moving' : 'Done'}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ItemRow({ item }: { item: OrderItem }): JSX.Element {
  return (
    <li className="flex items-start gap-4 p-5 transition hover:bg-slate-50/80">
      <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        {item.thumbnail ? (
          <img src={item.thumbnail} alt={item.title} className="h-full w-full object-cover" />
        ) : (
          <FiPackage className="h-6 w-6 text-slate-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-950">{item.title}</p>
        <p className="mt-1 text-xs text-slate-500">Product ID: {item.productId}</p>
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

export default function OrderDetailsPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  const fetchOrder = useCallback(async (): Promise<void> => {
    if (!token || !id) return;

    try {
      setLoading(true);
      setError('');
      const response = await orderService.getOrderById({ token, orderId: id });
      const rawOrder = (response as { data?: { order?: RawOrder } }).data?.order;
      setOrder(rawOrder ? normalizeOrder(rawOrder) : null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Failed to load order details';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [id, token]);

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
        await orderService.updateOrderStatus({ token, orderId: id, status: nextStatus });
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
  const shippingAddress = order?.address;

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-indigo-600 animate-pulse">Loading order details...</div>;
  }

  if (error) {
    return <div className="m-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-sm">Error: {error}</div>;
  }

  if (!order) {
    return <div className="m-6 rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500 shadow-sm">Order not found.</div>;
  }

  const currency = order.items[0]?.currency ?? 'USD';
  const subtotal = order.items.reduce((sum, item) => sum + item.totalPrice, 0);
  const shipping = 0;
  const tax = 0;
  const total = order.totalAmount || subtotal + shipping + tax;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 p-4 sm:p-6 lg:p-8">
      <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
        <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
              <FiCalendar className="h-3.5 w-3.5" />
              Order operations overview
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/seller/orders')}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
              >
                <FiArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Order #{order.id.slice(-8).toUpperCase()}</h1>
                <p className="mt-1 text-sm leading-6 text-slate-700 sm:text-base">Track fulfillment, payment, and customer context in a seller-first order workspace.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta?.className ?? ''}`}>{statusMeta?.label ?? 'Pending'}</span>
              {paymentMeta && <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${paymentMeta.className}`}>{paymentMeta.label}</span>}
              <span className="inline-flex rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-600 backdrop-blur">Updated {formatDateTime(order.updatedAt || order.createdAt)}</span>
            </div>
          </div>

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
              className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              value={order.status}
              disabled={order.status === 'delivered' || order.status === 'cancelled' || statusSaving}
              onChange={(event) => void handleStatusChange(event.target.value as OrderStatus)}
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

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
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Created</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Shipped at</p>
                  <p className="mt-3 text-sm font-semibold text-slate-950">{order.shippedAt ? formatDateTime(order.shippedAt) : 'Not shipped yet'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Delivery status</p>
                  <p className="mt-3 text-sm font-semibold capitalize text-slate-950">{order.deliveryStatus}</p>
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
              <DetailItem label="Buyer ID" value={order.buyerId || '—'} />
              <DetailItem label="Shipping address ID" value={order.shippingAddressId || '—'} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <FiCreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Payment</p>
                <h2 className="text-lg font-semibold text-slate-950">Settlement summary</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Payment method" value={paymentLabel(order.paymentMethod)} />
              <DetailItem label="Payment status" value={asString(order.paymentStatus, 'pending')} />
              <DetailItem label="Delivery status" value={asString(order.deliveryStatus, 'pending')} />
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <FiTruck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Shipping</p>
                <h2 className="text-lg font-semibold text-slate-950">Carrier and tracking</h2>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <DetailItem label="Carrier" value={order.shippingProvider} />
              <DetailItem label="Tracking number" value={order.trackingNumber} />
              <DetailItem label="Last updated" value={formatDateTime(order.updatedAt || order.createdAt)} />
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
        </aside>
      </div>
    </div>
  );
}
