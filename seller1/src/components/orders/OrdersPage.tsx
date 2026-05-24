'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  LayoutGrid,
  RefreshCw,
  Search,
  Settings,
  Users,
  XCircle
} from 'lucide-react';

import { useAuth } from '@/contexts/AuthContext';
import { orderService } from '@/services/orderService';

type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
type OrderFilterStatus = OrderStatus | 'all';

interface RawOrderItem {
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
}

interface RawOrder {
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
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  address?: Record<string, unknown>;
  items?: RawOrderItem[];
}

interface OrderItem {
  id: string;
  productId: string;
  title: string;
  quantity: number;
  price: number;
  totalPrice: number;
  thumbnail?: string;
  currency?: string;
}

interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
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
  shippedOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
}

interface FiltersState {
  status: OrderFilterStatus;
  search: string;
}

const STATUS_FILTERS: OrderFilterStatus[] = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const PAGE_SIZE = 20;

const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  shipped: { label: 'Shipped', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' }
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

function buyerNameFrom(order: RawOrder): string {
  const address = order.address;
  const addressName = address && typeof address === 'object' ? asString((address as Record<string, unknown>).full_name, '') : '';
  return asString(order.buyer_name ?? order.buyerName ?? addressName, 'Anonymous buyer');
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
      minute: '2-digit'
    });
}

function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function normalizeOrder(order: RawOrder): Order {
  const rawItems = Array.isArray(order.items) ? order.items : [];

  return {
    id: asString(order.order_id ?? order.orderId),
    buyerId: asString(order.buyer_id ?? order.buyerId),
    buyerName: buyerNameFrom(order),
    status: normalizeOrderStatus(order.status),
    paymentMethod: asString(order.payment_method ?? order.paymentMethod, 'cod'),
    paymentStatus: asString(order.payment_status ?? order.paymentStatus, 'pending'),
    totalAmount: asNumber(order.total_amount ?? order.totalAmount),
    createdAt: asString(order.created_at ?? order.createdAt),
    updatedAt: asString(order.updated_at ?? order.updatedAt),
    address: order.address && typeof order.address === 'object' ? order.address : null,
    items: rawItems.map((item) => ({
      id: asString(item.order_item_id ?? item.orderItemId ?? item.product_id ?? item.productId),
      productId: asString(item.product_id ?? item.productId),
      title: asString(item.title, 'Untitled item'),
      quantity: asNumber(item.quantity),
      price: asNumber(item.price),
      totalPrice: asNumber(item.total_price ?? item.totalPrice),
      thumbnail: typeof item.thumbnail === 'string' ? item.thumbnail : undefined,
      currency: typeof item.currency === 'string' ? item.currency : undefined
    }))
  };
}

function normalizeResponse(response: ApiResponse): { orders: Order[]; pagination: Pagination; stats: Stats } {
  const rawOrders = response.data?.orders ?? response.data?.items ?? response.orders ?? response.items ?? [];
  const orders = Array.isArray(rawOrders) ? rawOrders.map(normalizeOrder) : [];
  const stats = response.data?.stats ?? response.stats ?? {};
  const totalOrdersFallback = orders.length;
  const totalRevenueFallback = orders.reduce((sum, order) => sum + order.totalAmount, 0);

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
      pendingOrders: asNumber(stats.pending_count, orders.filter((order) => order.status === 'pending').length),
      shippedOrders: orders.filter((order) => order.status === 'shipped').length,
      deliveredOrders: asNumber(stats.completed_count, orders.filter((order) => order.status === 'delivered').length),
      totalRevenue: asNumber(stats.total_revenue, totalRevenueFallback)
    }
  };
}

function StatusBadge({ status }: { status: OrderStatus }): JSX.Element {
  const meta = STATUS_META[status];
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>{meta.label}</span>;
}

export default function OrdersPage(): JSX.Element {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    totalRevenue: 0
  });
  const [filters, setFilters] = useState<FiltersState>({ status: 'all', search: '' });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [mutatingOrderId, setMutatingOrderId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchOrders = useCallback(async (): Promise<void> => {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      const response = (await orderService.getOrders({
        token,
        page: pagination.page,
        limit: pagination.limit,
        status: filters.status,
        search: filters.search
      })) as ApiResponse;

      const normalized = normalizeResponse(response);
      setOrders(normalized.orders);
      setPagination(normalized.pagination);
      setStats(normalized.stats);
    } catch (orderError) {
      const message = getErrorMessage(orderError);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [filters.search, filters.status, pagination.limit, pagination.page, token]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleSearchSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      setFilters((currentFilters) => ({ ...currentFilters, search: searchInput.trim() }));
      setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
    },
    [searchInput]
  );

  const visibleOrders = useMemo(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus = filters.status === 'all' || order.status === filters.status;
      const matchesSearch =
        !normalizedSearch ||
        order.id.toLowerCase().includes(normalizedSearch) ||
        order.buyerId.toLowerCase().includes(normalizedSearch) ||
        order.buyerName.toLowerCase().includes(normalizedSearch) ||
        order.items.some(
          (item) => item.title.toLowerCase().includes(normalizedSearch) || item.productId.toLowerCase().includes(normalizedSearch)
        );

      return matchesStatus && matchesSearch;
    });
  }, [filters.search, filters.status, orders]);

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus): Promise<void> => {
      if (!token) return;

      const previousOrders = orders;
      setMutatingOrderId(orderId);
      setOrders((currentOrders) => currentOrders.map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order)));

      try {
        await orderService.updateOrderStatus({ token, orderId, status: nextStatus });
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

  if (error) {
    return <div className="m-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">Error: {error}</div>;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
        <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
              <Calendar className="h-3.5 w-3.5" />
              Sales operations overview
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Orders Dashboard</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
              Monitor order flow, update fulfillment state, and keep every transaction in sync with a modern seller workflow.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchOrders()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-blue-600"
          >
            <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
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
                placeholder="Search by order id, buyer, or product"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              />
            </div>

            <button type="submit" className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
              Search
            </button>
          </form>
          <div className="relative flex items-center">
            <Filter className="absolute left-3 z-10 h-4 w-4 text-slate-400" />
            <select
              title="Filter by status"
              value={filters.status}
              onChange={(event) => {
                setFilters((currentFilters) => ({ ...currentFilters, status: event.target.value as OrderFilterStatus }));
                setPagination((currentPagination) => ({ ...currentPagination, page: 1 }));
              }}
              className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:ring-2 focus:ring-violet-500"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2 text-slate-500">
              <LayoutGrid className="h-4 w-4" />
              <span>Orders</span>
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{stats.totalOrders}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2 text-slate-500">
              <Clock className="h-4 w-4" />
              <span>Pending</span>
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{stats.pendingOrders}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2 text-slate-500">
              <CheckCircle className="h-4 w-4" />
              <span>Shipped</span>
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{stats.shippedOrders}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/60 px-4 py-3 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2 text-slate-500">
              <XCircle className="h-4 w-4" />
              <span>Revenue</span>
            </div>
            <div className="mt-1 text-2xl font-semibold text-slate-900">{formatCurrency(stats.totalRevenue)}</div>
          </div>
        </div>

      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-300 border-t-slate-950" />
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
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Order</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Buyer</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Placed</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Amount</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleOrders.map((order) => {
                  const statusMeta = STATUS_META[order.status];
                  const currency = order.items[0]?.currency ?? 'USD';

                  return (
                    <tr key={order.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-4 align-top">
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-slate-900">#{order.id.slice(0, 10).toUpperCase()}</div>
                          <div className="text-xs text-slate-500">{order.items.length} item(s)</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-slate-900">{order.buyerName}</div>
                          <div className="text-xs text-slate-500">Buyer ID: {order.buyerId || '—'}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-top text-sm text-slate-600">{formatDateTime(order.createdAt)}</td>
                      <td className="px-6 py-4 align-top">
                        <div className="text-sm font-semibold text-slate-900">{formatCurrency(order.totalAmount, currency)}</div>
                        <div className="text-xs text-slate-500 capitalize">{order.paymentMethod.replace(/_/g, ' ')}</div>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 align-top">
                        <div className="flex flex-col items-end gap-3">
                          <select
                            value={order.status}
                            disabled={mutatingOrderId === order.id}
                            onChange={(event) => void updateOrderStatus(order.id, event.target.value as OrderStatus)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_META[status].label}
                              </option>
                            ))}
                          </select>
                          <Link
                            to={`/seller/orders/${order.id}`}
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                            View details
                          </Link>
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
          Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
          <span className="font-semibold text-slate-900">{pagination.totalPages}</span> • {pagination.total} orders total
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1 || loading}
            onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: Math.max(1, currentPagination.page - 1) }))}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages || loading}
            onClick={() => setPagination((currentPagination) => ({ ...currentPagination, page: currentPagination.page + 1 }))}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
