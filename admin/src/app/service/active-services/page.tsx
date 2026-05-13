'use client';

import { useEffect, useState } from 'react';
import { MapPin, Clock, Wrench, User, Package, AlertCircle } from 'lucide-react';

interface ActiveService {
  assignmentId: string;
  requestId: string;
  employeeId: string;
  customerName: string;
  customerPhone: string;
  serviceLocation: string;
  serviceSummary: string;
  status: string;
  assignedAt: string;
  isPaid: boolean;
  serviceFee?: number;
}

export default function ActiveServicesPage() {
  const [services, setServices] = useState<ActiveService[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const itemsPerPage = 25;

  useEffect(() => {
    fetchServices();
    const interval = setInterval(fetchServices, 30000);
    return () => clearInterval(interval);
  }, [currentPage, filterStatus, filterEmployee]);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/service/assignments/active?${params}`);
      const data = await response.json();

      if (data.success) {
        setServices(data.data.assignments || []);
        setTotalCount(data.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredServices = services.filter((service) => {
    if (filterStatus && service.status !== filterStatus) return false;
    return true;
  });

  const statusGroups = {
    assigned: services.filter((s) => s.status === 'assigned').length,
    in_progress: services.filter((s) => s.status === 'in_progress').length,
    awaiting_parts: services.filter((s) => s.status === 'awaiting_parts').length,
    completed: services.filter((s) => s.status === 'completed').length,
    failed: services.filter((s) => s.status === 'failed').length,
  };

  const statusStyles: Record<string, string> = {
    assigned: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    in_progress: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    awaiting_parts: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    completed: 'bg-green-500/20 text-green-300 border-green-500/30',
    failed: 'bg-red-500/20 text-red-300 border-red-500/30',
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Active Services</h1>
        <p className="text-slate-400">Monitor all ongoing service jobs in real-time</p>
      </div>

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
              <p className="text-purple-300 text-xs font-medium">In Progress</p>
              <p className="text-2xl font-bold text-purple-200 mt-1">{statusGroups.in_progress}</p>
            </div>
            <Wrench className="w-8 h-8 text-purple-500/30" />
          </div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-300 text-xs font-medium">Awaiting Parts</p>
              <p className="text-2xl font-bold text-orange-200 mt-1">{statusGroups.awaiting_parts}</p>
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
            <option value="in_progress">In Progress</option>
            <option value="awaiting_parts">Awaiting Parts</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div>
          <input
            type="text"
            placeholder="Filter by executor ID..."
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
            onClick={fetchServices}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No active services found</p>
          </div>
        ) : (
          filteredServices.map((service) => (
            <div key={service.assignmentId} className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-colors">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-1">
                  <p className="text-xs text-slate-400 uppercase">Request / Assignment</p>
                  <p className="font-semibold text-slate-100 mt-1">{service.requestId}</p>
                  <p className="text-xs text-slate-500 mt-1">{service.assignmentId}</p>
                </div>

                <div className="md:col-span-1">
                  <p className="text-xs text-slate-400 uppercase">Executor</p>
                  <p className="font-semibold text-slate-100 mt-1">{service.employeeId}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="text-xs text-slate-400 uppercase">Service Location</p>
                  <div className="flex items-start gap-2 mt-1">
                    <div className="flex flex-col items-center gap-1 mt-0.5">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <div className="w-px h-6 bg-slate-600"></div>
                      <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    </div>
                    <div className="text-sm space-y-2">
                      <div>
                        <p className="text-slate-400 text-xs">Summary</p>
                        <p className="text-slate-200">{service.serviceSummary.substring(0, 44)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-xs">Location</p>
                        <p className="text-slate-200">{service.serviceLocation.substring(0, 44)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-1">
                  <div className="space-y-2">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${statusStyles[service.status] || statusStyles.assigned}`}>
                      {service.status.replace('_', ' ').toUpperCase()}
                    </span>
                    {service.isPaid && (
                      <div className="mt-2">
                        <span className="inline-block px-2 py-1 bg-emerald-500/20 text-emerald-300 text-xs rounded border border-emerald-500/30">
                          Fee: ₹{service.serviceFee}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-slate-400">
                      {new Date(service.assignedAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-600/30 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <p className="text-slate-400">Customer</p>
                  <p className="text-slate-200 font-medium">{service.customerName}</p>
                </div>
                <div>
                  <p className="text-slate-400">Contact</p>
                  <p className="text-slate-200 font-medium">{service.customerPhone}</p>
                </div>
                <div>
                  <p className="text-slate-400">Map Pin</p>
                  <p className="text-slate-200 font-medium flex items-center gap-1"><MapPin className="w-3 h-3" /> Service visit</p>
                </div>
                <div>
                  <p className="text-slate-400">Payment</p>
                  <p className="text-slate-200 font-medium">{service.isPaid ? 'Paid' : 'Pending'}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
