import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from 'react-hot-toast';
import { orderService } from "../../services/orderService";
import {
  ArrowLeft as FiArrowLeft,
  Package as FiPackage,
  Truck as FiTruck,
  CheckCircle as FiCheckCircle,
  Clock as FiClock,
  XCircle as FiXCircle
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

interface OrderItem {
  product_id: string | number;
  quantity: number;
  price: number | string;
}

interface Order {
  order_id: string | number;
  buyer_id: string | number;
  status: string;
  total_amount: string | number;
  created_at: string;
  items?: OrderItem[];
  shipping_address_id?: string | number | null;
}

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrder = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await orderService.getOrderById({ token, orderId: id });
      setOrder((res as { data?: { order?: Order } }).data?.order ?? null);
    } catch (err) {
      setError((err as Error).message || "Failed to load order details");
      toast.error((err as Error).message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id, token]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      await orderService.updateOrderStatus({ token, orderId: id, status: newStatus });
      fetchOrder(); // refresh
    } catch (err) {
      toast.error("Failed to update status: " + (err as Error).message);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-indigo-600 animate-pulse">Loading order details...</div>;
  if (error) return <div className="p-6 text-red-500 bg-red-50 rounded-lg shadow border border-red-200 m-6">Error: {error}</div>;
  if (!order) return <div className="p-6 text-gray-500 m-6 text-center shadow rounded-lg border">Order not found.</div>;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered': return <FiCheckCircle className="text-emerald-500" size={24} />;
      case 'shipped': return <FiTruck className="text-blue-500" size={24} />;
      case 'cancelled': return <FiXCircle className="text-rose-500" size={24} />;
      case 'confirmed': return <FiPackage className="text-indigo-500" size={24} />;
      default: return <FiClock className="text-amber-500" size={24} />;
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/seller/orders')}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
          >
            <FiArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Order #{order.order_id.toString().slice(-6)}
            </h1>
            <p className="text-sm text-slate-500 flex items-center gap-2">
              Placed on {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <div className="p-2 bg-slate-50 rounded-lg">
            {getStatusIcon(order.status)}
          </div>
          <select
            className="text-sm border-0 bg-transparent py-2 pl-2 pr-8 font-medium text-slate-700 capitalize focus:ring-0 cursor-pointer"
            value={order.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            disabled={order.status === "delivered" || order.status === "cancelled"}
          >
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <div className="bg-white/70 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-white">
              <h2 className="font-semibold text-slate-800 text-lg">Order Items</h2>
            </div>
            <div className="p-0">
              {order.items && order.items.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-4 p-6 hover:bg-slate-50/50 transition-colors">
                      <div className="h-16 w-16 flex-shrink-0 bg-slate-100 rounded-xl overflow-hidden shadow-inner border border-slate-200">
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <FiPackage size={24} />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">Product ID: {item.product_id}</p>
                        <p className="text-sm text-slate-500">Qty: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">${parseFloat(String(Number(item.price) * item.quantity)).toFixed(2)}</p>
                        <p className="text-xs text-slate-500">${parseFloat(String(item.price)).toFixed(2)} each</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-8 text-center text-slate-500">
                  No items detailed in this order.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="font-semibold text-slate-800 text-lg mb-4">Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium">${parseFloat(String(order.total_amount)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-medium">$0.00</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax</span>
                <span className="font-medium">$0.00</span>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="font-bold text-slate-900 text-base">Total</span>
                <span className="font-bold text-indigo-600 text-xl">${parseFloat(String(order.total_amount)).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Customer */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="font-semibold text-slate-800 text-lg mb-4">Customer Details</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Buyer ID</p>
                <p className="text-sm text-slate-700 font-medium">{order.buyer_id}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Shipping Address ID</p>
                <p className="text-sm text-slate-700 font-medium">{order.shipping_address_id ? order.shipping_address_id : 'Standard Layout'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
