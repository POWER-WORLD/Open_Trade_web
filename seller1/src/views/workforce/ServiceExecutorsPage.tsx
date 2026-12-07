import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  Search,
  RefreshCw,
  Star,
  MapPin,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
  Radio,
  Briefcase,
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
import { fetchServiceExecutors, ServiceExecutor } from '@/services/workforceService';

function ExecutorStatusBadge({ status, online }: { status: string; online?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {online && (
        <span className="relative flex h-2 w-2" title="Available now">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
        </span>
      )}
      <StatusBadge status={status || 'inactive'} size="sm" />
    </div>
  );
}

// ─── Executor Detail Modal ────────────────────────────────────────────────────

function ExecutorDetailModal({
  executor,
  onClose,
}: {
  executor: ServiceExecutor | null;
  onClose: () => void;
}) {
  return (
    <BaseModal
      isOpen={Boolean(executor)}
      onClose={onClose}
      title={executor?.provider_name || 'Service Executor'}
      description={executor?.provider_id || undefined}
      icon={Wrench}
      iconColorClass="bg-teal-50 text-teal-600"
      maxWidthClass="max-w-xl"
      actions={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Verified Platform Service Provider</span>
          <Button type="button" onClick={onClose} className="rounded-xl">
            Close Details
          </Button>
        </div>
      }
    >
      {executor && (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">Current Status</span>
            <ExecutorStatusBadge status={executor.provider_status} online={executor.online} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Completed Jobs</span>
              <p className="text-xl font-bold text-foreground mt-0.5">{executor.completed_services ?? executor.completedServices ?? 0}</p>
            </div>
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Customer Rating</span>
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                <span className="text-xl font-bold text-foreground">{(executor.provider_rating ?? 0).toFixed(1)}</span>
              </div>
            </div>
            <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
              <span className="text-xs text-muted-foreground font-medium">Experience</span>
              <p className="text-lg font-bold text-foreground mt-0.5">{executor.provider_experience ?? 0} Years</p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact & Location</h3>
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center gap-3 text-foreground">
                <Mail className="w-4 h-4 text-teal-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium truncate">{executor.provider_email || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-foreground">
                <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium">{executor.provider_phone_number || '—'}</span>
              </div>
              <div className="flex items-center gap-3 text-foreground">
                <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0" aria-hidden="true" />
                <span className="font-medium">{[executor.city, executor.state].filter(Boolean).join(', ') || 'Base Service Zone'}</span>
              </div>
            </div>
          </div>

          {executor.categories && executor.categories.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Expertise & Service Domains</h3>
              <div className="flex flex-wrap gap-2">
                {executor.categories.map((cat, i) => (
                  <span key={i} className="px-3 py-1 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 text-xs font-medium">
                    {cat}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="bg-muted/30 border border-border rounded-xl p-4 text-xs text-muted-foreground flex items-center justify-between">
            <span>Service Dispatch Status:</span>
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${executor.online ? 'bg-teal-500' : 'bg-slate-400'}`}></span>
              {executor.online ? 'Available for Bookings' : 'Standby / Scheduled'}
            </span>
          </div>
        </div>
      )}
    </BaseModal>
  );
}

// ─── Executor Card ────────────────────────────────────────────────────────────

function ExecutorCard({
  executor,
  onSelect,
}: {
  executor: ServiceExecutor;
  onSelect: (ex: ServiceExecutor) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(executor)}
      className="group w-full text-left bg-card border border-border rounded-2xl shadow-sm hover:shadow-md hover:border-teal-400 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-teal-50 to-transparent rounded-bl-full -z-0 opacity-0 group-hover:opacity-100 transition-opacity"></div>

      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 flex items-center justify-center flex-shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-600 transition-colors">
                {executor.provider_name || 'Executor'}
              </h3>
              <p className="text-xs text-slate-400 font-mono">{executor.provider_id}</p>
            </div>
          </div>
          <ExecutorStatusBadge status={executor.provider_status} online={executor.online} />
        </div>

        {/* Details */}
        <div className="space-y-2 text-xs text-slate-600 mt-3 relative z-10">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{executor.provider_email || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{executor.provider_phone_number || '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{[executor.city, executor.state].filter(Boolean).join(', ') || '—'}</span>
          </div>
        </div>

        {/* Categories Pills */}
        {executor.categories?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1 relative z-10">
            {executor.categories.slice(0, 3).map((cat, i) => (
              <span key={i} className="text-[11px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded-lg border border-teal-100 font-medium">
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 relative z-10">
        <div className="text-center">
          <p className="text-base font-bold text-slate-900">{executor.completed_services ?? executor.completedServices ?? 0}</p>
          <p className="text-[11px] text-slate-400 font-medium">Services</p>
        </div>
        <div className="text-center border-x border-slate-100">
          <div className="flex items-center justify-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <p className="text-base font-bold text-slate-900">{(executor.provider_rating ?? 0).toFixed(1)}</p>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Rating</p>
        </div>
        <div className="text-center">
          <p className="text-base font-bold text-slate-900">{executor.provider_experience ?? 0}y</p>
          <p className="text-[11px] text-slate-400 font-medium">Exp</p>
        </div>
      </div>
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 12;

const ServiceExecutorsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [executors, setExecutors] = useState<ServiceExecutor[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedExecutor, setSelectedExecutor] = useState<ServiceExecutor | null>(null);

  const loadExecutors = useCallback(
    async (page: number, q: string, status: string) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetchServiceExecutors({
          token,
          page,
          limit: ITEMS_PER_PAGE,
          q: q || undefined,
          status: status || undefined,
        });
        const data = response?.data as any;
        setExecutors(data?.executors || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load service executors';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadExecutors(currentPage, searchQuery, statusFilter);
  }, [loadExecutors, currentPage, searchQuery, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    loadExecutors(1, searchQuery, statusFilter);
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    loadExecutors(1, searchQuery, statusFilter);
    toast.success('Workforce refreshed');
  };

  const activeCount = useMemo(() => executors.filter((e) => e.provider_status === 'active' || e.online).length, [executors]);
  const onlineCount = useMemo(() => executors.filter((e) => e.online).length, [executors]);
  const avgRating = useMemo(() => {
    const rated = executors.filter((e) => typeof e.provider_rating === 'number' && e.provider_rating > 0);
    if (rated.length === 0) return '—';
    const avg = rated.reduce((sum, e) => sum + Number(e.provider_rating || 0), 0) / rated.length;
    return avg.toFixed(1);
  }, [executors]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Workforce"
        description="View and coordinate active service technicians and executors assigned to your shop bookings"
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="rounded-xl">
            <Link to="/seller/workforce/applications" className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" aria-hidden="true" />
              Pending Applications
            </Link>
          </Button>
        }
      />

      {/* Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Workforce Size</span>
            <p className="text-xl font-bold text-slate-900">{total}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium">Available Live</span>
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
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <Star className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-xs text-muted-foreground font-medium">Avg Rating</span>
            <p className="text-xl font-bold text-foreground">{avgRating}</p>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search service executors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, phone, city..."
              className="w-full pl-10 pr-4 py-2.5 border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background shadow-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-teal-600 text-white text-sm rounded-xl hover:bg-teal-700 transition-colors font-semibold shadow-sm"
          >
            Search
          </button>
        </form>

        <div className="flex gap-2">
          <select
            aria-label="Filter executors by status"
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
            aria-label="Refresh service workforce"
            className="p-2.5 border border-input rounded-xl hover:bg-accent transition-colors bg-background shadow-sm"
            title="Refresh workforce"
          >
            <RefreshCw className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => loadExecutors(currentPage, searchQuery, statusFilter)}
          retrying={loading}
          compact
        />
      )}

      {/* Summary */}
      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{executors.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> service executor{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : executors.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No service executors found"
          description={
            searchQuery || statusFilter
              ? 'Try adjusting your search criteria.'
              : 'No service executors have been assigned to your shop yet.'
          }
          action={
            <Link
              to="/seller/workforce/applications"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition-colors"
            >
              Review Pending Applications
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {executors.map((executor) => (
            <ExecutorCard
              key={executor._id || executor.provider_id}
              executor={executor}
              onSelect={setSelectedExecutor}
            />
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
      <ExecutorDetailModal
        executor={selectedExecutor}
        onClose={() => setSelectedExecutor(null)}
      />
    </div>
  );
};

export default ServiceExecutorsPage;
