/**
 * Approved Delivery Agents Management Page
 * View, manage, and monitor approved delivery agents
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { User, Activity, Star, TrendingUp, Truck, MapPin } from 'lucide-react';
import Link from 'next/link';
import { SortableTable, type SortableColumn } from '../../../components/ui/SortableTable';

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

interface AgentsData {
  agents: DeliveryAgent[];
  total: number;
  page: number;
  pages: number;
}

const statusColors: Record<string, string> = {
  active: 'bg-green-500/20 text-green-300 border-green-500/30',
  offline: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  on_delivery: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  suspended: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  blocked: 'bg-red-500/20 text-red-300 border-red-500/30',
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
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Approved Agents</h1>
        <p className="text-slate-400">Manage and monitor active delivery agents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Agents</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <User className="w-10 h-10 text-indigo-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Active</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {agents.filter(a => (a.delivery_status || a.status) === 'active').length}
              </p>
            </div>
            <Activity className="w-10 h-10 text-green-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Avg Rating</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {agents.length > 0 ? (agents.reduce((sum, a) => sum + Number(a.delivery_rating ?? a.customerRating ?? 0), 0) / agents.length).toFixed(1) : 0}
              </p>
            </div>
            <Star className="w-10 h-10 text-yellow-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Deliveries</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {agents.reduce((sum, a) => sum + a.completedDeliveries, 0)}
              </p>
            </div>
            <TrendingUp className="w-10 h-10 text-blue-500/30" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" role="search" aria-label="Approved delivery agent filters">
        <div className="md:col-span-1">
          <input
            type="text"
            placeholder="Search by name, ID, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search delivery agents"
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <select
            value={filterRegion}
            onChange={(e) => {
              setFilterRegion(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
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
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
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
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Agents Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
      ) : (
        <SortableTable<DeliveryAgent>
          data={filteredAgents}
          rowKey={(agent) => agent._id}
          emptyState={
            <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
              <p className="text-slate-400">No agents found</p>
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
                  <p className="font-semibold text-slate-100">{agent.delivery_full_name || agent.fullName}</p>
                  <p className="text-xs text-slate-400 mt-1">{agent.delivery_id || agent.employeeId}</p>
                </div>
              ),
            },
            {
              key: 'contact',
              label: 'Contact',
              sortable: true,
              accessor: (agent) => agent.delivery_phone_number || agent.phone || '',
              render: (agent) => (
                <div className="text-sm space-y-1">
                  <p className="text-slate-300">{agent.delivery_phone_number || agent.phone}</p>
                  <p className="text-slate-400 text-xs">{agent.delivery_email || agent.email}</p>
                </div>
              ),
            },
            {
              key: 'regions',
              label: 'Regions',
              render: (agent) => (
                <div className="flex flex-wrap gap-1">
                  {agent.assignedRegions.slice(0, 2).map((region) => (
                    <span key={region} className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs">
                      {region}
                    </span>
                  ))}
                  {agent.assignedRegions.length > 2 && (
                    <span className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs">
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
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusColors[currentStatus] || statusColors.offline}`}>
                    {currentStatus.replace('_', ' ').toUpperCase()}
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
                <div className="text-sm space-y-1">
                  <p className="text-slate-300">⭐ {Number(agent.delivery_rating ?? agent.customerRating ?? 0).toFixed(1)}</p>
                  <p className="text-slate-400 text-xs">{agent.completedDeliveries} deliveries</p>
                </div>
              ),
            },
          ]}
          actions={(agent) => (
            <Link
              href={`/delivery/approved-agents/${agent.delivery_id || agent.employeeId}`}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Manage
            </Link>
          )}
        />
      )}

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
    </div>
  );
}
