import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { orderService } from "../../services/orderService";
import {
  Package, Search, Eye, Filter, ChevronLeft, ChevronRight,
  TrendingUp, Clock, CheckCircle, DollarSign, XCircle, LayoutGrid
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

interface Order {
  order_id: string | number;
  buyer_id: string | number;
  status: string;
  total_amount: string | number;
  created_at: string;
}

interface Stats {
  total_orders: number;
  total_revenue: string | number;
  pending_count: number;
  completed_count: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Filters {
  status: string;
  search: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [filters, setFilters] = useState<Filters>({
    status: 'all',
    search: ''
  });
  const [searchInput, setSearchInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { token } = useAuth();

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await orderService.getOrders({
        token,
        page: pagination.page,
        limit: pagination.limit,
        status: filters.status,
        search: filters.search
      });
      const data = (res as { data?: { orders?: Order[]; stats?: Stats; pagination?: Pagination } }).data;
      setOrders(data?.orders || []);
      if (data?.stats) setStats(data.stats);
      if (data?.pagination) setPagination(data.pagination);
    } catch (err) {
      setError((err as Error).message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [token, pagination.page, pagination.limit, filters.status, filters.search]);

  useEffect(() => {
    fetchOrders();
    // Setting up polling for real-time like updates (every 30 seconds)
    const interval = setInterval(() => {
      fetchOrders();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const handleStatusChange = async (orderId: string | number, newStatus: string) => {
    try {
      await orderService.updateOrderStatus({ token, orderId, status: newStatus });
      fetchOrders(); // refresh
    } catch (err) {
      alert("Failed to update status: " + (err as Error).message);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFilters(f => ({ ...f, search: searchInput }));
    setPagination(p => ({ ...p, page: 1 }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'delivered': return <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><CheckCircle size={12}/>Delivered</span>;
      case 'shipped': return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><TrendingUp size={12}/>Shipped</span>;
      case 'cancelled': return <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><XCircle size={12}/>Cancelled</span>;
      case 'confirmed': return <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><CheckCircle size={12}/>Confirmed</span>;
      default: return <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1 w-max"><Clock size={12}/>Pending</span>;
    }
  };

  if (error) return <div className="p-6 text-red-500 bg-red-50 border border-red-200 rounded-xl m-6">Error: {error}</div>;

  return (
    <div className="mx-auto max-w-7xl p-6 lg:p-8 space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <span className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shadow-sm"><Package size={24} /></span>
            Orders Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-2">Monitor store activity, manage shipments, and analyze trends.</p>
        </div>
      </div>

      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl"><LayoutGrid size={24} /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Orders</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats.total_orders}</h3>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl"><DollarSign size={24} /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total Revenue</p>
              <h3 className="text-2xl font-bold text-slate-900">${parseFloat(String(stats.total_revenue || 0)).toLocaleString(undefined, {minimumFractionDigits: 2})}</h3>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-amber-50 text-amber-600 rounded-xl"><Clock size={24} /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Pending</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats.pending_count}</h3>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl"><CheckCircle size={24} /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Delivered</p>
              <h3 className="text-2xl font-bold text-slate-900">{stats.completed_count}</h3>
            </div>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-96 flex">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by ID or Buyer..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
          />
          <button type="submit" className="hidden"></button>
        </form>

        <div className="flex w-full sm:w-auto items-center gap-3">
          <div className="relative flex items-center">
            <Filter className="absolute left-3 text-slate-400 z-10" size={16} />
            <select
              title="Filter by status"
              value={filters.status}
              onChange={(e) => {
                setFilters(f => ({ ...f, status: e.target.value }));
                setPagination(p => ({ ...p, page: 1 }));
              }}
              className="pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none font-medium transition-colors hover:bg-slate-100 cursor-pointer"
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
      </div>

      {/* Primary Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col relative min-h-[400px]">
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
            <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-lg border border-slate-100 text-indigo-600 font-semibold animate-bounce">
              <Package className="animate-spin" /> Loading data...
            </div>
          </div>
        )}

        <div className="flex-1 overflow-x-auto">
          {orders.length === 0 && !loading ? (
            <div className="p-16 text-center flex flex-col items-center justify-center h-full">
              <div className="p-6 bg-slate-50 text-indigo-200 rounded-full mb-5 shadow-inner">
                <Package size={56} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">No orders</h3>
              <p className="text-slate-500 max-w-sm mt-2">There are currently no orders to display.</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50/80">
                <tr>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Order Info</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date created</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                  <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white">
                {orders.map((order) => (
                  <tr key={order.order_id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 flex-shrink-0 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-600 flex items-center justify-center font-bold border border-indigo-100/50 shadow-sm">
                          <Package size={20} className="opacity-80" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            #{order.order_id.toString().slice(-8).toUpperCase()}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            Current Buyer ID: <span className="font-mono text-slate-600 bg-slate-100 px-1 py-0.5 rounded">{order.buyer_id}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                        {new Date(order.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900 tracking-tight">
                        ${parseFloat(String(order.total_amount)).toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">via Card</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-3">
                      <button
                        onClick={() => navigate(`/seller/orders/${order.order_id}`)}
                        className="inline-flex items-center justify-center p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all shadow-sm border border-transparent hover:border-indigo-100"
                        title="View Details"
                      >
                        <Eye size={18} />
                      </button>
                      <select
                        title="Update status"
                        className="text-sm font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl py-2 pl-3 pr-8 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.order_id, e.target.value)}
                        disabled={order.status === "delivered" || order.status === "cancelled"}
                      >
                        <option value="pending" disabled={order.status !== 'pending'}>Set Pending</option>
                        <option value="confirmed">Confirm Order</option>
                        <option value="shipped">Mark Shipped</option>
                        <option value="delivered">Mark Delivered</option>
                        <option value="cancelled">Cancel Order</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {orders.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between rounded-b-2xl">
            <div className="text-sm text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-700">{(pagination.page - 1) * pagination.limit + 1}</span> to <span className="font-bold text-slate-700">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of <span className="font-bold text-slate-700">{pagination.total}</span> results
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))}
                disabled={pagination.page === 1}
                className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => setPagination(p => ({ ...p, page: Math.min(p.totalPages, p.page + 1) }))}
                disabled={pagination.page >= pagination.totalPages}
                className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
