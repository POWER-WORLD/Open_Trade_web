import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MapPin,
  User,
  Calendar,
  Phone,
  CheckCircle2,
  Clock,
  Search,
  X,
  Briefcase,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import StatusBadge from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { fetchServiceAssignments, ServiceAssignment } from '@/services/workforceService';
import { AssignServiceExecutorModal } from '@/components/workforce/WorkforceAssignmentModals';

const STATUS_STYLES: Record<string, string> = {
  assigned: 'bg-blue-50 text-blue-700 border border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border border-rose-200',
  cancelled: 'bg-slate-50 text-slate-600 border border-slate-200',
};

// ─── Service Assignment Card ──────────────────────────────────────────────────

function AssignmentCard({
  assignment,
  onSelect,
}: {
  assignment: ServiceAssignment;
  onSelect: (item: ServiceAssignment) => void;
}) {
  const status = (assignment.assignment_status || 'assigned').toLowerCase().replace(/ /g, '_');
  const statusClass = STATUS_STYLES[status] || STATUS_STYLES.assigned;
  const bookingRef = assignment.booking_id;
  const address = assignment.service_address;
  const dateValue = assignment.booking_date || assignment.assigned_at || assignment.created_at;

  return (
    <div
      onClick={() => onSelect(assignment)}
      className="group bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-teal-300 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center flex-shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-600 transition-colors">
                {assignment.assignment_id}
              </h3>
              {bookingRef && (
                <p className="text-xs text-slate-400 font-mono">Job: {bookingRef}</p>
              )}
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>
            {status.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Location Box */}
        {address && (
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 my-3 text-xs text-slate-600 flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-teal-600 mt-0.5 flex-shrink-0" />
            <span className="truncate">{address}</span>
          </div>
        )}

        {/* Details */}
        <div className="space-y-1.5 text-xs text-slate-600 mt-2">
          {assignment.executor_id && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>
                Executor: <strong className="text-slate-700">{assignment.worker_name ? `${assignment.worker_name} (${assignment.executor_id})` : assignment.executor_id}</strong>
              </span>
            </div>
          )}
          {assignment.buyer_full_name && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>Customer: {assignment.buyer_full_name}</span>
              {assignment.buyer_phone_number && (
                <span className="text-slate-400">({assignment.buyer_phone_number})</span>
              )}
            </div>
          )}
          {dateValue && (
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>{new Date(dateValue).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer info */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span className="capitalize">{assignment.priority ? `Priority: ${assignment.priority}` : 'Standard Booking'}</span>
        {assignment.service_fee ? (
          <span className="font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
            Fee: ₹{assignment.service_fee}
          </span>
        ) : (
          <span className="text-slate-400">Allocated</span>
        )}
      </div>
    </div>
  );
}

// ─── Service Assignment Detail Modal ──────────────────────────────────────────

function ServiceAssignmentDetailModal({
  assignment,
  onClose,
}: {
  assignment: ServiceAssignment | null;
  onClose: () => void;
}) {
  const status = (assignment?.assignment_status || 'assigned').toLowerCase().replace(/ /g, '_');
  const bookingRef = assignment?.booking_id;
  const address = assignment?.service_address;
  const dateValue = assignment?.booking_date || assignment?.assigned_at || assignment?.created_at;

  return (
    <BaseModal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      title={assignment?.assignment_id || 'Service Assignment'}
      description={bookingRef ? `Booking Ref: ${bookingRef}` : undefined}
      icon={Wrench}
      iconColorClass="bg-teal-50 text-teal-600"
      maxWidthClass="max-w-lg"
      actions={
        <Button type="button" onClick={onClose} className="rounded-xl">
          Close Details
        </Button>
      }
    >
      {assignment && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-2.5">
            <span className="font-medium text-muted-foreground">Status</span>
            <StatusBadge status={status} size="sm" />
          </div>

          <div className="bg-muted/30 border border-border rounded-xl p-4 grid grid-cols-2 gap-3">
            <div>
              <span className="text-muted-foreground font-medium">Assigned Executor</span>
              <p className="font-semibold text-foreground text-sm mt-0.5">
                {assignment.worker_name ? `${assignment.worker_name} (${assignment.executor_id})` : assignment.executor_id || 'Unallocated'}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground font-medium">Customer</span>
              <p className="font-semibold text-foreground text-sm mt-0.5">{assignment.buyer_full_name || '—'}</p>
            </div>
            {assignment.buyer_phone_number && (
              <div>
                <span className="text-muted-foreground font-medium">Contact Number</span>
                <p className="font-semibold text-foreground mt-0.5">{assignment.buyer_phone_number}</p>
              </div>
            )}
            <div>
              <span className="text-muted-foreground font-medium">Priority</span>
              <p className="font-semibold text-foreground mt-0.5 capitalize">{assignment.priority || 'Normal'}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="text-muted-foreground font-semibold uppercase tracking-wider text-xs">Service Venue Location</h4>
            <div className="bg-muted/30 border border-border rounded-xl p-4 flex items-start gap-2.5 text-foreground">
              <MapPin className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="font-medium text-xs leading-relaxed">{address || 'Customer site location provided on dispatch'}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-border text-muted-foreground flex items-center justify-between text-xs">
            <span>Scheduled: {dateValue ? new Date(dateValue).toLocaleString() : 'Recent allocation'}</span>
            <span className="font-mono">Service Sync</span>
          </div>
        </div>
      )}
    </BaseModal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const ServiceAssignmentsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [assignments, setAssignments] = useState<ServiceAssignment[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState<ServiceAssignment | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const loadAssignments = useCallback(
    async (page: number, status: string) => {
      if (!token) return;
      setLoading(true);
      try {
        const response = await fetchServiceAssignments({
          token,
          page,
          limit: 12,
          status: status || undefined,
        });
        const data = response?.data as any;
        setAssignments(data?.assignments || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } catch (error: any) {
        toast.error(error?.message || 'Failed to load assignments');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadAssignments(currentPage, statusFilter);
  }, [loadAssignments, currentPage, statusFilter]);

  const filteredAssignments = useMemo(() => {
    if (!searchQuery) return assignments;
    const q = searchQuery.toLowerCase();
    return assignments.filter(
      (a) =>
        a.assignment_id?.toLowerCase().includes(q) ||
        a.booking_id?.toLowerCase().includes(q) ||
        a.executor_id?.toLowerCase().includes(q) ||
        a.worker_name?.toLowerCase().includes(q) ||
        a.buyer_full_name?.toLowerCase().includes(q) ||
        a.service_address?.toLowerCase().includes(q)
    );
  }, [assignments, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Assignments"
        description="Track and manage active service booking allocations dispatched to your workforce"
        onRefresh={() => loadAssignments(currentPage, statusFilter)}
        isRefreshing={loading}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsAssignModalOpen(true)}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white"
            >
              <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Assign Service Executor
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link to="/seller/workforce/executors" className="inline-flex items-center gap-1.5">
                <Wrench className="w-4 h-4" aria-hidden="true" />
                Manage Workforce
              </Link>
            </Button>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by assignment ID, job, executor, or customer..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white shadow-sm"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white shadow-sm text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            onClick={() => {
              loadAssignments(currentPage, statusFilter);
              toast.success('Assignments refreshed');
            }}
            className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors bg-white shadow-sm"
            title="Refresh assignments"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      {/* Summary */}
      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{filteredAssignments.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> assignment{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-500 flex items-center justify-center mb-4">
              <Wrench className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base mb-1">No service assignments found</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              {statusFilter || searchQuery
                ? 'No assignments match your search filter criteria.'
                : 'No service assignments have been allocated for your shop yet.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setIsAssignModalOpen(true)}
                className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Assign Service Executor
              </Button>
              <Link
                to="/seller/bookings"
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                View Service Bookings
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((a) => (
            <AssignmentCard
              key={a.assignment_id}
              assignment={a}
              onSelect={setSelectedAssignment}
            />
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

      {/* Modal */}
      <ServiceAssignmentDetailModal
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignment(null)}
      />

      {/* Assign Service Executor Modal */}
      <AssignServiceExecutorModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        token={token}
        onSuccess={() => loadAssignments(1, statusFilter)}
      />
    </div>
  );
};

export default ServiceAssignmentsPage;
