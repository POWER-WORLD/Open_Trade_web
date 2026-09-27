'use client';

import { useState, useEffect } from 'react';
import { Package, Clock, Wrench, AlertCircle, MapPin } from 'lucide-react';

interface ActiveService {
  assignmentId: string;
  requestId: string;
  employeeId: string;
  status: string;
  serviceSummary: string;
  serviceLocation: string;
  customerName: string;
  customerPhone: string;
  serviceFee: number;
  isPaid: boolean;
  assignedAt: string;
  startedAt?: string;
  latitude?: number;
  longitude?: number;
}

const statusStyles: Record<string, string> = {
  assigned: 'bg-zinc-100 text-zinc-800 border-zinc-200',
  in_progress: 'bg-zinc-900 text-white border-zinc-900',
  awaiting_parts: 'bg-zinc-200 text-zinc-900 border-zinc-300',
  completed: 'bg-zinc-900 text-white border-zinc-900',
  failed: 'bg-zinc-50 text-zinc-500 border-zinc-200',
};

export default function ActiveServicesPage() {
  const [services, setServices] = useState<ActiveService[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const itemsPerPage = 20;

  useEffect(() => {
    fetchServices();
  }, [filterStatus, filterEmployee, currentPage]);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        status: filterStatus || 'active',
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/service/active-services?${params}`);
      const data = await response.json();

      if (data.success) {
        setServices(data.data.services || []);
        setTotalCount(data.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch active services:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusGroups = {
    assigned: services.filter((s) => s.status === 'assigned').length,
    in_progress: services.filter((s) => s.status === 'in_progress').length,
    awaiting_parts: services.filter((s) => s.status === 'awaiting_parts').length,
    failed: services.filter((s) => s.status === 'failed').length,
  };

  const filteredServices = services.filter((s) => {
    if (filterStatus && s.status !== filterStatus) return false;
    if (filterEmployee && !s.employeeId.toLowerCase().includes(filterEmployee.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Active Services</h1>
        <p className="text-xs sm:text-sm text-zinc-500">Monitor all ongoing service jobs in real-time</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <Package className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Assigned</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusGroups.assigned}</p>
            </div>
            <Clock className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">In Progress</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusGroups.in_progress}</p>
            </div>
            <Wrench className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Awaiting Parts</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusGroups.awaiting_parts}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Failed</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusGroups.failed}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          />
        </div>
        <div>
          <button
            onClick={fetchServices}
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No active services found</p>
          </div>
        ) : (
          filteredServices.map((service) => (
            <div key={service.assignmentId} className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm hover:bg-zinc-50/50 transition-colors">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-1">
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Request / Assignment</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{service.requestId}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{service.assignmentId}</p>
                </div>

                <div className="md:col-span-1">
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Executor</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{service.employeeId}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Service Location</p>
                  <div className="mt-1 space-y-1">
                    <div>
                      <p className="text-[11px] text-zinc-500">Summary</p>
                      <p className="text-zinc-900 text-xs font-medium">{service.serviceSummary}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-500">Location</p>
                      <p className="text-zinc-700 text-xs">{service.serviceLocation}</p>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-1">
                  <div className="space-y-1.5">
                    <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wider ${statusStyles[service.status] || statusStyles.assigned}`}>
                      {service.status.replace('_', ' ')}
                    </span>
                    {service.isPaid && (
                      <div>
                        <span className="inline-block px-1.5 py-0.5 bg-zinc-100 text-zinc-800 text-[10px] rounded border border-zinc-200 font-medium">
                          Fee: ₹{service.serviceFee}
                        </span>
                      </div>
                    )}
                    <p className="text-[11px] text-zinc-500">
                      {new Date(service.assignedAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-100 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <p className="text-zinc-400">Customer</p>
                  <p className="text-zinc-900 font-medium">{service.customerName}</p>
                </div>
                <div>
                  <p className="text-zinc-400">Contact</p>
                  <p className="text-zinc-900 font-medium">{service.customerPhone}</p>
                </div>
                <div>
                  <p className="text-zinc-400">Location</p>
                  <p className="text-zinc-900 font-medium flex items-center gap-1"><MapPin className="w-3 h-3 text-zinc-400" /> Service visit</p>
                </div>
                <div>
                  <p className="text-zinc-400">Payment</p>
                  <p className="text-zinc-900 font-medium">{service.isPaid ? 'Paid' : 'Pending'}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
