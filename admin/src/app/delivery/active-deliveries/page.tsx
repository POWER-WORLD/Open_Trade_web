/**
 * Active Deliveries Monitoring Page
 * Track all ongoing deliveries in real-time
 */

'use client';

import { useState, useEffect } from 'react';
import { MapPin, Clock, Truck, User, Package, AlertCircle } from 'lucide-react';

interface ActiveDelivery {
  assignmentId: string;
  orderId: string;
  employeeId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: string;
  assignedAt: string;
  isCOD: boolean;
  codAmount?: number;
}

interface DeliveriesData {
  assignments: ActiveDelivery[];
  total: number;
  page: number;
  pages: number;
}

const statusColors: Record<string, string> = {
  assigned: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  picked_up: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  in_transit: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  delivered: 'bg-green-500/20 text-green-300 border-green-500/30',
  failed: 'bg-red-500/20 text-red-300 border-red-500/30',
};

export default function ActiveDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<ActiveDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const itemsPerPage = 25;

  useEffect(() => {
    fetchDeliveries();
    const interval = setInterval(fetchDeliveries, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [currentPage, filterStatus, filterEmployee]);

  const fetchDeliveries = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/delivery/deliveries/active?${params}`);
      const data = await response.json();

      if (data.success) {
        setDeliveries(data.data.assignments);
        setTotalCount(data.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch deliveries:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDeliveries = deliveries.filter(delivery => {
    if (filterStatus && delivery.status !== filterStatus) return false;
    return true;
  });

  const statusGroups = {
    assigned: deliveries.filter(d => d.status === 'assigned').length,
    picked_up: deliveries.filter(d => d.status === 'picked_up').length,
    in_transit: deliveries.filter(d => d.status === 'in_transit').length,
    delivered: deliveries.filter(d => d.status === 'delivered').length,
    failed: deliveries.filter(d => d.status === 'failed').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Active Deliveries</h1>
        <p className="text-slate-400">Monitor all ongoing deliveries in real-time</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-medium">Total</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <Package className="w-8 h-8 text-slate-500/30" />
          </div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-300 text-xs font-medium">Assigned</p>
              <p className="text-2xl font-bold text-blue-200 mt-1">{statusGroups.assigned}</p>
            </div>
            <Clock className="w-8 h-8 text-blue-500/30" />
          </div>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-300 text-xs font-medium">Picked Up</p>
              <p className="text-2xl font-bold text-purple-200 mt-1">{statusGroups.picked_up}</p>
            </div>
            <Truck className="w-8 h-8 text-purple-500/30" />
          </div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-300 text-xs font-medium">In Transit</p>
              <p className="text-2xl font-bold text-orange-200 mt-1">{statusGroups.in_transit}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-orange-500/30" />
          </div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-300 text-xs font-medium">Failed</p>
              <p className="text-2xl font-bold text-red-200 mt-1">{statusGroups.failed}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-500/30" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Status</option>
            <option value="assigned">Assigned</option>
            <option value="picked_up">Picked Up</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div>
          <input
            type="text"
            placeholder="Filter by employee ID..."
            value={filterEmployee}
            onChange={(e) => {
              setFilterEmployee(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <button
            onClick={fetchDeliveries}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Deliveries List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : filteredDeliveries.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No active deliveries found</p>
          </div>
        ) : (
          filteredDeliveries.map((delivery) => (
            <div
              key={delivery.assignmentId}
              className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-colors"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-1">
                  <p className="text-xs text-slate-400 uppercase">Order / Assignment</p>
                  <p className="font-semibold text-slate-100 mt-1">{delivery.orderId}</p>
                  <p className="text-xs text-slate-500 mt-1">{delivery.assignmentId}</p>
                </div>

                <div className="md:col-span-1">
                  <p className="text-xs text-slate-400 uppercase">Agent</p>
                  <p className="font-semibold text-slate-100 mt-1">{delivery.employeeId}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="text-xs text-slate-400 uppercase">Route</p>
                  <div className="flex items-start gap-2 mt-1">
                    <div className="flex flex-col items-center gap-1 mt-0.5">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <div className="w-px h-6 bg-slate-600"></div>
                      <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    </div>
                    <div className="text-sm space-y-2">
                      <div>
                        <p className="text-slate-400 text-xs">Pickup</p>
                        <p className="text-slate-200">{delivery.pickupAddress.substring(0, 40)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs">Delivery</p>
                        <p className="text-slate-200">{delivery.deliveryAddress.substring(0, 40)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-1">
                  <div className="space-y-2">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${statusColors[delivery.status] || statusColors.assigned}`}>
                      {delivery.status.replace('_', ' ').toUpperCase()}
                    </span>
                    {delivery.isCOD && (
                      <div className="mt-2">
                        <span className="inline-block px-2 py-1 bg-yellow-500/20 text-yellow-300 text-xs rounded border border-yellow-500/30">
                          COD: ₹{delivery.codAmount}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-slate-400">
                      {new Date(delivery.assignedAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-600/30 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <p className="text-slate-400">Customer</p>
                  <p className="text-slate-200 font-medium">{delivery.customerName}</p>
                </div>
                <div>
                  <p className="text-slate-400">Phone</p>
                  <p className="text-slate-200 font-medium">{delivery.customerPhone}</p>
                </div>
                <div className="md:col-span-2">
                  <button className="w-full px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded transition-colors text-xs font-medium">
                    Track Details
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <div className="flex gap-1">
            {Array.from({ length: Math.ceil(totalCount / itemsPerPage) }, (_, i) => i + 1)
              .slice(Math.max(0, currentPage - 3), Math.min(Math.ceil(totalCount / itemsPerPage), currentPage + 2))
              .map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage), p + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {/* Info */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <p className="text-blue-300 text-sm">
          <strong>Auto-refresh:</strong> This page refreshes every 30 seconds to show the latest delivery status.
        </p>
      </div>
    </div>
  );
}
