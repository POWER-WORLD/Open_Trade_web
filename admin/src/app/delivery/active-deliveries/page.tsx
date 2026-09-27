"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock3, Filter, MapPin, PhoneCall, Route, Search, ShieldAlert, Truck, User, Users, Package, RotateCcw, Ban } from 'lucide-react';
import { AssignmentTable } from '@/components/delivery/AssignmentTable';
import { AgentMonitoringCard } from '@/components/delivery/AgentMonitoringCard';
import { DeliveryProgressTracker } from '@/components/delivery/DeliveryProgressTracker';
import { DeliveryTimelineCard } from '@/components/delivery/DeliveryTimelineCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { OperationalStatusCard } from '@/components/delivery/OperationalStatusCard';
import { DeliveryStatusBadge } from '@/components/delivery/DeliveryStatusBadge';
import { deliveryAdminRoutes, deliveryProgressFromStatus, fetchDeliveryAdmin, formatCurrency, formatDateTime, statusLabel, toneForStatus, type OperationalTone } from '@/lib/deliveryAdmin';
import type { SortableColumn } from '@/components/ui/SortableTable';

interface ActiveDeliveryRecord {
  assignmentId: string;
  orderId: string;
  employeeId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: string;
  assignedAt: string;
  isCOD: boolean;
  codAmount?: number;
  deliveryZone?: string;
  priority?: string;
  estimatedDeliveryTime?: string;
  workloadNotes?: string;
  reassignedFromEmployeeId?: string;
  reassignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  failedAt?: string;
  failureReason?: string;
  failureAttempts?: number;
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
  online?: boolean;
}

interface AssignmentLogRecord {
  assignmentLogId?: string;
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

const ITEMS_PER_PAGE = 15;

function initials(agent?: DeliveryAgentRecord | null) {
  if (!agent) {
    return 'OT';
  }

  return agent.fullName
    .split(' ')
    .map((value) => value.trim().charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function timelineFromAssignment(assignment?: ActiveDeliveryRecord | null, logs: AssignmentLogRecord[] = []) {
  const events = logs.length > 0
    ? logs.slice().reverse().map((log) => ({
        label: log.action.replace(/_/g, ' '),
        description: `${log.reason}${log.previousEmployeeId ? ` • from ${log.previousEmployeeId}` : ''}`,
        timestamp: log.createdAt,
        status: log.newStatus,
        tone: toneForStatus(log.newStatus),
      }))
    : [];

  if (assignment) {
    const fallbackEvents = [
      { label: 'Assignment created', description: `Order ${assignment.orderId} assigned to ${assignment.employeeId}`, timestamp: assignment.assignedAt, status: 'assigned', tone: 'blue' as const },
      assignment.pickedUpAt ? { label: 'Picked up', description: 'Parcel collected from pickup location', timestamp: assignment.pickedUpAt, status: 'picked_up', tone: 'cyan' as const } : null,
      assignment.deliveredAt ? { label: 'Delivered', description: 'Completed delivery lifecycle', timestamp: assignment.deliveredAt, status: 'delivered', tone: 'emerald' as const } : null,
      assignment.failedAt ? { label: 'Failed', description: assignment.failureReason || 'Delivery failure recorded', timestamp: assignment.failedAt, status: 'failed', tone: 'rose' as const } : null,
    ].filter(Boolean) as Array<{ label: string; description?: string; timestamp?: string; status: string; tone: 'blue' | 'cyan' | 'emerald' | 'rose' }>;

    if (events.length === 0) {
      return fallbackEvents;
    }

    return events;
  }

  return events;
}

export default function ActiveDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<ActiveDeliveryRecord[]>([]);
  const [agents, setAgents] = useState<DeliveryAgentRecord[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<ActiveDeliveryRecord | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<DeliveryAgentRecord | null>(null);
  const [assignmentLogs, setAssignmentLogs] = useState<AssignmentLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [reassignEmployeeId, setReassignEmployeeId] = useState('');
  const [statusReason, setStatusReason] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [notice, setNotice] = useState<{ title: string; message: string; tone: OperationalTone }>({
    title: 'Live operations ready',
    message: 'Track ongoing delivery work, reassign stalled orders, and escalate delays from a single command panel.',
    tone: 'blue' as const,
  });

  const deferredSearch = useDeferredValue(searchQuery);

  const agentMap = useMemo(() => new Map(agents.map((agent) => [agent.employeeId, agent])), [agents]);

  const summary = useMemo(() => {
    const activeStatuses = ['assigned', 'accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed'];
    const activeCount = deliveries.filter((delivery) => activeStatuses.includes(delivery.status)).length;
    const delayedCount = deliveries.filter((delivery) => delivery.status === 'delayed').length;
    const codCount = deliveries.filter((delivery) => delivery.isCOD).length;
    const failedCount = deliveries.filter((delivery) => delivery.status === 'failed').length;
    const averageProgress = deliveries.length > 0
      ? deliveries.reduce((sum, delivery) => sum + deliveryProgressFromStatus(delivery.status).percent, 0) / deliveries.length
      : 0;

    return {
      activeCount,
      delayedCount,
      codCount,
      failedCount,
      averageProgress,
    };
  }, [deliveries]);

  const loadAgents = useCallback(async () => {
    try {
      const payload = await fetchDeliveryAdmin<{ data: { agents: DeliveryAgentRecord[] } }>(
        deliveryAdminRoutes.agents,
        { page: 1, limit: 200 },
      );

      setAgents(payload?.data?.agents || []);
    } catch (error) {
      console.error('Failed to fetch delivery agents:', error);
    }
  }, []);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { assignments: ActiveDeliveryRecord[]; total: number } }>(
        deliveryAdminRoutes.activeDeliveries,
        {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          status: filterStatus || undefined,
          employeeId: filterEmployee || undefined,
          q: deferredSearch || undefined,
        },
      );

      const rows = payload?.data?.assignments || [];
      setDeliveries(rows);
      setTotalCount(payload?.data?.total || 0);

      setSelectedDelivery((current) => {
        if (!current) {
          return rows[0] || null;
        }

        return rows.find((row) => row.assignmentId === current.assignmentId) || current;
      });
    } catch (error) {
      console.error('Failed to fetch active deliveries:', error);
      setNotice({
        title: 'Load failed',
        message: error instanceof Error ? error.message : 'Unable to load active deliveries.',
        tone: 'rose',
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, deferredSearch, filterEmployee, filterStatus]);

  const loadAssignmentDetail = useCallback(async (assignmentId: string) => {
    setDetailsLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { assignment: ActiveDeliveryRecord; logs: AssignmentLogRecord[] } }>(
        `${deliveryAdminRoutes.assignments}/${assignmentId}`,
      );

      const assignment = payload?.data?.assignment || null;
      const logs = payload?.data?.logs || [];
      setSelectedDelivery(assignment);
      setAssignmentLogs(logs);

      if (assignment?.employeeId) {
        const agent = agentMap.get(assignment.employeeId);
        if (agent) {
          setSelectedAgent(agent);
        } else {
          try {
            const agentPayload = await fetchDeliveryAdmin<{ data: { agent: DeliveryAgentRecord } }>(
              `${deliveryAdminRoutes.agents}/${assignment.employeeId}`,
            );
            setSelectedAgent(agentPayload?.data?.agent || null);
          } catch (agentError) {
            console.error('Failed to fetch selected agent:', agentError);
            setSelectedAgent(null);
          }
        }
      }

      setReassignEmployeeId((current) => current || assignment?.employeeId || '');
    } catch (error) {
      console.error('Failed to fetch assignment detail:', error);
      setAssignmentLogs([]);
    } finally {
      setDetailsLoading(false);
    }
  }, [agentMap]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    void loadDeliveries();
    const timer = setInterval(() => {
      void loadDeliveries();
    }, 30000);

    return () => clearInterval(timer);
  }, [loadDeliveries]);

  useEffect(() => {
    if (selectedDelivery?.assignmentId) {
      void loadAssignmentDetail(selectedDelivery.assignmentId);
    }
  }, [loadAssignmentDetail, selectedDelivery?.assignmentId]);

  useEffect(() => {
    if (!reassignEmployeeId && selectedDelivery?.employeeId) {
      setReassignEmployeeId(selectedDelivery.employeeId);
    }
  }, [reassignEmployeeId, selectedDelivery?.employeeId]);

  useEffect(() => {
    if (selectedDelivery) {
      setStatusReason(selectedDelivery.failureReason || '');
      setStatusNotes(selectedDelivery.workloadNotes || '');
    }
  }, [selectedDelivery]);

  const assignableAgents = useMemo(
    () => agents.filter((agent) => !['blocked', 'suspended'].includes(agent.status)),
    [agents],
  );

  const selectedTimeline = useMemo(() => timelineFromAssignment(selectedDelivery, assignmentLogs), [assignmentLogs, selectedDelivery]);

  const columns: SortableColumn<ActiveDeliveryRecord>[] = [
    {
      key: 'assignment',
      label: 'Assignment',
      sortable: true,
      accessor: (delivery) => delivery.orderId,
      render: (delivery) => (
        <div className="space-y-1">
          <p className="font-semibold text-zinc-900">{delivery.orderId}</p>
          <p className="text-xs text-zinc-500">{delivery.assignmentId}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-zinc-500">
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-medium text-zinc-700">
              {delivery.deliveryZone || 'Unzoned'}
            </span>
            {delivery.priority ? (
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-medium text-zinc-700 capitalize">
                {delivery.priority}
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: 'agent',
      label: 'Agent',
      sortable: true,
      accessor: (delivery) => delivery.employeeId,
      render: (delivery) => {
        const agent = agentMap.get(delivery.employeeId);
        return (
          <div className="space-y-1">
            <p className="font-semibold text-zinc-900">{agent?.fullName || delivery.employeeId}</p>
            <p className="text-xs text-zinc-500">{agent?.city ? `${agent.city}, ${agent.state}` : 'Agent profile pending'}</p>
            {agent ? <DeliveryStatusBadge status={agent.status} online={agent.online} /> : null}
          </div>
        );
      },
    },
    {
      key: 'route',
      label: 'Route',
      render: (delivery) => (
        <div className="space-y-2 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400">Pickup</p>
            <p className="text-zinc-800">{delivery.pickupAddress.slice(0, 72)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400">Delivery</p>
            <p className="text-zinc-800">{delivery.deliveryAddress.slice(0, 72)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'progress',
      label: 'Progress',
      sortable: true,
      accessor: (delivery) => deliveryProgressFromStatus(delivery.status).percent,
      render: (delivery) => {
        const snapshot = deliveryProgressFromStatus(delivery.status);

        return (
          <div className="space-y-2">
            <DeliveryStatusBadge status={delivery.status} />
            <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
              <div className="h-full rounded-full bg-zinc-900" style={{ width: `${snapshot.percent}%` }} />
            </div>
            <p className="text-xs text-zinc-400">{snapshot.label} • {snapshot.percent}%</p>
          </div>
        );
      },
    },
    {
      key: 'cod',
      label: 'COD',
      sortable: true,
      accessor: (delivery) => delivery.codAmount || 0,
      render: (delivery) => (
        <div className="space-y-1 text-sm">
          <p className="text-zinc-800">{delivery.isCOD ? formatCurrency(delivery.codAmount || 0) : 'Non-COD'}</p>
          <p className="text-xs text-zinc-400">Assigned {formatDateTime(delivery.assignedAt)}</p>
        </div>
      ),
    },
  ];

  const emptyState = (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-12 text-center text-zinc-500">
      No active deliveries matched the current filter.
    </div>
  );

  const handleAction = useCallback(async (action: 'reassign' | 'delayed' | 'failed' | 'cancelled') => {
    if (!selectedDelivery) {
      return;
    }

    setUpdating(true);
    try {
      if (action === 'reassign') {
        if (!reassignEmployeeId) {
          throw new Error('Select a replacement agent first.');
        }

        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedDelivery.assignmentId}/reassign`, undefined, {
          method: 'PATCH',
          body: JSON.stringify({
            newEmployeeId: reassignEmployeeId,
            reason: statusReason,
            notes: statusNotes,
            adminId: 'admin-ui',
          }),
        });
      } else if (action === 'cancelled') {
        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedDelivery.assignmentId}`, undefined, {
          method: 'DELETE',
          body: JSON.stringify({
            reason: statusReason || 'Cancelled by admin',
            notes: statusNotes,
            adminId: 'admin-ui',
          }),
        });
      } else {
        await fetchDeliveryAdmin(`${deliveryAdminRoutes.assignments}/${selectedDelivery.assignmentId}/status`, undefined, {
          method: 'PATCH',
          body: JSON.stringify({
            status: action,
            reason: statusReason,
            notes: statusNotes,
            adminId: 'admin-ui',
          }),
        });
      }

      setNotice({
        title: 'Delivery updated',
        message: action === 'reassign'
          ? `Assignment ${selectedDelivery.assignmentId} was reassigned successfully.`
          : `Assignment ${selectedDelivery.assignmentId} marked as ${action}.`,
        tone: 'emerald',
      });

      await loadDeliveries();
      await loadAssignmentDetail(selectedDelivery.assignmentId);
    } catch (error) {
      setNotice({
        title: 'Update failed',
        message: error instanceof Error ? error.message : 'The delivery could not be updated.',
        tone: 'rose',
      });
    } finally {
      setUpdating(false);
    }
  }, [loadAssignmentDetail, loadDeliveries, reassignEmployeeId, selectedDelivery, statusNotes, statusReason]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-800">
          <Truck className="h-3.5 w-3.5" />
          Real-time delivery operations
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">Active Deliveries</h1>
          <p className="max-w-3xl text-sm text-zinc-500">Monitor live delivery status, progress, and agent workload across the operational queue.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <OperationalStatusCard
          title="Active queue"
          value={summary.activeCount}
          icon={<Package className="h-5 w-5" />}
          tone="blue"
          description="Deliveries currently in motion"
        />
        <OperationalStatusCard
          title="Delayed"
          value={summary.delayedCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
          description="Orders requiring escalation"
        />
        <OperationalStatusCard
          title="COD orders"
          value={summary.codCount}
          icon={<RotateCcw className="h-5 w-5" />}
          tone="yellow"
          description="Cash-on-delivery transactions"
        />
        <OperationalStatusCard
          title="Failed"
          value={summary.failedCount}
          icon={<Ban className="h-5 w-5" />}
          tone="rose"
          description="Deliveries that need review"
        />
        <OperationalStatusCard
          title="Avg progress"
          value={`${summary.averageProgress.toFixed(1)}%`}
          icon={<Clock3 className="h-5 w-5" />}
          tone="emerald"
          description="Average completion across the active queue"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm md:col-span-1">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search orders, customers, agents, addresses"
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
          <Filter className="h-4 w-4 text-zinc-400" />
          <select
            value={filterStatus}
            onChange={(event) => {
              setFilterStatus(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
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
          </select>
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
          <User className="h-4 w-4 text-zinc-400" />
          <select
            value={filterEmployee}
            onChange={(event) => {
              setFilterEmployee(event.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
          >
            <option value="">All agents</option>
            {agents.map((agent) => (
              <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)]">
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-zinc-200 bg-white py-16 shadow-sm">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
            </div>
          ) : (
            <AssignmentTable
              title="Active delivery queue"
              subtitle="Orders currently in flight, late, or completed during the current operational window"
              data={deliveries}
              rowKey={(delivery) => delivery.assignmentId}
              columns={columns}
              emptyState={emptyState}
              onRowClick={(delivery) => {
                setSelectedDelivery(delivery);
                setReassignEmployeeId(delivery.employeeId);
              }}
              actions={(delivery) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedDelivery(delivery);
                      setReassignEmployeeId(delivery.employeeId);
                      setStatusReason('Manual reassignment');
                    }}
                    className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-black transition cursor-pointer shadow-xs"
                  >
                    Reassign
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedDelivery(delivery);
                      setStatusReason('Delivery marked delayed by admin');
                    }}
                    className="rounded-lg border border-zinc-200 bg-zinc-100 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 transition cursor-pointer"
                  >
                    Delayed
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedDelivery(delivery);
                      setStatusReason('Failed delivery escalation');
                    }}
                    className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition cursor-pointer shadow-xs"
                  >
                    Failed
                  </button>
                </div>
              )}
            />
          )}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs sm:text-sm text-zinc-600 shadow-sm">
            <span>
              Showing {deliveries.length} of {totalCount} records on page {currentPage}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 shadow-xs cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((value) => value + 1)}
                disabled={deliveries.length < ITEMS_PER_PAGE}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 shadow-xs cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:hidden">
            {deliveries.map((delivery) => (
              <article key={delivery.assignmentId} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">{delivery.orderId}</p>
                    <p className="mt-1 text-xs text-zinc-500">{delivery.assignmentId}</p>
                  </div>
                  <DeliveryStatusBadge status={delivery.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-zinc-400">Agent</p>
                    <p className="text-zinc-800">{agentMap.get(delivery.employeeId)?.fullName || delivery.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">COD</p>
                    <p className="text-zinc-800">{delivery.isCOD ? formatCurrency(delivery.codAmount || 0) : 'Non-COD'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Priority</p>
                    <p className="text-zinc-800 capitalize">{delivery.priority || 'normal'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Progress</p>
                    <p className="text-zinc-800">{deliveryProgressFromStatus(delivery.status).percent}%</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setSelectedDelivery(delivery)} className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer shadow-xs">
                    Details
                  </button>
                  <button type="button" onClick={() => { setSelectedDelivery(delivery); setReassignEmployeeId(delivery.employeeId); }} className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black cursor-pointer shadow-sm">
                    Reassign
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <OperationalAlertCard
            title={notice.title}
            message={notice.message}
            tone={notice.tone}
            meta="Auto-refresh every 30 seconds"
          />

          {selectedDelivery ? (
            <AgentMonitoringCard
              employeeId={selectedDelivery.employeeId}
              fullName={selectedAgent?.fullName || selectedDelivery.employeeId}
              status={selectedAgent?.status || 'active'}
              city={selectedAgent?.city}
              state={selectedAgent?.state}
              assignedRegions={selectedAgent?.assignedRegions || []}
              currentAssignment={`Order ${selectedDelivery.orderId} • ${statusLabel(selectedDelivery.status)}`}
              lastActiveAt={selectedAgent?.lastLoginAt || selectedDelivery.assignedAt}
              activeDuration={selectedAgent?.accountActivatedAt ? formatDateTime(selectedAgent.accountActivatedAt) : 'N/A'}
              recentActivity={selectedDelivery.workloadNotes || selectedDelivery.deliveryZone || 'Operational assignment selected'}
              metricBadges={[
                { label: 'Completed', value: selectedAgent?.completedDeliveries || 0 },
                { label: 'Failed', value: selectedAgent?.failedDeliveries || 0 },
                { label: 'Rating', value: `${selectedAgent?.customerRating?.toFixed(1) || '0.0'}` },
                { label: 'COD', value: selectedDelivery.isCOD ? formatCurrency(selectedDelivery.codAmount || 0) : 'N/A' },
              ]}
            />
          ) : null}

          <DeliveryProgressTracker
            status={selectedDelivery?.status || 'assigned'}
            title="Live delivery progress"
            subtitle={selectedDelivery ? `${selectedDelivery.orderId} • ${selectedDelivery.assignmentId}` : 'Select a delivery to inspect the route timeline'}
            steps={selectedDelivery ? [
              {
                label: 'Assigned',
                description: `Agent ${selectedDelivery.employeeId} received the route`,
                timestamp: selectedDelivery.assignedAt,
                completed: true,
              },
              {
                label: 'Picked up',
                description: 'Package collected from the origin point',
                timestamp: selectedDelivery.pickedUpAt,
                completed: Boolean(selectedDelivery.pickedUpAt),
              },
              {
                label: 'In progress',
                description: 'Courier is moving through the route',
                timestamp: selectedDelivery.reassignedAt || selectedDelivery.pickedUpAt,
                completed: ['accepted', 'picked_up', 'in_transit', 'near_destination', 'delayed', 'delivered'].includes(selectedDelivery.status),
              },
              {
                label: 'Resolved',
                description: selectedDelivery.status === 'failed' ? selectedDelivery.failureReason || 'Failure recorded' : 'Route closed successfully',
                timestamp: selectedDelivery.deliveredAt || selectedDelivery.failedAt,
                completed: ['delivered', 'failed'].includes(selectedDelivery.status),
              },
            ] : []}
            footer={selectedDelivery ? <p className="text-xs text-zinc-400">Estimated delivery time: {selectedDelivery.estimatedDeliveryTime || 'Not configured'}</p> : null}
          />

          <DeliveryTimelineCard
            title="Delivery event timeline"
            subtitle={selectedDelivery ? `Assignment ${selectedDelivery.assignmentId}` : 'Select a delivery to see its lifecycle'}
            events={selectedTimeline}
            emptyState={<div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No delivery events recorded yet.</div>}
          />

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Operational actions</h3>
                <p className="mt-1 text-sm text-zinc-500">Reassign stalled orders, escalate delays, or remove a delivery from the active queue.</p>
              </div>
              <div className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-700">
                {selectedDelivery ? statusLabel(selectedDelivery.status) : 'No selection'}
              </div>
            </div>

            <label className="block text-sm font-medium text-zinc-700">
              Replacement agent
              <select
                value={reassignEmployeeId}
                onChange={(event) => setReassignEmployeeId(event.target.value)}
                className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 cursor-pointer"
              >
                <option value="">Select agent</option>
                {assignableAgents.map((agent) => (
                  <option key={agent.employeeId} value={agent.employeeId}>
                    {agent.employeeId} • {agent.fullName} • {agent.status}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3 text-xs text-zinc-600">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                <p className="uppercase tracking-wide text-zinc-400">Route</p>
                <p className="mt-1 font-medium text-zinc-800">{selectedDelivery?.deliveryZone || 'No delivery zone set'}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                <p className="uppercase tracking-wide text-zinc-400">Priority</p>
                <p className="mt-1 font-medium text-zinc-800 capitalize">{selectedDelivery?.priority || 'normal'}</p>
              </div>
            </div>

            <label className="block text-sm font-medium text-zinc-700">
              Operational reason
              <textarea
                value={statusReason}
                onChange={(event) => setStatusReason(event.target.value)}
                rows={3}
                className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
                placeholder="Explain the reassignment, delay escalation, or failure condition"
              />
            </label>

            <label className="block text-sm font-medium text-zinc-700">
              Internal notes
              <textarea
                value={statusNotes}
                onChange={(event) => setStatusNotes(event.target.value)}
                rows={3}
                className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
                placeholder="Write escalation guidance, contact notes, or audit remarks"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleAction('reassign')}
                disabled={!selectedDelivery || !reassignEmployeeId || updating}
                className="rounded-xl bg-zinc-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {updating ? 'Applying...' : 'Reassign'}
              </button>
              <button
                type="button"
                onClick={() => void handleAction('delayed')}
                disabled={!selectedDelivery || updating}
                className="rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Mark delayed
              </button>
              <button
                type="button"
                onClick={() => void handleAction('failed')}
                disabled={!selectedDelivery || updating}
                className="rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Mark failed
              </button>
              <button
                type="button"
                onClick={() => void handleAction('cancelled')}
                disabled={!selectedDelivery || updating}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-xs"
              >
                Cancel
              </button>
            </div>
          </section>

          {selectedAgent?.phone ? (
            <OperationalAlertCard
              title="Contact agent"
              message={`Use the direct line for ${selectedAgent.fullName} when delay escalation requires live coordination.`}
              tone="slate"
              meta={selectedAgent.phone}
              actionLabel="Call agent"
              onAction={() => {
                if (selectedAgent.phone) {
                  window.open(`tel:${selectedAgent.phone}`);
                }
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
