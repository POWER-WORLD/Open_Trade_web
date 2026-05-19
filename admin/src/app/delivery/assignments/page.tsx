"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Filter, MapPin, Package, Plus, RotateCcw, Search, ShieldAlert, Truck, User, Users } from 'lucide-react';
import { AssignmentTable } from '@/components/delivery/AssignmentTable';
import { AgentMonitoringCard } from '@/components/delivery/AgentMonitoringCard';
import { DeliveryProgressTracker } from '@/components/delivery/DeliveryProgressTracker';
import { DeliveryTimelineCard } from '@/components/delivery/DeliveryTimelineCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { OperationalStatusCard } from '@/components/delivery/OperationalStatusCard';
import { DeliveryStatusBadge } from '@/components/delivery/DeliveryStatusBadge';
import { deliveryAdminRoutes, deliveryProgressFromStatus, fetchDeliveryAdmin, formatCurrency, formatDateTime, statusLabel, toneForStatus, type OperationalTone } from '@/lib/deliveryAdmin';
import type { SortableColumn } from '@/components/ui/SortableTable';

interface DeliveryAssignmentRecord {
  assignmentId: string;
  orderId: string;
  employeeId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: string;
  isCOD: boolean;
  codAmount?: number;
  deliveryZone?: string;
  priority?: string;
  workloadNotes?: string;
  estimatedDeliveryTime?: string;
  assignedAt: string;
  reassignedFromEmployeeId?: string;
  reassignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  failedAt?: string;
  failureReason?: string;
}

interface DeliveryAgentRecord {
  _id: string;
  employeeId: string;
  profileImage?: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  assignedRegions: string[];
  status: string;
  completedDeliveries: number;
  failedDeliveries: number;
  customerRating: number;
  deliveryCompletionRate: number;
  totalCODCollected: number;
  totalEarnings: number;
  accountActivatedAt?: string | null;
  lastLoginAt?: string | null;
}

interface AssignmentLogRecord {
  assignmentId: string;
  employeeId: string;
  previousEmployeeId?: string;
  previousStatus: string;
  newStatus: string;
  action: string;
  reason: string;
  performedBy?: string;
  createdAt: string;
}

type StatusFilter = 'assigned' | 'accepted' | 'picked_up' | 'in_transit' | 'near_destination' | 'delayed' | 'delivered' | 'failed' | 'cancelled' | '';

const ITEMS_PER_PAGE = 12;

function buildTimelineEvents(assignment?: DeliveryAssignmentRecord | null, logs: AssignmentLogRecord[] = []) {
  const logEvents = logs.length > 0
    ? logs.slice().reverse().map((log) => ({
        label: log.action.replace(/_/g, ' '),
        description: `${log.reason}${log.performedBy ? ` • ${log.performedBy}` : ''}`,
        timestamp: log.createdAt,
        status: log.newStatus,
        tone: toneForStatus(log.newStatus),
      }))
    : [];

  if (logEvents.length > 0) {
    return logEvents;
  }

  if (!assignment) {
    return [];
  }

  return [
    { label: 'Assignment created', description: `Order ${assignment.orderId} assigned to ${assignment.employeeId}`, timestamp: assignment.assignedAt, status: 'assigned', tone: 'blue' as const },
    assignment.reassignedAt ? { label: 'Reassigned', description: `Previous agent ${assignment.reassignedFromEmployeeId || 'n/a'}`, timestamp: assignment.reassignedAt, status: 'assigned', tone: 'violet' as const } : null,
    assignment.pickedUpAt ? { label: 'Picked up', description: 'Courier collected the parcel', timestamp: assignment.pickedUpAt, status: 'picked_up', tone: 'cyan' as const } : null,
    assignment.deliveredAt ? { label: 'Delivered', description: 'Delivery completed successfully', timestamp: assignment.deliveredAt, status: 'delivered', tone: 'emerald' as const } : null,
    assignment.failedAt ? { label: 'Failed', description: assignment.failureReason || 'Failure recorded', timestamp: assignment.failedAt, status: 'failed', tone: 'rose' as const } : null,
  ].filter(Boolean) as Array<{ label: string; description?: string; timestamp?: string; status: string; tone: 'blue' | 'cyan' | 'emerald' | 'rose' | 'violet' }>;
}

function initials(agent?: DeliveryAgentRecord | null) {
  if (!agent) {
    return 'DL';
  }

  return agent.fullName
    .split(' ')
    .map((value) => value.trim().charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function DeliveryAssignmentsPage() {
  const [assignments, setAssignments] = useState<DeliveryAssignmentRecord[]>([]);
  const [agents, setAgents] = useState<DeliveryAgentRecord[]>([]);
  const [selectedAssignment, setSelectedAssignment] = useState<DeliveryAssignmentRecord | null>(null);
  const [assignmentLogs, setAssignmentLogs] = useState<AssignmentLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [showForm, setShowForm] = useState(true);
  const [notice, setNotice] = useState<{ title: string; message: string; tone: OperationalTone }>({
    title: 'Assignment desk ready',
    message: 'Create new routes, reassign active work, and inspect live assignment timelines without leaving the operations screen.',
    tone: 'blue' as const,
  });
  const [formData, setFormData] = useState({
    orderId: '',
    employeeId: '',
    customerName: '',
    customerPhone: '',
    pickupAddress: '',
    deliveryAddress: '',
    deliveryZone: '',
    priority: 'normal',
    workloadNotes: '',
    estimatedDeliveryTime: '',
    isCOD: false,
    codAmount: '',
  });
  const [mutation, setMutation] = useState({
    replacementEmployeeId: '',
    statusReason: '',
    statusNotes: '',
  });

  const deferredSearch = useDeferredValue(searchQuery);

  const agentMap = useMemo(() => new Map(agents.map((agent) => [agent.employeeId, agent])), [agents]);
  const assignableAgents = useMemo(() => agents.filter((agent) => !['blocked', 'suspended'].includes(agent.status)), [agents]);

  const summary = useMemo(() => {
    const codBacklog = assignments.filter((assignment) => assignment.isCOD && !['delivered', 'cancelled', 'failed'].includes(assignment.status)).length;
    const urgentAssignments = assignments.filter((assignment) => ['urgent', 'high'].includes(String(assignment.priority || '').toLowerCase())).length;
    const delayedAssignments = assignments.filter((assignment) => assignment.status === 'delayed').length;
    const averageProgress = assignments.length > 0
      ? assignments.reduce((sum, assignment) => sum + deliveryProgressFromStatus(assignment.status).percent, 0) / assignments.length
      : 0;

    return {
      codBacklog,
      urgentAssignments,
      delayedAssignments,
      averageProgress,
    };
  }, [assignments]);

  const loadAgents = useCallback(async () => {
    try {
      const payload = await fetchDeliveryAdmin<{ data: { agents: DeliveryAgentRecord[] } }>(deliveryAdminRoutes.agents, { page: 1, limit: 200 });
      const rows = payload?.data?.agents || [];
      setAgents(rows);

      if (!formData.employeeId && rows.length > 0) {
        setFormData((current) => ({ ...current, employeeId: rows[0].employeeId }));
      }
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  }, [formData.employeeId]);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { assignments: DeliveryAssignmentRecord[]; total: number } }>(
        deliveryAdminRoutes.assignments,
        {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          employeeId: filterEmployee || undefined,
          status: filterStatus || undefined,
          q: deferredSearch || undefined,
        },
      );

      const rows = payload?.data?.assignments || [];
      setAssignments(rows);
      setTotalCount(payload?.data?.total || 0);

      setSelectedAssignment((current) => {
        if (!current) {
          return rows[0] || null;
        }

        return rows.find((row) => row.assignmentId === current.assignmentId) || current;
      });
    } catch (error) {
      console.error('Failed to load assignments:', error);
      setNotice({
        title: 'Load failed',
        message: error instanceof Error ? error.message : 'Unable to fetch delivery assignments.',
        tone: 'rose',
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, deferredSearch, filterEmployee, filterStatus]);

  const loadAssignmentDetail = useCallback(async (assignmentId: string) => {
    setDetailsLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { assignment: DeliveryAssignmentRecord; logs: AssignmentLogRecord[] } }>(
        `${deliveryAdminRoutes.assignments}/${assignmentId}`,
      );

      const assignment = payload?.data?.assignment || null;
      const logs = payload?.data?.logs || [];
      setSelectedAssignment(assignment);
      setAssignmentLogs(logs);
      setMutation((current) => ({
        ...current,
        replacementEmployeeId: current.replacementEmployeeId || assignment?.employeeId || '',
        statusReason: current.statusReason || assignment?.failureReason || '',
        statusNotes: current.statusNotes || assignment?.workloadNotes || '',
      }));
    } catch (error) {
      console.error('Failed to load assignment detail:', error);
      setAssignmentLogs([]);
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    if (selectedAssignment?.assignmentId) {
      void loadAssignmentDetail(selectedAssignment.assignmentId);
    }
  }, [loadAssignmentDetail, selectedAssignment?.assignmentId]);

  useEffect(() => {
    if (selectedAssignment?.employeeId && !mutation.replacementEmployeeId) {
      setMutation((current) => ({ ...current, replacementEmployeeId: selectedAssignment.employeeId }));
    }
  }, [mutation.replacementEmployeeId, selectedAssignment?.employeeId]);

  const columns: SortableColumn<DeliveryAssignmentRecord>[] = [
    {
      key: 'order',
      label: 'Order',
      sortable: true,
      accessor: (assignment) => assignment.orderId,
      render: (assignment) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-100">{assignment.orderId}</p>
          <p className="text-xs text-slate-400">{assignment.assignmentId}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-400">
            <span className="rounded-full border border-slate-700/60 bg-slate-900/40 px-2 py-1">{assignment.deliveryZone || 'Unzoned'}</span>
            <span className="rounded-full border border-slate-700/60 bg-slate-900/40 px-2 py-1 capitalize">{assignment.priority || 'normal'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      sortable: true,
      accessor: (assignment) => assignment.customerName,
      render: (assignment) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-100">{assignment.customerName}</p>
          <p className="text-xs text-slate-400">{assignment.customerPhone}</p>
        </div>
      ),
    },
    {
      key: 'agent',
      label: 'Agent',
      sortable: true,
      accessor: (assignment) => assignment.employeeId,
      render: (assignment) => {
        const agent = agentMap.get(assignment.employeeId);
        return (
          <div className="space-y-1">
            <p className="font-semibold text-slate-100">{agent?.fullName || assignment.employeeId}</p>
            <p className="text-xs text-slate-400">{agent?.city ? `${agent.city}, ${agent.state}` : 'Profile pending'}</p>
            {agent ? <DeliveryStatusBadge status={agent.status} online={agent.status === 'active' || agent.status === 'on_delivery'} /> : null}
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      accessor: (assignment) => assignment.status,
      render: (assignment) => (
        <div className="space-y-2">
          <DeliveryStatusBadge status={assignment.status} />
          <div className="h-2 overflow-hidden rounded-full bg-slate-700/60">
            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${deliveryProgressFromStatus(assignment.status).percent}%` }} />
          </div>
          <p className="text-xs text-slate-500">{deliveryProgressFromStatus(assignment.status).label} • {deliveryProgressFromStatus(assignment.status).percent}%</p>
        </div>
      ),
    },
    {
      key: 'cod',
      label: 'COD',
      sortable: true,
      accessor: (assignment) => assignment.codAmount || 0,
      render: (assignment) => (
        <div className="space-y-1 text-sm">
          <p className="text-slate-200">{assignment.isCOD ? formatCurrency(assignment.codAmount || 0) : 'Non-COD'}</p>
          <p className="text-xs text-slate-500">Created {formatDateTime(assignment.assignedAt)}</p>
        </div>
      ),
    },
  ];

  const emptyState = (
    <div className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-800/30 px-6 py-12 text-center text-slate-400">
      No assignments matched the current filters.
    </div>
  );

  const selectedTimeline = useMemo(() => buildTimelineEvents(selectedAssignment, assignmentLogs), [assignmentLogs, selectedAssignment]);

  const handleCreateAssignment = useCallback(async () => {
    setSubmitting(true);
    try {
      const payload = await fetchDeliveryAdmin<{ success: boolean; data: DeliveryAssignmentRecord }>(
        deliveryAdminRoutes.assignments,
        undefined,
        {
          method: 'POST',
          body: JSON.stringify({
            ...formData,
            codAmount: formData.isCOD ? Number(formData.codAmount) : undefined,
            adminId: 'admin-ui',
          }),
        },
      );

      const created = payload?.data || null;
      setNotice({
        title: 'Assignment created',
        message: `${formData.orderId} was assigned to ${formData.employeeId}.`,
        tone: 'emerald',
      });
      setFormData({
        orderId: '',
        employeeId: agents[0]?.employeeId || '',
        customerName: '',
        customerPhone: '',
        pickupAddress: '',
        deliveryAddress: '',
        deliveryZone: '',
        priority: 'normal',
        workloadNotes: '',
        estimatedDeliveryTime: '',
        isCOD: false,
        codAmount: '',
      });
      if (created) {
        setSelectedAssignment(created);
      }
      setShowForm(false);
      await loadAssignments();
    } catch (error) {
      setNotice({
        title: 'Create failed',
        message: error instanceof Error ? error.message : 'Unable to create assignment.',
        tone: 'rose',
      });
    } finally {
      setSubmitting(false);
    }
  }, [agents, formData, loadAssignments]);

  const handleMutation = useCallback(async (action: 'reassign' | 'delayed' | 'failed' | 'cancelled') => {
    if (!selectedAssignment) {
      return;
    }

    try {
      if (action === 'reassign') {
        if (!mutation.replacementEmployeeId) {
          throw new Error('Select a replacement agent first.');
        }

        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedAssignment.assignmentId}/reassign`, undefined, {
          method: 'PATCH',
          body: JSON.stringify({
            newEmployeeId: mutation.replacementEmployeeId,
            reason: mutation.statusReason,
            notes: mutation.statusNotes,
            adminId: 'admin-ui',
          }),
        });
      } else if (action === 'cancelled') {
        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedAssignment.assignmentId}`, undefined, {
          method: 'DELETE',
          body: JSON.stringify({
            reason: mutation.statusReason || 'Cancelled by admin',
            notes: mutation.statusNotes,
            adminId: 'admin-ui',
          }),
        });
      } else {
        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedAssignment.assignmentId}/status`, undefined, {
          method: 'PATCH',
          body: JSON.stringify({
            status: action,
            reason: mutation.statusReason,
            notes: mutation.statusNotes,
            adminId: 'admin-ui',
          }),
        });
      }

      setNotice({
        title: 'Assignment updated',
        message: `${selectedAssignment.assignmentId} was updated successfully.`,
        tone: 'emerald',
      });

      await loadAssignments();
      await loadAssignmentDetail(selectedAssignment.assignmentId);
    } catch (error) {
      setNotice({
        title: 'Update failed',
        message: error instanceof Error ? error.message : 'Unable to update the selected assignment.',
        tone: 'rose',
      });
    }
  }, [loadAssignmentDetail, loadAssignments, mutation.replacementEmployeeId, mutation.statusNotes, mutation.statusReason, selectedAssignment]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
            <ShieldAlert className="h-3.5 w-3.5" />
            Delivery assignment command
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-slate-100">Delivery Assignments</h1>
            <p className="max-w-3xl text-slate-400">Create assignments, inspect workload, and rewrite delivery ownership without leaving the operations console.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((value) => !value)}
          className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/20 px-5 py-3 text-sm font-semibold text-indigo-50 transition hover:bg-indigo-500/30"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Hide form' : 'New Assignment'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalStatusCard title="Assignments" value={totalCount} icon={<Package className="h-5 w-5" />} tone="blue" description="Current assignment records in the active queue" />
        <OperationalStatusCard title="COD backlog" value={summary.codBacklog} icon={<RotateCcw className="h-5 w-5" />} tone="yellow" description="Cash-on-delivery orders still in motion" />
        <OperationalStatusCard title="Priority load" value={summary.urgentAssignments} icon={<Truck className="h-5 w-5" />} tone="amber" description="High and urgent work queued for escalation" />
        <OperationalStatusCard title="Avg progress" value={`${summary.averageProgress.toFixed(1)}%`} icon={<Users className="h-5 w-5" />} tone="emerald" description="Average lifecycle completion across the page" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(360px,0.9fr)]">
        <div className="space-y-4">
          {showForm ? (
            <section className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">Create assignment</h2>
                  <p className="mt-1 text-sm text-slate-400">Use the operational metadata fields to make the assignment searchable downstream.</p>
                </div>
                <div className="rounded-full border border-slate-700/50 bg-slate-900/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Lifecycle data
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block text-sm font-medium text-slate-300">
                  Order ID
                  <input
                    value={formData.orderId}
                    onChange={(event) => setFormData((current) => ({ ...current, orderId: event.target.value }))}
                    placeholder="ORD-2026-001234"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300">
                  Employee
                  <select
                    value={formData.employeeId}
                    onChange={(event) => setFormData((current) => ({ ...current, employeeId: event.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="">Select agent</option>
                    {assignableAgents.map((agent) => (
                      <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-300">
                  Customer name
                  <input
                    value={formData.customerName}
                    onChange={(event) => setFormData((current) => ({ ...current, customerName: event.target.value }))}
                    placeholder="Customer name"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300">
                  Customer phone
                  <input
                    value={formData.customerPhone}
                    onChange={(event) => setFormData((current) => ({ ...current, customerPhone: event.target.value }))}
                    placeholder="Phone number"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300 md:col-span-2">
                  Pickup address
                  <textarea
                    value={formData.pickupAddress}
                    onChange={(event) => setFormData((current) => ({ ...current, pickupAddress: event.target.value }))}
                    rows={2}
                    placeholder="Full pickup location"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300 md:col-span-2">
                  Delivery address
                  <textarea
                    value={formData.deliveryAddress}
                    onChange={(event) => setFormData((current) => ({ ...current, deliveryAddress: event.target.value }))}
                    rows={2}
                    placeholder="Full delivery location"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300">
                  Delivery zone
                  <input
                    value={formData.deliveryZone}
                    onChange={(event) => setFormData((current) => ({ ...current, deliveryZone: event.target.value }))}
                    placeholder="Zone, cluster, or region"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300">
                  Priority
                  <select
                    value={formData.priority}
                    onChange={(event) => setFormData((current) => ({ ...current, priority: event.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>

                <label className="block text-sm font-medium text-slate-300 md:col-span-2">
                  Estimated delivery time
                  <input
                    value={formData.estimatedDeliveryTime}
                    onChange={(event) => setFormData((current) => ({ ...current, estimatedDeliveryTime: event.target.value }))}
                    placeholder="e.g. 45 mins or 2026-05-19 16:45"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="block text-sm font-medium text-slate-300 md:col-span-2">
                  Workload notes
                  <textarea
                    value={formData.workloadNotes}
                    onChange={(event) => setFormData((current) => ({ ...current, workloadNotes: event.target.value }))}
                    rows={3}
                    placeholder="Escalation, gate access, preferred drop-off, or workload context"
                    className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </label>

                <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 md:col-span-2">
                  <input
                    type="checkbox"
                    checked={formData.isCOD}
                    onChange={(event) => setFormData((current) => ({ ...current, isCOD: event.target.checked }))}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-700 text-indigo-600"
                  />
                  <span className="text-sm font-medium text-slate-200">Cash on delivery order</span>
                </label>

                {formData.isCOD ? (
                  <label className="block text-sm font-medium text-slate-300">
                    COD amount
                    <input
                      type="number"
                      value={formData.codAmount}
                      onChange={(event) => setFormData((current) => ({ ...current, codAmount: event.target.value }))}
                      placeholder="Amount to collect"
                      className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </label>
                ) : null}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleCreateAssignment()}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/20 px-5 py-3 text-sm font-semibold text-indigo-50 transition hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Creating...' : 'Create assignment'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-slate-700/50 bg-slate-900/40 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-900/70"
                >
                  Hide form
                </button>
              </div>
            </section>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
              <div className="flex items-center gap-3">
                <Package className="h-5 w-5 text-blue-300" />
                <h3 className="font-semibold text-slate-100">Assignment routing</h3>
              </div>
              <p className="mt-3 text-sm text-slate-400">Route work to the correct agent with searchable operational metadata and live audit logging.</p>
            </div>

            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-emerald-300" />
                <h3 className="font-semibold text-slate-100">Zone-aware dispatch</h3>
              </div>
              <p className="mt-3 text-sm text-slate-400">Use zones, priority, and ETA notes to keep assignments operationally consistent.</p>
            </div>

            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-amber-300" />
                <h3 className="font-semibold text-slate-100">Live workload</h3>
              </div>
              <p className="mt-3 text-sm text-slate-400">Inspect assignment activity, reassign stalled work, and track lifecycle transitions in real time.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 md:col-span-1">
              <Search className="h-4 w-4 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search orders, customers, agents"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
              <Filter className="h-4 w-4 text-slate-500" />
              <select
                value={filterStatus}
                onChange={(event) => {
                  setFilterStatus(event.target.value as StatusFilter);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
              >
                <option value="">All statuses</option>
                <option value="assigned">Assigned</option>
                <option value="accepted">Accepted</option>
                <option value="picked_up">Picked up</option>
                <option value="in_transit">In transit</option>
                <option value="near_destination">Near destination</option>
                <option value="delayed">Delayed</option>
                <option value="delivered">Delivered</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
              <User className="h-4 w-4 text-slate-500" />
              <select
                value={filterEmployee}
                onChange={(event) => {
                  setFilterEmployee(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
              >
                <option value="">All agents</option>
                {assignableAgents.map((agent) => (
                  <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
                ))}
              </select>
            </label>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-700/50 bg-slate-800/50 py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500" />
            </div>
          ) : (
            <AssignmentTable
              title="Assignment ledger"
              subtitle="Searchable records for current and historical delivery allocations"
              data={assignments}
              rowKey={(assignment) => assignment.assignmentId}
              columns={columns}
              emptyState={emptyState}
              onRowClick={(assignment) => {
                setSelectedAssignment(assignment);
                setMutation((current) => ({
                  ...current,
                  replacementEmployeeId: assignment.employeeId,
                  statusReason: assignment.failureReason || '',
                  statusNotes: assignment.workloadNotes || '',
                }));
              }}
              actions={(assignment) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedAssignment(assignment);
                      setMutation((current) => ({ ...current, replacementEmployeeId: assignment.employeeId }));
                    }}
                    className="rounded-lg border border-slate-700/60 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-200"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedAssignment(assignment);
                      setMutation((current) => ({ ...current, replacementEmployeeId: assignment.employeeId, statusReason: 'Manual reassignment' }));
                    }}
                    className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200"
                  >
                    Reassign
                  </button>
                </div>
              )}
            />
          )}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/50 px-4 py-3 text-sm text-slate-400">
            <span>Showing {assignments.length} of {totalCount} records on page {currentPage}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((value) => value + 1)}
                disabled={assignments.length < ITEMS_PER_PAGE}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <OperationalAlertCard title={notice.title} message={notice.message} tone={notice.tone} meta="Assignments, reassignments, and audit notes persist through the backend log trail." />

          {selectedAssignment ? (
            <AgentMonitoringCard
              employeeId={selectedAssignment.employeeId}
              fullName={agentMap.get(selectedAssignment.employeeId)?.fullName || selectedAssignment.employeeId}
              status={agentMap.get(selectedAssignment.employeeId)?.status || 'active'}
              city={agentMap.get(selectedAssignment.employeeId)?.city}
              state={agentMap.get(selectedAssignment.employeeId)?.state}
              assignedRegions={agentMap.get(selectedAssignment.employeeId)?.assignedRegions || []}
              currentAssignment={`${selectedAssignment.orderId} • ${statusLabel(selectedAssignment.status)}`}
              lastActiveAt={agentMap.get(selectedAssignment.employeeId)?.lastLoginAt || selectedAssignment.assignedAt}
              activeDuration={agentMap.get(selectedAssignment.employeeId)?.accountActivatedAt ? formatDateTime(agentMap.get(selectedAssignment.employeeId)?.accountActivatedAt) : 'N/A'}
              recentActivity={selectedAssignment.workloadNotes || selectedAssignment.deliveryZone || 'Operational assignment selected'}
              metricBadges={[
                { label: 'COD', value: selectedAssignment.isCOD ? formatCurrency(selectedAssignment.codAmount || 0) : 'Non-COD' },
                { label: 'Priority', value: selectedAssignment.priority || 'normal' },
                { label: 'Progress', value: `${deliveryProgressFromStatus(selectedAssignment.status).percent}%` },
                { label: 'Customer', value: selectedAssignment.customerName },
              ]}
            />
          ) : null}

          <DeliveryProgressTracker
            status={selectedAssignment?.status || 'assigned'}
            title="Assignment progress"
            subtitle={selectedAssignment ? `${selectedAssignment.orderId} • ${selectedAssignment.assignmentId}` : 'Select an assignment to inspect its lifecycle'}
            steps={selectedAssignment ? [
              { label: 'Created', description: `Assigned to ${selectedAssignment.employeeId}`, timestamp: selectedAssignment.assignedAt, completed: true },
              { label: 'Reassigned', description: selectedAssignment.reassignedFromEmployeeId || 'No reassignment yet', timestamp: selectedAssignment.reassignedAt, completed: Boolean(selectedAssignment.reassignedAt) },
              { label: 'In motion', description: 'Courier has started the route', timestamp: selectedAssignment.pickedUpAt, completed: ['accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed', 'delivered'].includes(selectedAssignment.status) },
              { label: 'Resolved', description: selectedAssignment.status === 'failed' ? selectedAssignment.failureReason || 'Marked as failed' : 'Delivered or closed', timestamp: selectedAssignment.deliveredAt || selectedAssignment.failedAt, completed: ['delivered', 'failed', 'cancelled'].includes(selectedAssignment.status) },
            ] : []}
            footer={selectedAssignment ? <p className="text-xs text-slate-500">Estimated delivery time: {selectedAssignment.estimatedDeliveryTime || 'Not configured'}</p> : null}
          />

          <DeliveryTimelineCard title="Assignment timeline" subtitle={selectedAssignment ? selectedAssignment.assignmentId : 'Select an assignment to see the audit trail'} events={selectedTimeline} emptyState={<div className="rounded-xl border border-dashed border-slate-700/60 px-4 py-6 text-sm text-slate-400">No assignment events recorded yet.</div>} />

          <section className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Assignment actions</h3>
                <p className="mt-1 text-sm text-slate-400">Reassign, delay, fail, or cancel the selected route while preserving the audit trail.</p>
              </div>
              <div className="rounded-full border border-slate-700/50 bg-slate-900/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                {selectedAssignment ? statusLabel(selectedAssignment.status) : 'No selection'}
              </div>
            </div>

            <div className="mt-4 grid gap-4">
              <label className="block text-sm font-medium text-slate-300">
                Replacement agent
                <select
                  value={mutation.replacementEmployeeId}
                  onChange={(event) => setMutation((current) => ({ ...current, replacementEmployeeId: event.target.value }))}
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  <option value="">Select agent</option>
                  {assignableAgents.map((agent) => (
                    <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-300">
                Reason
                <textarea
                  value={mutation.statusReason}
                  onChange={(event) => setMutation((current) => ({ ...current, statusReason: event.target.value }))}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Why are you changing ownership or lifecycle state?"
                />
              </label>

              <label className="block text-sm font-medium text-slate-300">
                Internal notes
                <textarea
                  value={mutation.statusNotes}
                  onChange={(event) => setMutation((current) => ({ ...current, statusNotes: event.target.value }))}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Operational notes, handoff context, customer concerns, and escalation remarks"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => void handleMutation('reassign')} disabled={!selectedAssignment || !mutation.replacementEmployeeId} className="rounded-xl border border-indigo-500/30 bg-indigo-500/20 px-4 py-3 text-sm font-semibold text-indigo-50 transition hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50">Reassign</button>
                <button type="button" onClick={() => void handleMutation('delayed')} disabled={!selectedAssignment} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-100 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50">Mark delayed</button>
                <button type="button" onClick={() => void handleMutation('failed')} disabled={!selectedAssignment} className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50">Mark failed</button>
                <button type="button" onClick={() => void handleMutation('cancelled')} disabled={!selectedAssignment} className="rounded-xl border border-slate-500/30 bg-slate-500/10 px-4 py-3 text-sm font-medium text-slate-100 transition hover:bg-slate-500/20 disabled:cursor-not-allowed disabled:opacity-50">Cancel</button>
              </div>
            </div>
          </section>

          {detailsLoading ? (
            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 text-sm text-slate-400">Loading assignment details...</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
