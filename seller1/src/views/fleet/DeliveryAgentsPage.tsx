import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Search,
  RefreshCw,
  Star,
  MapPin,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  X,
  Radio,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchDeliveryAgents, DeliveryAgent } from '@/services/workforceService';

// ─── Status Badge ─────────────────────────────────────────────────────────────

const AGENT_STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  online: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  inactive: 'bg-slate-50 text-slate-600 border border-slate-200',
  suspended: 'bg-amber-50 text-amber-700 border border-amber-200',
  blocked: 'bg-rose-50 text-rose-700 border border-rose-200',
};

function AgentStatusBadge({ status, online }: { status: string; online?: boolean }) {
  const normalized = (status || 'inactive').toLowerCase();
  const className = AGENT_STATUS_STYLES[normalized] || AGENT_STATUS_STYLES.inactive;

  return (
    <div className="flex items-center gap-1.5">
      {online && (
        <span className="relative flex h-2 w-2" title="Online now">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
      )}
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${className}`}>
        {normalized}
      </span>
    </div>
  );
}

// ─── Agent Detail Modal ───────────────────────────────────────────────────────

interface AgentDetailModalProps {
  agent: DeliveryAgent | null;
  onClose: () => void;
}

function AgentDetailModal({ agent, onClose }: AgentDetailModalProps) {
  if (!agent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-inner">
              <Truck className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{agent.deliver_agent_full_name || 'Agent'}</h2>
                <AgentStatusBadge status={agent.deliver_agent_status} online={agent.online} />
              </div>
              <p className="text-blue-100 text-sm font-mono mt-0.5">{agent.deliver_agent_id}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Key Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <span className="text-xs text-slate-500 font-medium">Deliveries</span>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{agent.completedDeliveries ?? 0}</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <span className="text-xs text-slate-500 font-medium">Rating</span>
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-xl font-bold text-slate-900">{(agent.deliver_agent_rating ?? 0).toFixed(1)}</span>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <span className="text-xs text-slate-500 font-medium">Vehicle</span>
              <p className="text-lg font-bold text-slate-900 mt-0.5 capitalize">{agent.deliver_agent_vehicle_type || 'Standard'}</p>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Contact & Location</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-3 text-slate-700">
                <Mail className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span className="font-medium truncate">{agent.deliver_agent_email || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-700">
                <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="font-medium">{agent.deliver_agent_phone || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-700">
                <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="font-medium">{[agent.city, agent.state].filter(Boolean).join(', ') || 'Base Region'}</span>
              </div>
            </div>
          </div>

          {/* Vehicle & Operational Profile */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Logistics Profile</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-slate-500">Vehicle Type</span>
                <p className="font-semibold text-slate-800 capitalize mt-0.5">{agent.deliver_agent_vehicle_type || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Vehicle Number</span>
                <p className="font-semibold text-slate-800 mt-0.5">{agent.deliver_agent_vehicle_number || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Completion Rate</span>
                <p className="font-semibold text-slate-800 mt-0.5">{agent.deliveryCompletionRate ? `${agent.deliveryCompletionRate}%` : '100%'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Availability</span>
                <p className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${agent.online ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                  {agent.online ? 'Online (Ready)' : 'Standby'}
                </p>
              </div>
            </div>
          </div>

          {/* Assigned Regions */}
          {agent.assignedRegions && agent.assignedRegions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Assigned Delivery Zones</h3>
              <div className="flex flex-wrap gap-1.5">
                {agent.assignedRegions.map((region, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium">
                    {region}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">Verified Platform Delivery Partner</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Agent Card ───────────────────────────────────────────────────────────────

function AgentCard({ agent, onSelect }: { agent: DeliveryAgent; onSelect: (agent: DeliveryAgent) => void }) {
  return (
    <div
      onClick={() => onSelect(agent)}
      className="group bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-blue-300 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-blue-50 to-transparent rounded-bl-full -z-0 opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm text-white group-hover:scale-105 transition-transform">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                {agent.deliver_agent_full_name || 'Agent'}
              </h3>
              <p className="text-xs text-slate-400 font-mono">{agent.deliver_agent_id}</p>
            </div>
          </div>
          <AgentStatusBadge status={agent.deliver_agent_status} online={agent.online} />
        </div>

        {/* Details */}
        <div className="space-y-2 text-xs text-slate-600 mt-3 relative z-10">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{agent.deliver_agent_email || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{agent.deliver_agent_phone || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{[agent.city, agent.state].filter(Boolean).join(', ') || '—'}</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 relative z-10">
        <div className="text-center">
          <p className="text-base font-bold text-slate-900">{agent.completedDeliveries ?? 0}</p>
          <p className="text-[11px] text-slate-400 font-medium">Deliveries</p>
        </div>
        <div className="text-center border-x border-slate-100">
          <div className="flex items-center justify-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <p className="text-base font-bold text-slate-900">{(agent.deliver_agent_rating ?? 0).toFixed(1)}</p>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Rating</p>
        </div>
        <div className="text-center">
          <p className="text-base font-bold text-slate-900 capitalize truncate">{agent.deliver_agent_vehicle_type || '—'}</p>
          <p className="text-[11px] text-slate-400 font-medium">Vehicle</p>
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
  const [selectedAgent, setSelectedAgent] = useState<DeliveryAgent | null>(null);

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
    toast.success('Fleet refreshed');
  };

  const activeCount = useMemo(() => agents.filter((a) => a.deliver_agent_status === 'active' || a.online).length, [agents]);
  const onlineCount = useMemo(() => agents.filter((a) => a.online).length, [agents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Fleet"
        description="Monitor, manage, and dispatch active delivery agents for your shop orders"
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/seller/fleet/applications"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Clock className="w-3.5 h-3.5" />
              Pending Applications
            </Link>
          </div>
        }
      />

      {/* Fleet Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Fleet Size</span>
            <p className="text-xl font-bold text-slate-900">{total}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Online Live</span>
            <p className="text-xl font-bold text-slate-900">{onlineCount}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Active Status</span>
            <p className="text-xl font-bold text-slate-900">{activeCount}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Assigned Base</span>
            <p className="text-xl font-bold text-slate-900">100%</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, phone, city..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-blue-600 text-white text-sm rounded-xl hover:bg-blue-700 transition-colors font-semibold shadow-sm"
          >
            Search
          </button>
        </form>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
          </select>

          <button
            onClick={handleRefresh}
            className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors bg-white shadow-sm"
            title="Refresh fleet"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      {/* Summary */}
      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{agents.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> delivery agent{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : agents.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
              <Truck className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base mb-1">No delivery agents found</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              {searchQuery || statusFilter
                ? 'Try adjusting your search filters or clear the search criteria.'
                : 'No delivery agents are currently assigned to your shop fleet.'}
            </p>
            <Link
              to="/seller/fleet/applications"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              Review Pending Applications
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <AgentCard key={agent._id || agent.deliver_agent_id} agent={agent} onSelect={setSelectedAgent} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <span className="text-xs font-medium text-slate-600 px-3">
            Page {currentPage} of {pages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
            disabled={currentPage === pages}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      )}

      {/* Detail Modal */}
      <AgentDetailModal agent={selectedAgent} onClose={() => setSelectedAgent(null)} />
    </div>
  );
};

export default DeliveryAgentsPage;
