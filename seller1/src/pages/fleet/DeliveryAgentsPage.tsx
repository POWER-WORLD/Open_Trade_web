import React, { useEffect, useState, useCallback } from 'react';
import { Truck, Search, RefreshCw, Star, MapPin, Phone, Mail, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchDeliveryAgents, DeliveryAgent } from '@/services/workforceService';

// ─── Status Badge ─────────────────────────────────────────────────────────────

const AGENT_STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  inactive: 'bg-gray-100 text-gray-600 border border-gray-200',
  suspended: 'bg-amber-100 text-amber-700 border border-amber-200',
  blocked: 'bg-red-100 text-red-700 border border-red-200',
};

function AgentStatusBadge({ status }: { status: string }) {
  const normalized = (status || 'inactive').toLowerCase();
  const className = AGENT_STATUS_STYLES[normalized] || AGENT_STATUS_STYLES.inactive;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${className}`}>
      {normalized}
    </span>
  );
}

// ─── Agent Card ───────────────────────────────────────────────────────────────

function AgentCard({ agent }: { agent: DeliveryAgent }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 p-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{agent.delivery_full_name || 'Agent'}</h3>
            <p className="text-xs text-gray-500">{agent.delivery_id}</p>
          </div>
        </div>
        <AgentStatusBadge status={agent.delivery_status} />
      </div>

      {/* Details */}
      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
          <span className="truncate">{agent.delivery_email || '—'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
          <span>{agent.delivery_phone_number || '—'}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
          <span>{[agent.city, agent.state].filter(Boolean).join(', ') || '—'}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-3">
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">{agent.completedDeliveries ?? 0}</p>
          <p className="text-xs text-gray-500">Deliveries</p>
        </div>
        <div className="text-center border-x border-gray-100">
          <div className="flex items-center justify-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <p className="text-lg font-bold text-gray-900">{(agent.delivery_rating ?? 0).toFixed(1)}</p>
          </div>
          <p className="text-xs text-gray-500">Rating</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">{agent.delivery_vehicle_type || '—'}</p>
          <p className="text-xs text-gray-500">Vehicle</p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 12;

const DeliveryAgentsPage: React.FC = () => {
  const { token } = useAuth() as any;

  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadAgents = useCallback(async (page: number, q: string, status: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchDeliveryAgents({ token, page, limit: ITEMS_PER_PAGE, q: q || undefined, status: status || undefined });
      if (response?.success !== false) {
        const data = response?.data as any;
        setAgents(data?.agents || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } else {
        toast.error((response as any)?.message || 'Failed to load delivery agents');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load delivery agents');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAgents(currentPage, searchQuery, statusFilter);
  }, [loadAgents, currentPage, searchQuery, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    loadAgents(1, searchQuery, statusFilter);
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    loadAgents(1, searchQuery, statusFilter);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Agents"
        description="View and manage all delivery agents assigned to your shop"
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, phone, city..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Search
          </button>
        </form>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
          </select>

          <button
            onClick={handleRefresh}
            className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Summary */}
      {!loading && (
        <p className="text-sm text-gray-500">
          Showing {agents.length} of {total} agent{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : agents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Truck className="w-12 h-12 text-gray-300 mb-4" />
            <h3 className="font-semibold text-gray-700 mb-2">No delivery agents found</h3>
            <p className="text-sm text-gray-500">
              {searchQuery || statusFilter
                ? 'Try adjusting your search filters.'
                : 'No delivery agents have been assigned to your shop yet.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <AgentCard key={agent._id || agent.delivery_id} agent={agent} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-gray-600 px-2">
            Page {currentPage} of {pages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
            disabled={currentPage === pages}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default DeliveryAgentsPage;

