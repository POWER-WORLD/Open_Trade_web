import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '@/contexts/AuthContext';
import { orderService } from '@/services/orderService';

type RawOrderItem = {
  order_item_id?: string;
  orderItemId?: string;
  product_id?: string;
  productId?: string;
  title?: string;
  thumbnail?: string;
  quantity?: number;
  price?: number;
  total_price?: number;
  totalPrice?: number;
  currency?: string;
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
  created_at?: string;
  createdAt?: string;
  updated_at?: string;
  updatedAt?: string;
  address?: Record<string, unknown>;
  items?: RawOrderItem[];
};

type Order = {
  id: string;
  buyerId: string;
  buyerName: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  address: Record<string, unknown> | null;
  items: Array<{
    id: string;
    productId: string;
    title: string;
    quantity: number;
    price: number;
    totalPrice: number;
    thumbnail?: string;
    currency?: string;
  }>;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ApiResponse = {
  data?: {
    orders?: RawOrder[];
    items?: RawOrder[];
    pagination?: Partial<Pagination>;
    stats?: {
      total_orders?: number;
      total_revenue?: number | string;
      pending_count?: number;
      completed_count?: number;
    };
  };
  orders?: RawOrder[];
  items?: RawOrder[];
  pagination?: Partial<Pagination>;
  stats?: {
    total_orders?: number;
    total_revenue?: number | string;
    pending_count?: number;
    completed_count?: number;
  };
};

type Stats = {
  totalOrders: number;
  pendingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
};

const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
const STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
const PAGE_SIZE = 20;

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  confirmed: { label: 'Confirmed', className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  shipped: { label: 'Shipped', className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' },
  delivered: { label: 'Delivered', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
};

function asString(value: unknown, fallback = ''): string {
  return value === null || value === undefined ? fallback : String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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
        minute: '2-digit',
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
    status: asString(order.status, 'pending'),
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
      currency: typeof item.currency === 'string' ? item.currency : undefined,
    })),
  };
}

function normalizeResponse(response: ApiResponse): { orders: Order[]; pagination: Pagination; stats: Stats } {
  const rawOrders = response.data?.orders ?? response.data?.items ?? response.orders ?? response.items ?? [];
  const orders = Array.isArray(rawOrders) ? rawOrders.map(normalizeOrder) : [];
  const totalOrders = response.data?.stats?.total_orders ?? response.stats?.total_orders ?? orders.length;
  const totalRevenue = asNumber(response.data?.stats?.total_revenue ?? response.stats?.total_revenue, orders.reduce((sum, order) => sum + order.totalAmount, 0));
  const pendingOrders = response.data?.stats?.pending_count ?? response.stats?.pending_count ?? orders.filter((order) => order.status === 'pending').length;
  const deliveredOrders = response.data?.stats?.completed_count ?? response.stats?.completed_count ?? orders.filter((order) => order.status === 'delivered').length;
  const shippedOrders = orders.filter((order) => order.status === 'shipped').length;

  return {
    orders,
    pagination: {
      page: response.data?.pagination?.page ?? response.pagination?.page ?? 1,
      limit: response.data?.pagination?.limit ?? response.pagination?.limit ?? PAGE_SIZE,
      total: response.data?.pagination?.total ?? response.pagination?.total ?? orders.length,
      totalPages: response.data?.pagination?.totalPages ?? response.pagination?.totalPages ?? 1,
    },
    stats: {
      totalOrders,
      pendingOrders,
      shippedOrders,
      deliveredOrders,
      totalRevenue,
    },
  };
}

export default function OrdersPage(): JSX.Element {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    totalRevenue: 0,
  });
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [mutatingOrderId, setMutatingOrderId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchOrders = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      const response = (await orderService.getOrders({
        token,
        page: pagination.page,
        limit: pagination.limit,
        status: statusFilter,
        search: searchQuery,
      })) as ApiResponse;

      const normalized = normalizeResponse(response);
      setOrders(normalized.orders);
      setPagination(normalized.pagination);
      setStats(normalized.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, searchQuery, statusFilter, token]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const visibleOrders = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesSearch =
        !normalizedSearch ||
        order.id.toLowerCase().includes(normalizedSearch) ||
        order.buyerId.toLowerCase().includes(normalizedSearch) ||
        order.buyerName.toLowerCase().includes(normalizedSearch) ||
        order.items.some((item) => item.title.toLowerCase().includes(normalizedSearch) || item.productId.toLowerCase().includes(normalizedSearch));

      return matchesStatus && matchesSearch;
    });
  }, [orders, searchQuery, statusFilter]);

  const updateOrderStatus = useCallback(async (orderId: string, nextStatus: string) => {
    if (!token) return;

    const previousOrders = orders;
    setMutatingOrderId(orderId);
    setOrders((current) => current.map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order)));

    try {
      await orderService.updateOrderStatus({ token, orderId, status: nextStatus });
      await fetchOrders();
    } catch (err) {
      setOrders(previousOrders);
      setError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setMutatingOrderId(null);
    }
  }, [fetchOrders, orders, token]);

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-xl shadow-slate-950/10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Sales Management</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Orders Dashboard</h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Monitor order flow, update fulfillment state, and keep every transaction in sync with a modern seller workflow.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <div className="text-slate-400">Orders</div>
              <div className="mt-1 text-2xl font-semibold text-white">{stats.totalOrders}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <div className="text-slate-400">Pending</div>
              <div className="mt-1 text-2xl font-semibold text-white">{stats.pendingOrders}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <div className="text-slate-400">Shipped</div>
              <div className="mt-1 text-2xl font-semibold text-white">{stats.shippedOrders}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <div className="text-slate-400">Revenue</div>
              <div className="mt-1 text-2xl font-semibold text-white">{formatCurrency(stats.totalRevenue)}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <form
            className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              setSearchQuery(searchInput.trim());
              setPagination((current) => ({ ...current, page: 1 }));
            }}
          >
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by order id, buyer, or product"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPagination((current) => ({ ...current, page: 1 }));
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  statusFilter === status ? 'bg-slate-950 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status === 'all' ? 'All orders' : STATUS_META[status]?.label ?? status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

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
                  const statusMeta = STATUS_META[order.status] ?? STATUS_META.pending;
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
                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <div className="flex flex-col items-end gap-3">
                          <select
                            value={order.status}
                            disabled={mutatingOrderId === order.id}
                            onChange={(event) => void updateOrderStatus(order.id, event.target.value)}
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
                            className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                          >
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
            onClick={() => setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages || loading}
            onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </section>

  );
}