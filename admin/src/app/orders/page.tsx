"use client";

import { useEffect, useMemo, useState } from 'react';
import { 
  ShoppingCart, Search, RefreshCw, Filter, AlertCircle, 
  DollarSign, Package, CheckCircle2, Clock, XCircle 
} from 'lucide-react';

interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

interface OrderRecord {
  orderId: string;
  buyerId: string;
  sellerId: string;
  status: string;
  paymentStatus: string;
  deliveryStatus: string;
  totalAmount: number;
  paymentMethod?: string;
  createdAt: string;
  items?: OrderItem[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadOrders = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await fetch('/api/admin/orders', { cache: 'no-store' });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error || 'Unable to load orders.');
        }
        setOrders(Array.isArray(payload) ? payload : Array.isArray(payload?.orders) ? payload.orders : []);
      } catch (err) {
        setOrders([]);
        setError(err instanceof Error ? err.message : 'Unable to load orders.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadOrders();
  }, [reloadToken]);

  const filteredOrders = useMemo(() => {
    let result = orders;
    if (statusFilter !== 'all') {
      result = result.filter((o) => o.status?.toLowerCase() === statusFilter.toLowerCase());
    }
    const query = searchTerm.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (o) =>
          o.orderId?.toLowerCase().includes(query) ||
          o.buyerId?.toLowerCase().includes(query) ||
          o.sellerId?.toLowerCase().includes(query) ||
          o.status?.toLowerCase().includes(query)
      );
    }
    return result;
  }, [orders, statusFilter, searchTerm]);

  const totalRevenue = useMemo(() => {
    return orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  }, [orders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShoppingCart className="w-7 h-7 text-indigo-400" />
            Orders Management
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Monitor and manage all marketplace product orders across sellers and buyers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search order ID, buyer, seller..."
              className="w-72 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 backdrop-blur-md py-2 pl-9 pr-4 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="flex items-center gap-2 rounded-xl border border-slate-700/50 bg-[#1e293b]/80 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Total Orders</p>
          <h3 className="text-2xl font-bold text-white mt-1">{orders.length.toLocaleString()}</h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Total Gross Volume</p>
          <h3 className="text-2xl font-bold text-emerald-400 mt-1">${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Filtered Count</p>
          <h3 className="text-2xl font-bold text-indigo-400 mt-1">{filteredOrders.length.toLocaleString()}</h3>
        </div>
        <div className="bg-[#1e293b]/80 backdrop-blur-xl p-5 rounded-2xl border border-slate-700/50 shadow-lg">
          <p className="text-xs font-semibold text-slate-400">Status Filter</p>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg py-1 px-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 text-rose-400" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#1e293b] shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/50 text-xs font-medium uppercase text-slate-400">
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Buyer ID</th>
                <th className="px-6 py-4">Seller ID</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Loading orders...
                    </div>
                  </td>
                </tr>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr key={order.orderId} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-medium text-indigo-300">{order.orderId}</td>
                    <td className="px-6 py-4 text-slate-300">{order.buyerId || 'N/A'}</td>
                    <td className="px-6 py-4 text-slate-300">{order.sellerId || 'N/A'}</td>
                    <td className="px-6 py-4 font-semibold text-white">
                      ${Number(order.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        order.status?.toLowerCase() === 'delivered'
                          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                          : order.status?.toLowerCase() === 'cancelled'
                          ? 'border-rose-500/20 bg-rose-500/10 text-rose-400'
                          : 'border-amber-500/20 bg-amber-500/10 text-amber-400'
                      }`}>
                        {order.status || 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {order.createdAt ? new Date(order.createdAt).toLocaleString() : 'N/A'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                    No orders found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
