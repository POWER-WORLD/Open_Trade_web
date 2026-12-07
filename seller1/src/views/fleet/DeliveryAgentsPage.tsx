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
import BaseModal from '@/components/common/BaseModal';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { fetchDeliveryAgents, DeliveryAgent } from '@/services/workforceService';

function AgentStatusBadge({ status, online }: { status: string; online?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {online && (
        <span className="relative flex h-2 w-2" title="Online now">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
      )}
      <StatusBadge status={status || 'inactive'} size="sm" />
    </div>
  );
}

// ─── Agent Detail Modal ───────────────────────────────────────────────────────

interface AgentDetailModalProps {
  agent: DeliveryAgent | null;
  onClose: () => void;
}

function AgentDetailModal({ agent, onClose }: AgentDetailModalProps) {
  return (
    <BaseModal
      isOpen={Boolean(agent)}
      onClose={onClose}
      title={agent?.deliver_agent_full_name || 'Delivery Agent'}
      description={agent?.deliver_agent_id || undefined}
      icon={Truck}
      iconColorClass="bg-blue-50 text-blue-600"
      maxWidthClass="max-w-xl"
      actions={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Verified Platform Delivery Partner</span>
          <Button type="button" onClick={onClose} className="rounded-xl">
            Close Details
          </Button>
        </div>
      }
    >
      {agent && (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">Current Status</span>
            <AgentStatusBadge status={agent.deliver_agent_status} online={agent.online} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Deliveries</span>
              <p className="text-xl font-bold text-foreground mt-0.5">{agent.completed_deliveries ?? 0}</p>
            </div>
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Rating</span>
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                <span className="text-xl font-bold text-foreground">{(agent.deliver_agent_rating ?? 0).toFixed(1)}</span>
              </div>
            </div>
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Vehicle</span>
              <p className="text-lg font-bold text-foreground mt-0.5 capitalize">{agent.deliver_agent_vehicle_type || 'Standard'}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact & Location</h3>
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-3 text-foreground">
                <Mail className="w-4 h-4 text-blue-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium truncate">{agent.deliver_agent_email || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-foreground">
                <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium">{agent.deliver_agent_phone || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-foreground">
                <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium">{[agent.city, agent.state].filter(Boolean).join(', ') || 'Base Region'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Logistics Profile</h3>
            <div className="bg-muted/30 border border-border rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">Vehicle Type</span>
                <p className="font-semibold text-foreground capitalize mt-0.5">{agent.deliver_agent_vehicle_type || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Vehicle Number</span>
                <p className="font-semibold text-foreground mt-0.5">{agent.deliver_agent_vehicle_number || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Completion Rate</span>
                <p className="font-semibold text-foreground mt-0.5">{agent.delivery_completion_rate !== undefined && agent.delivery_completion_rate !== null ? `${agent.delivery_completion_rate}%` : '—'}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Availability</span>
                <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${agent.online ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                  {agent.online ? 'Online (Ready)' : 'Standby'}
                </p>
              </div>
            </div>
          </div>

          {agent.assigned_regions && agent.assigned_regions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Assigned Delivery Zones</h3>
              <div className="flex flex-wrap gap-1.5">
                {agent.assigned_regions.map((region, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium">
                    {region}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </BaseModal>
  );
}

// ─── Agent Card ───────────────────────────────────────────────────────────────

function AgentCard({ agent, onSelect }: { agent: DeliveryAgent; onSelect: (agent: DeliveryAgent) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(agent)}
      className="group w-full text-left bg-card border border-border rounded-2xl shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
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
                {agent.deliver_agent_full_name || 'Delivery Agent'}
              </h3>
              <p className="text-xs text-slate-400 font-mono">{agent.deliver_agent_id || '—'}</p>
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
          {agent.deliver_agent_vehicle_number && (
            <div className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span className="font-mono text-[11px]">{agent.deliver_agent_vehicle_number}</span>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 relative z-10">
        <div className="text-center">
          <p className="text-base font-bold text-slate-900">{agent.completed_deliveries ?? 0}</p>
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
    </button>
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
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<DeliveryAgent | null>(null);

  const loadAgents = useCallback(async (page: number, q: string, status: string) => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetchDeliveryAgents({ token, page, limit: ITEMS_PER_PAGE, q: q || undefined, status: status || undefined });
      if (response?.success !== false) {
        const data = response?.data as any;
        setAgents(data?.agents || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } else {
        const msg = (response as any)?.message || 'Failed to load delivery agents';
        setError(msg);
        toast.error(msg);
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to load delivery agents';
      setError(msg);
      toast.error(msg);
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
  const avgRating = useMemo(() => {
    const rated = agents.filter((a) => typeof a.deliver_agent_rating === 'number' && a.deliver_agent_rating > 0);
    if (rated.length === 0) return '—';
    const avg = rated.reduce((sum, a) => sum + Number(a.deliver_agent_rating || 0), 0) / rated.length;
    return avg.toFixed(1);
  }, [agents]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Fleet"
        description="Monitor, manage, and dispatch active delivery agents for your shop orders"
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="rounded-xl">
            <Link to="/seller/fleet/applications" className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" aria-hidden="true" />
              Pending Applications
            </Link>
          </Button>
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
        <div className="bg-card border border-border rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Star className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs text-muted-foreground font-medium">Avg Rating</span>
            <p className="text-xl font-bold text-foreground">{avgRating}</p>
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
              aria-label="Search delivery agents"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, phone, city..."
              className="w-full pl-10 pr-4 py-2.5 border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background shadow-sm"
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
            aria-label="Filter agents by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background shadow-sm text-foreground"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh delivery fleet"
            className="p-2.5 border border-input rounded-xl hover:bg-accent transition-colors bg-background shadow-sm"
            title="Refresh fleet"
          >
            <RefreshCw className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => loadAgents(currentPage, searchQuery, statusFilter)}
          retrying={loading}
          compact
        />
      )}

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
        <EmptyState
          icon={Truck}
          title="No delivery agents found"
          description={
            searchQuery || statusFilter
              ? 'Try adjusting your search filters or clear the search criteria.'
              : 'No delivery agents are currently assigned to your shop fleet.'
          }
          action={
            <Link
              to="/seller/fleet/applications"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              Review Pending Applications
            </Link>
          }
        />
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
            type="button"
            aria-label="Previous page"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-xl border border-border bg-background hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          </button>
          <span className="text-xs font-medium text-muted-foreground px-3">
            Page {currentPage} of {pages}
          </span>
          <button
            type="button"
            aria-label="Next page"
            onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
            disabled={currentPage === pages}
            className="p-2 rounded-xl border border-border bg-background hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Detail Modal */}
      <AgentDetailModal agent={selectedAgent} onClose={() => setSelectedAgent(null)} />
    </div>
  );
};

export default DeliveryAgentsPage;
