/**
 * Approved Delivery Agents Management Page
 * View, manage, and monitor approved delivery agents
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { User, Activity, Star, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { SortableTable } from '../../../components/ui/SortableTable';

interface DeliveryAgent {
  _id: string;
  delivery_id: string;
  employeeId?: string;
  delivery_full_name: string;
  fullName?: string;
  delivery_email: string;
  email?: string;
  delivery_phone_number: string;
  phone?: string;
  city: string;
  state: string;
  delivery_vehicle_type: string;
  vehicleType?: string;
  assignedRegions: string[];
  delivery_status: string;
  status?: string;
  completedDeliveries: number;
  failedDeliveries: number;
  delivery_rating: number;
  customerRating?: number;
  deliveryCompletionRate: number;
  totalCODCollected: number;
  totalEarnings: number;
  accountActivatedAt: string;
  lastLoginAt?: string;
}

const statusColors: Record<string, string> = {
  active: 'bg-zinc-900 text-white border-zinc-900',
  offline: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  on_delivery: 'bg-zinc-200 text-zinc-900 border-zinc-300 font-semibold',
  suspended: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  blocked: 'bg-zinc-100 text-zinc-500 border-zinc-200',
};

export default function ApprovedAgentsPage() {
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRegion, setFilterRegion] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const itemsPerPage = 20;

  useEffect(() => {
    fetchAgents();
  }, [currentPage, filterRegion, filterStatus]);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(filterRegion && { region: filterRegion }),
        ...(filterStatus && { status: filterStatus }),
      });

      const response = await fetch(`/api/admin/delivery/agents?${params}`);
      const data = await response.json();

      if (data.success) {
        setAgents(data.data.agents);
        setTotalCount(data.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAgents = useMemo(() => agents.filter(agent => {
    const fullName = agent.delivery_full_name || agent.fullName || '';
    const employeeId = agent.delivery_id || agent.employeeId || '';
    const phone = agent.delivery_phone_number || agent.phone || '';
    const email = agent.delivery_email || agent.email || '';
    const query = searchQuery.toLowerCase();
    return (
      fullName.toLowerCase().includes(query) ||
      employeeId.toLowerCase().includes(query) ||
      phone.includes(searchQuery) ||
      email.toLowerCase().includes(query)
    );
  }), [agents, searchQuery]);

  const regions = ['North', 'South', 'East', 'West', 'Central', 'Northeast', 'Northwest'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Approved Agents</h1>
        <p className="mt-1 text-xs sm:text-sm text-zinc-500">Manage and monitor active delivery agents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Agents</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <User className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Active</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {agents.filter(a => (a.delivery_status || a.status) === 'active').length}
              </p>
            </div>
            <Activity className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Avg Rating</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {agents.length > 0 ? (agents.reduce((sum, a) => sum + Number(a.delivery_rating ?? a.customerRating ?? 0), 0) / agents.length).toFixed(1) : 0}
              </p>
            </div>
            <Star className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Deliveries</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {agents.reduce((sum, a) => sum + a.completedDeliveries, 0)}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3" role="search" aria-label="Approved delivery agent filters">
        <div className="sm:col-span-2 md:col-span-1">
          <input
            type="text"
            placeholder="Search by name, ID, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search delivery agents"
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          />
        </div>
        <div>
          <select
            value={filterRegion}
            onChange={(e) => {
              setFilterRegion(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          >
            <option value="">All Regions</option>
            {regions.map(region => (
              <option key={region} value={region}>{region}</option>
            ))}
          </select>
        </div>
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
            <option value="active">Active</option>
            <option value="offline">Offline</option>
            <option value="on_delivery">On Delivery</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
        <div>
          <button
            onClick={fetchAgents}
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Agents Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
        </div>
      ) : (
        <SortableTable<DeliveryAgent>
          data={filteredAgents}
          rowKey={(agent) => agent._id}
          emptyState={
            <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
              <p className="text-zinc-500 text-sm">No agents found</p>
            </div>
          }
          columns={[
            {
              key: 'employee',
              label: 'Employee',
              sortable: true,
              accessor: (agent) => agent.delivery_full_name || agent.fullName || '',
              render: (agent) => (
                <div>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm">{agent.delivery_full_name || agent.fullName}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{agent.delivery_id || agent.employeeId}</p>
                </div>
              ),
            },
            {
              key: 'contact',
              label: 'Contact',
              sortable: true,
              accessor: (agent) => agent.delivery_phone_number || agent.phone || '',
              render: (agent) => (
                <div className="text-xs sm:text-sm space-y-0.5">
                  <p className="text-zinc-800">{agent.delivery_phone_number || agent.phone}</p>
                  <p className="text-zinc-500 text-xs">{agent.delivery_email || agent.email}</p>
                </div>
              ),
            },
            {
              key: 'regions',
              label: 'Regions',
              render: (agent) => (
                <div className="flex flex-wrap gap-1">
                  {agent.assignedRegions.slice(0, 2).map((region) => (
                    <span key={region} className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded text-[10px]">
                      {region}
                    </span>
                  ))}
                  {agent.assignedRegions.length > 2 && (
                    <span className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded text-[10px]">
                      +{agent.assignedRegions.length - 2}
                    </span>
                  )}
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              sortable: true,
              accessor: (agent) => agent.delivery_status || agent.status || '',
              render: (agent) => {
                const currentStatus = agent.delivery_status || agent.status || 'offline';
                return (
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wider ${statusColors[currentStatus] || statusColors.offline}`}>
                    {currentStatus.replace('_', ' ')}
                  </span>
                );
              },
            },
            {
              key: 'metrics',
              label: 'Metrics',
              sortable: true,
              accessor: (agent) => agent.completedDeliveries,
              render: (agent) => (
                <div className="text-xs sm:text-sm space-y-0.5">
                  <p className="text-zinc-900 font-medium">★ {Number(agent.delivery_rating ?? agent.customerRating ?? 0).toFixed(1)}</p>
                  <p className="text-zinc-500 text-xs">{agent.completedDeliveries} deliveries</p>
                </div>
              ),
            },
          ]}
          actions={(agent) => (
            <Link
              href={`/delivery/approved-agents/${agent.delivery_id || agent.employeeId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-black text-white text-xs rounded-lg font-medium transition-colors shadow-sm"
            >
              Manage
            </Link>
          )}
        />
      )}

      {/* Pagination */}
      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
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
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-zinc-900 text-white font-semibold'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage), p + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
