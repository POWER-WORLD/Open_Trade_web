import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MapPin,
  User,
  Calendar,
  Phone,
  ArrowRight,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  Truck,
  X,
  Search,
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
import { fetchDeliveryAssignments, DeliveryAssignment } from '@/services/workforceService';
import { AssignDeliveryAgentModal } from '@/components/workforce/WorkforceAssignmentModals';

const ASSIGNMENT_STATUS_STYLES: Record<string, string> = {
  assigned: 'bg-blue-50 text-blue-700 border border-blue-200',
  in_transit: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  picked_up: 'bg-amber-50 text-amber-700 border border-amber-200',
  delivered: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border border-rose-200',
  cancelled: 'bg-slate-50 text-slate-600 border border-slate-200',
};

// ─── Assignment Row Card ──────────────────────────────────────────────────────

function AssignmentCard({
  assignment,
  onSelect,
}: {
  assignment: DeliveryAssignment;
  onSelect: (item: DeliveryAssignment) => void;
}) {
  const status = (assignment.assignment_status || 'assigned').toLowerCase().replace(/ /g, '_');
  const statusClass = ASSIGNMENT_STATUS_STYLES[status] || ASSIGNMENT_STATUS_STYLES.assigned;

  return (
    <div
      onClick={() => onSelect(assignment)}
      className="group bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-violet-300 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      <div>
        {/* Top Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center flex-shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm group-hover:text-violet-600 transition-colors">
                {assignment.assignment_id}
              </h3>
              {assignment.order_id && (
                <p className="text-xs text-slate-400 font-mono">Order: {assignment.order_id}</p>
              )}
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>
            {status.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Route Details */}
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 my-3 space-y-2 text-xs">
          {assignment.pickup_address && (
            <div className="flex items-start gap-2 text-slate-600">
              <span className="w-2 h-2 rounded-full bg-blue-500 mt-1 flex-shrink-0"></span>
              <span className="truncate">
                <strong className="text-slate-700">Pickup:</strong> {assignment.pickup_address}
              </span>
            </div>
          )}
          {assignment.delivery_address && (
            <div className="flex items-start gap-2 text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 flex-shrink-0"></span>
              <span className="truncate">
                <strong className="text-slate-700">Drop:</strong> {assignment.delivery_address}
              </span>
            </div>
          )}
        </div>

        {/* Meta Info */}
        <div className="space-y-1.5 text-xs text-slate-600">
          {assignment.deliver_agent_id && (
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>
                Agent: <strong className="text-slate-700">{assignment.worker_name ? `${assignment.worker_name} (${assignment.deliver_agent_id})` : assignment.deliver_agent_id}</strong>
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
          {assignment.assigned_at && (
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>{new Date(assignment.assigned_at).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* COD or Priority footer */}
      {(assignment.is_cod || assignment.priority) && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          {assignment.is_cod ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
              COD: ₹{assignment.cod_amount ?? 0}
            </span>
          ) : (
            <span className="text-slate-400 text-[11px]">Prepaid Delivery</span>
          )}
          {assignment.priority && (
            <span className="text-[11px] font-medium text-slate-500 capitalize">
              Priority: {assignment.priority}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Assignment Detail Modal ──────────────────────────────────────────────────

function AssignmentDetailModal({
  assignment,
  onClose,
}: {
  assignment: DeliveryAssignment | null;
  onClose: () => void;
}) {
  const status = (assignment?.assignment_status || 'assigned').toLowerCase().replace(/ /g, '_');

  return (
    <BaseModal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      title={assignment?.assignment_id || 'Delivery Assignment'}
      description={assignment?.order_id ? `Order Ref: ${assignment.order_id}` : undefined}
      icon={Package}
      iconColorClass="bg-violet-50 text-violet-600"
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
              <span className="text-muted-foreground font-medium">Assigned Agent</span>
              <p className="font-semibold text-foreground text-sm mt-0.5">
                {assignment.worker_name ? `${assignment.worker_name} (${assignment.deliver_agent_id})` : assignment.deliver_agent_id || 'Unassigned'}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground font-medium">Customer</span>
              <p className="font-semibold text-foreground text-sm mt-0.5">{assignment.buyer_full_name || '—'}</p>
            </div>
            {assignment.buyer_phone_number && (
              <div>
                <span className="text-muted-foreground font-medium">Customer Phone</span>
                <p className="font-semibold text-foreground mt-0.5">{assignment.buyer_phone_number}</p>
              </div>
            )}
            <div>
              <span className="text-muted-foreground font-medium">Payment Mode</span>
              <p className="font-semibold text-foreground mt-0.5">
                {assignment.is_cod ? `Cash on Delivery (₹${assignment.cod_amount ?? 0})` : 'Prepaid Online'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-muted-foreground font-semibold uppercase tracking-wider text-xs">Dispatch Route</h4>
            <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 flex-shrink-0"></span>
                <div>
                  <span className="text-muted-foreground font-medium">Pickup Location</span>
                  <p className="font-semibold text-foreground mt-0.5">{assignment.pickup_address || 'Shop Warehouse'}</p>
                </div>
              </div>
              <div className="border-l-2 border-dashed border-border ml-1.5 h-3"></div>
              <div className="flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 flex-shrink-0"></span>
                <div>
                  <span className="text-muted-foreground font-medium">Delivery Destination</span>
                  <p className="font-semibold text-foreground mt-0.5">{assignment.delivery_address || 'Customer Address'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border text-muted-foreground flex items-center justify-between text-xs">
            <span>Assigned: {assignment.assigned_at ? new Date(assignment.assigned_at).toLocaleString() : 'Recent'}</span>
            <span className="font-mono">{assignment.delivery_zone || 'Standard Dispatch'}</span>
          </div>
        </div>
      )}
    </BaseModal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const DeliveryAssignmentsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState<DeliveryAssignment | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const loadAssignments = useCallback(
    async (page: number, status: string) => {
      if (!token) return;
      setLoading(true);
      try {
        const response = await fetchDeliveryAssignments({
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
        a.order_id?.toLowerCase().includes(q) ||
        a.deliver_agent_id?.toLowerCase().includes(q) ||
        a.worker_name?.toLowerCase().includes(q) ||
        a.buyer_full_name?.toLowerCase().includes(q) ||
        a.delivery_address?.toLowerCase().includes(q)
    );
  }, [assignments, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Assignments"
        description="Track, inspect, and monitor active orders assigned to your delivery fleet"
        onRefresh={() => loadAssignments(currentPage, statusFilter)}
        isRefreshing={loading}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsAssignModalOpen(true)}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
            >
              <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Assign Delivery Agent
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link to="/seller/fleet/agents" className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" aria-hidden="true" />
                Manage Fleet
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
            placeholder="Search by assignment ID, order, agent, or customer..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white shadow-sm text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="assigned">Assigned</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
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

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : filteredAssignments.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-500 flex items-center justify-center mb-4">
              <Package className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base mb-1">No delivery assignments found</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              {statusFilter || searchQuery
                ? 'No assignments match your search criteria.'
                : 'There are currently no active delivery assignments dispatched for your shop.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setIsAssignModalOpen(true)}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Assign Delivery Agent
              </Button>
              <Link
                to="/seller/orders"
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                View Shop Orders
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((a) => (
            <AssignmentCard key={a.assignment_id} assignment={a} onSelect={setSelectedAssignment} />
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

      {/* Assignment Detail Modal */}
      <AssignmentDetailModal
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignment(null)}
      />

      {/* Assign Delivery Agent Modal */}
      <AssignDeliveryAgentModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        token={token}
        onSuccess={() => loadAssignments(1, statusFilter)}
      />
    </div>
  );
};

export default DeliveryAssignmentsPage;
