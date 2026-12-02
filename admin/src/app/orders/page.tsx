"use client";

import { useEffect, useMemo, useState } from 'react';
import { ShoppingCart, Search, RefreshCw, AlertCircle } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TableSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminFetchJson, buildAdminQueryUrl, extractPaginatedList } from '@/lib/adminClient';

interface OrderItem {
  order_item_id?: string;
  order_id?: string;
  product_id?: string;
  order_item_name?: string;
  order_item_quantity?: number;
  order_item_price?: number;
  order_item_total_amount?: number;
  order_item_thumbnail?: string;
  order_item_currency?: string;
}

interface OrderRecord {
  order_id?: string;
  buyer_id?: string;
  seller_id?: string;
  shop_id?: string;
  delivery_id?: string;
  order_status?: string;
  order_payment_status?: string;
  order_shipping_status?: string;
  order_total_amount?: number;
  order_payment_method?: string;
  order_created_at?: string;
  order_updated_at?: string;
  order_items?: OrderItem[];
}

const PAGE_SIZE = 25;

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [serverSummary, setServerSummary] = useState<{ totalRevenue?: number } | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadOrders = async () => {
      setIsLoading(true);
      setError('');
      try {
        const url = buildAdminQueryUrl('/api/admin/orders', {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          status: statusFilter !== 'all' ? statusFilter : undefined,
        });

        const payload = await adminFetchJson<unknown>(url, {
          signal: controller.signal,
          bypassCache: reloadToken > 0,
        });

        if (controller.signal.aborted) return;

        const parsed = extractPaginatedList<OrderRecord>(
          payload,
          ['orders', 'items'],
          page,
          PAGE_SIZE
        );

        setOrders(parsed.items);
        setTotalItems(parsed.total);
        setTotalPages(parsed.totalPages);
        setIsServerPaginated(parsed.isPaginated);
        setServerSummary((parsed.summary as { totalRevenue?: number } | undefined) ?? null);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setOrders([]);
        setTotalItems(0);
        setTotalPages(1);
        setServerSummary(null);
        setError(err instanceof Error ? err.message : 'Unable to load orders.');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    void loadOrders();
    return () => controller.abort();
  }, [page, debouncedSearch, statusFilter, reloadToken]);

  const filteredOrders = useMemo(() => {
    if (isServerPaginated) {
      return orders;
    }

    let result = orders;
    if (statusFilter !== 'all') {
      result = result.filter((o) => {
        const status = (o.order_status || '').toLowerCase();
        return status === statusFilter.toLowerCase();
      });
    }
    const query = debouncedSearch.trim().toLowerCase();
    if (query) {
      result = result.filter((o) => {
        const id = (o.order_id || '').toLowerCase();
        const buyer = (o.buyer_id || '').toLowerCase();
        const seller = (o.seller_id || '').toLowerCase();
        const status = (o.order_status || '').toLowerCase();
        return id.includes(query) || buyer.includes(query) || seller.includes(query) || status.includes(query);
      });
    }
    return result;
  }, [orders, isServerPaginated, statusFilter, debouncedSearch]);

  const visibleOrders = useMemo(() => {
    if (isServerPaginated) {
      return filteredOrders;
    }
    const start = (page - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, isServerPaginated, page]);

  const effectiveTotalItems = isServerPaginated ? totalItems : filteredOrders.length;
  const effectiveTotalPages = isServerPaginated
    ? totalPages
    : Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  const totalRevenue = useMemo(() => {
    if (typeof serverSummary?.totalRevenue === 'number') {
      return serverSummary.totalRevenue;
    }
    return orders.reduce((sum, o) => sum + (Number(o.order_total_amount) || 0), 0);
  }, [orders, serverSummary]);

  const getStatusBadgeClass = (status?: string) => {
    const s = status?.toLowerCase() || '';
    if (s === 'delivered') {
      return 'border-zinc-900 bg-zinc-900 text-white';
    }
    if (s === 'cancelled') {
      return 'border-zinc-200 bg-zinc-50 text-zinc-500';
    }
    return 'border-zinc-200 bg-zinc-100 text-zinc-900 font-medium';
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumbs={[{ label: 'Orders' }]}
        icon={ShoppingCart}
        title="Orders Management"
        subtitle="Monitor and manage all marketplace product orders across sellers and buyers."
        badge={
          <span className="rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
            {effectiveTotalItems.toLocaleString()} total
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order ID, buyer, seller..."
                className="w-full sm:w-64 rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-xs transition-all focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setReloadToken((prev) => prev + 1)}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Orders</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{effectiveTotalItems.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Gross Volume</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Page Count</p>
          <h3 className="text-2xl font-bold text-zinc-900 mt-1">{visibleOrders.length.toLocaleString()}</h3>
        </div>
        <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status Filter</p>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-full bg-white border border-zinc-200 rounded-lg py-1.5 px-2.5 text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-900">
          <AlertCircle className="h-4 w-4 text-zinc-900 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {isLoading ? (
        <TableSkeleton columns={6} rows={6} />
      ) : visibleOrders.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm whitespace-nowrap sm:whitespace-normal">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/75 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Order ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Buyer ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Seller ID</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Amount</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Status</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {visibleOrders.map((order) => {
                  const order_id = order.order_id || 'n/a';
                  const buyer_id = order.buyer_id || 'N/A';
                  const seller_id = order.seller_id || 'N/A';
                  const amount = Number(order.order_total_amount || 0);
                  const status = order.order_status || 'Pending';
                  const dateStr = order.order_created_at;

                  return (
                    <tr key={order_id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="px-4 sm:px-6 py-3 sm:py-4 font-mono font-medium text-zinc-900">{order_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-700">{buyer_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-700">{seller_id}</td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 font-semibold text-zinc-900">
                        ${amount.toFixed(2)}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] sm:text-xs uppercase tracking-wider font-semibold ${getStatusBadgeClass(status)}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-zinc-500 text-xs">
                        {dateStr ? new Date(dateStr).toLocaleString() : 'N/A'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            totalPages={effectiveTotalPages}
            totalItems={effectiveTotalItems}
            pageSize={PAGE_SIZE}
            currentCount={visibleOrders.length}
            itemLabel="orders"
            isLoading={isLoading}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description={searchTerm || statusFilter !== 'all' ? "No orders match your selected search query or status filter." : "There are currently no orders recorded in the system."}
        />
      )}
    </div>
  );
}
