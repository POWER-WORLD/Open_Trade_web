"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BanknoteArrowUp, Clock3, Filter, RefreshCcw, Search, ShieldAlert, SplitSquareHorizontal, Users, Wallet } from 'lucide-react';
import { AssignmentTable } from '@/components/delivery/AssignmentTable';
import { CODSummaryCard } from '@/components/delivery/CODSummaryCard';
import { DeliveryTimelineCard } from '@/components/delivery/DeliveryTimelineCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { OperationalStatusCard } from '@/components/delivery/OperationalStatusCard';
import { DeliveryStatusBadge } from '@/components/delivery/DeliveryStatusBadge';
import { deliveryAdminRoutes, fetchDeliveryAdmin, formatCurrency, formatDateTime, statusLabel, type OperationalTone } from '@/lib/deliveryAdmin';
import type { SortableColumn } from '@/components/ui/SortableTable';

interface CODSummaryPayload {
  summary: {
    totalDue: number;
    totalCollected: number;
    pending: number;
    pendingCount: number;
    settledCount: number;
    collectedCount: number;
    flaggedCount: number;
    averageTicket: number;
    settlementRate: number;
  };
}

interface CODAssignmentRecord {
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
  codSettlementStatus?: string;
  codSettlementBatchId?: string;
  codSettledAt?: string | null;
  codSettlementNotes?: string;
  deliveryZone?: string;
  priority?: string;
  estimatedDeliveryTime?: string;
  assignedAt: string;
  workloadNotes?: string;
}

interface DeliveryAgentRecord {
  _id: string;
  employeeId: string;
  fullName: string;
  status: string;
  city: string;
  state: string;
}

interface CODSettlementBatch {
  settlementBatchId: string;
  assignmentIds: string[];
  employeeId?: string | null;
  status: string;
  totalAmount: number;
  settledCount: number;
  notes: string;
  processedBy: string;
  processedAt: string;
  createdAt: string;
  updatedAt: string;
}

type SettlementFilter = 'all' | 'pending' | 'settled' | 'flagged';

function settlementBadge(status?: string) {
  const normalized = String(status || 'pending').toLowerCase();

  if (normalized === 'settled') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200';
  }

  if (normalized === 'flagged') {
    return 'border-rose-500/30 bg-rose-500/10 text-rose-200';
  }

  return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
}

export default function CODManagementPage() {
  const [summary, setSummary] = useState<CODSummaryPayload['summary']>({
    totalDue: 0,
    totalCollected: 0,
    pending: 0,
    pendingCount: 0,
    settledCount: 0,
    collectedCount: 0,
    flaggedCount: 0,
    averageTicket: 0,
    settlementRate: 0,
  });
  const [assignments, setAssignments] = useState<CODAssignmentRecord[]>([]);
  const [settlements, setSettlements] = useState<CODSettlementBatch[]>([]);
  const [agents, setAgents] = useState<DeliveryAgentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [settlementLoading, setSettlementLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterAssignmentStatus, setFilterAssignmentStatus] = useState('');
  const [filterSettlementState, setFilterSettlementState] = useState<SettlementFilter>('all');
  const [settlementPage, setSettlementPage] = useState(1);
  const [settlementTotal, setSettlementTotal] = useState(0);
  const [selectedAssignmentIds, setSelectedAssignmentIds] = useState<string[]>([]);
  const [selectedSettlementId, setSelectedSettlementId] = useState('');
  const [notice, setNotice] = useState<{ title: string; message: string; tone: OperationalTone }>({
    title: 'COD settlement desk',
    message: 'Review pending cash deliveries, process settlement batches, and track reconciliation health in one place.',
    tone: 'blue' as const,
  });

  const deferredSearch = useDeferredValue(searchQuery);

  const agentMap = useMemo(() => new Map(agents.map((agent) => [agent.employeeId, agent])), [agents]);

  const codAssignments = useMemo(() => assignments.filter((assignment) => assignment.isCOD), [assignments]);

  const filteredAssignments = useMemo(() => {
    return codAssignments.filter((assignment) => {
      if (filterEmployee && assignment.employeeId !== filterEmployee) {
        return false;
      }

      if (filterAssignmentStatus && assignment.status !== filterAssignmentStatus) {
        return false;
      }

      if (filterSettlementState !== 'all') {
        const settlementState = String(assignment.codSettlementStatus || 'pending').toLowerCase();
        if (settlementState !== filterSettlementState) {
          return false;
        }
      }

      const query = deferredSearch.trim().toLowerCase();
      if (!query) {
        return true;
      }

      return [
        assignment.assignmentId,
        assignment.orderId,
        assignment.employeeId,
        assignment.customerName,
        assignment.customerPhone,
        assignment.pickupAddress,
        assignment.deliveryAddress,
        assignment.deliveryZone,
        assignment.priority,
      ].some((value) => String(value || '').toLowerCase().includes(query));
    });
  }, [codAssignments, deferredSearch, filterAssignmentStatus, filterEmployee, filterSettlementState]);

  const pendingQueue = useMemo(() => filteredAssignments.filter((assignment) => String(assignment.codSettlementStatus || 'pending') !== 'settled'), [filteredAssignments]);

  const settlementColumns: SortableColumn<CODSettlementBatch>[] = [
    {
      key: 'batch',
      label: 'Batch',
      sortable: true,
      accessor: (batch) => batch.settlementBatchId,
      render: (batch) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-100">{batch.settlementBatchId}</p>
          <p className="text-xs text-slate-400">{batch.processedBy}</p>
        </div>
      ),
    },
    {
      key: 'employee',
      label: 'Agent',
      sortable: true,
      accessor: (batch) => batch.employeeId || '',
      render: (batch) => {
        const agent = batch.employeeId ? agentMap.get(batch.employeeId) : null;
        return (
          <div className="space-y-1">
            <p className="font-semibold text-slate-100">{agent?.fullName || batch.employeeId || 'All agents'}</p>
            <p className="text-xs text-slate-400">{agent ? `${agent.city}, ${agent.state}` : 'Batch settlement'}</p>
          </div>
        );
      },
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      accessor: (batch) => batch.totalAmount,
      render: (batch) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-100">{formatCurrency(batch.totalAmount)}</p>
          <p className="text-xs text-slate-500">{batch.settledCount} assignments</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      accessor: (batch) => batch.status,
      render: (batch) => (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${settlementBadge(batch.status)}`}>
          {batch.status}
        </span>
      ),
    },
    {
      key: 'processedAt',
      label: 'Processed',
      sortable: true,
      accessor: (batch) => batch.processedAt,
      render: (batch) => (
        <div className="space-y-1 text-sm">
          <p className="text-slate-200">{formatDateTime(batch.processedAt)}</p>
          <p className="text-xs text-slate-500">{batch.notes}</p>
        </div>
      ),
    },
  ];

  const assignmentColumns: SortableColumn<CODAssignmentRecord>[] = [
    {
      key: 'order',
      label: 'Order',
      sortable: true,
      accessor: (assignment) => assignment.orderId,
      render: (assignment) => (
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={selectedAssignmentIds.includes(assignment.assignmentId)}
            onChange={() => {
              setSelectedAssignmentIds((current) => current.includes(assignment.assignmentId)
                ? current.filter((id) => id !== assignment.assignmentId)
                : [...current, assignment.assignmentId]);
            }}
            className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-700 text-indigo-600"
          />
          <div className="space-y-1">
            <p className="font-semibold text-slate-100">{assignment.orderId}</p>
            <p className="text-xs text-slate-400">{assignment.assignmentId}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-400">
              <span className="rounded-full border border-slate-700/60 bg-slate-900/40 px-2 py-1">{assignment.deliveryZone || 'Unzoned'}</span>
              <span className="rounded-full border border-slate-700/60 bg-slate-900/40 px-2 py-1 capitalize">{assignment.priority || 'normal'}</span>
            </div>
          </div>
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
            <p className="text-xs text-slate-400">{agent ? `${agent.city}, ${agent.state}` : 'Profile pending'}</p>
            {agent ? <DeliveryStatusBadge status={agent.status} online={agent.status === 'active' || agent.status === 'on_delivery'} /> : null}
          </div>
        );
      },
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      accessor: (assignment) => assignment.codAmount || 0,
      render: (assignment) => (
        <div className="space-y-1">
          <p className="font-semibold text-slate-100">{formatCurrency(assignment.codAmount || 0)}</p>
          <p className="text-xs text-slate-500">{formatDateTime(assignment.assignedAt)}</p>
        </div>
      ),
    },
    {
      key: 'delivery',
      label: 'Delivery',
      render: (assignment) => (
        <div className="space-y-1 text-sm">
          <p className="text-slate-200">{assignment.customerName}</p>
          <p className="text-xs text-slate-400">{assignment.customerPhone}</p>
          <p className="text-xs text-slate-500">{assignment.estimatedDeliveryTime || 'ETA pending'}</p>
        </div>
      ),
    },
    {
      key: 'settlement',
      label: 'Settlement',
      sortable: true,
      accessor: (assignment) => String(assignment.codSettlementStatus || 'pending'),
      render: (assignment) => (
        <div className="space-y-2">
          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${settlementBadge(assignment.codSettlementStatus)}`}>
            {assignment.codSettlementStatus || 'pending'}
          </span>
          <p className="text-xs text-slate-500">{assignment.codSettledAt ? `Settled ${formatDateTime(assignment.codSettledAt)}` : 'Awaiting settlement'}</p>
        </div>
      ),
    },
  ];

  const assignmentEmptyState = (
    <div className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-800/30 px-6 py-12 text-center text-slate-400">
      No COD assignments matched the current filters.
    </div>
  );

  const settlementEmptyState = (
    <div className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-800/30 px-6 py-10 text-center text-slate-400">
      No settlement batches available for the selected filters.
    </div>
  );

  const loadCODDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryPayload, assignmentsPayload, agentsPayload] = await Promise.all([
        fetchDeliveryAdmin<{ data: CODSummaryPayload }>(deliveryAdminRoutes.codStatus, { employeeId: filterEmployee || undefined }),
        fetchDeliveryAdmin<{ data: { assignments: CODAssignmentRecord[] } }>(deliveryAdminRoutes.assignments, {
          page: 1,
          limit: 200,
          employeeId: filterEmployee || undefined,
          status: filterAssignmentStatus || undefined,
          q: deferredSearch || undefined,
        }),
        fetchDeliveryAdmin<{ data: { agents: DeliveryAgentRecord[] } }>(deliveryAdminRoutes.agents, { page: 1, limit: 200 }),
      ]);

      setSummary(summaryPayload?.data?.summary || {
        totalDue: 0,
        totalCollected: 0,
        pending: 0,
        pendingCount: 0,
        settledCount: 0,
        collectedCount: 0,
        flaggedCount: 0,
        averageTicket: 0,
        settlementRate: 0,
      });
      setAssignments(assignmentsPayload?.data?.assignments || []);
      setAgents(agentsPayload?.data?.agents || []);

      if (!filterEmployee && agentsPayload?.data?.agents?.[0]) {
        setFilterEmployee(agentsPayload.data.agents[0].employeeId);
      }
    } catch (error) {
      console.error('Failed to load COD dashboard:', error);
      setNotice({
        title: 'Load failed',
        message: error instanceof Error ? error.message : 'Unable to load COD summary and queue data.',
        tone: 'rose',
      });
    } finally {
      setLoading(false);
    }
  }, [deferredSearch, filterAssignmentStatus, filterEmployee]);

  const loadSettlementHistory = useCallback(async () => {
    setSettlementLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { settlements: CODSettlementBatch[]; total: number } }>(deliveryAdminRoutes.codSettlements, {
        page: settlementPage,
        limit: 12,
        employeeId: filterEmployee || undefined,
        status: filterSettlementState === 'all' ? undefined : filterSettlementState,
        q: deferredSearch || undefined,
      });

      setSettlements(payload?.data?.settlements || []);
      setSettlementTotal(payload?.data?.total || 0);
    } catch (error) {
      console.error('Failed to load settlement history:', error);
      setSettlements([]);
    } finally {
      setSettlementLoading(false);
    }
  }, [deferredSearch, filterEmployee, filterSettlementState, settlementPage]);

  useEffect(() => {
    void loadCODDashboard();
  }, [loadCODDashboard]);

  useEffect(() => {
    void loadSettlementHistory();
  }, [loadSettlementHistory]);

  const processSettlement = useCallback(async (status: 'settled' | 'flagged', assignmentIds: string[], employeeId?: string) => {
    if (assignmentIds.length === 0 && !employeeId) {
      setNotice({
        title: 'Selection required',
        message: 'Select at least one COD assignment or choose an employee backlog to process.',
        tone: 'amber',
      });
      return;
    }

    setProcessing(true);
    try {
      await fetchDeliveryAdmin(deliveryAdminRoutes.codSettlementProcess, undefined, {
        method: 'POST',
        body: JSON.stringify({
          assignmentIds,
          employeeId,
          status,
          notes: status === 'flagged' ? 'Flagged for COD reconciliation review' : 'Batch settled via admin console',
          adminId: 'admin-ui',
        }),
      });

      setNotice({
        title: 'COD batch processed',
        message: status === 'flagged'
          ? 'The selected COD records were flagged for follow-up.'
          : 'The selected COD records were settled and written to the batch log.',
        tone: 'emerald',
      });
      setSelectedAssignmentIds([]);
      await loadCODDashboard();
      await loadSettlementHistory();
    } catch (error) {
      setNotice({
        title: 'Processing failed',
        message: error instanceof Error ? error.message : 'Unable to process the COD batch.',
        tone: 'rose',
      });
    } finally {
      setProcessing(false);
    }
  }, [loadCODDashboard, loadSettlementHistory]);

  const workflowEvents = [
    { label: 'Order captured', description: 'Customer chose cash on delivery at checkout', status: 'pending', tone: 'blue' as const },
    { label: 'Cash collected', description: 'Delivery agent confirmed the cash handoff', status: 'accepted', tone: 'cyan' as const },
    { label: 'Settlement queued', description: 'Finance review or reconciliation window', status: 'pending_settlement', tone: 'yellow' as const },
    { label: 'Batch closed', description: 'Amount written to settlement history', status: 'settled', tone: 'emerald' as const },
  ];

  const settlementPages = Math.max(1, Math.ceil(settlementTotal / 12));

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-yellow-200">
          <ShieldAlert className="h-3.5 w-3.5" />
          COD settlement control
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-slate-100">COD Management</h1>
          <p className="max-w-3xl text-slate-400">Track cash-on-delivery collections, settle batches, and audit reconciliation history with a live operational workflow.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CODSummaryCard label="Total due" value={formatCurrency(summary.totalDue)} type="amount" percentage={summary.settlementRate} />
        <CODSummaryCard label="Collected" value={formatCurrency(summary.totalCollected)} type="collected" percentage={summary.settlementRate} />
        <CODSummaryCard label="Pending" value={formatCurrency(summary.pending)} type="pending" percentage={100 - summary.settlementRate} />
        <CODSummaryCard label="Settled orders" value={summary.settledCount} type="settled" percentage={summary.settlementRate} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <OperationalStatusCard
          title="Average ticket"
          value={formatCurrency(summary.averageTicket)}
          icon={<Wallet className="h-5 w-5" />}
          tone="emerald"
          description="Average cash-on-delivery order value"
        />
        <OperationalStatusCard
          title="Pending queue"
          value={summary.pendingCount}
          icon={<Clock3 className="h-5 w-5" />}
          tone="amber"
          description="Orders awaiting reconciliation"
        />
        <OperationalStatusCard
          title="Flagged records"
          value={summary.flaggedCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="rose"
          description="Batch items requiring manual review"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(360px,0.9fr)]">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4 md:grid-cols-3">
            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 md:col-span-1">
              <Search className="h-4 w-4 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search orders, customers, agents"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
              <Filter className="h-4 w-4 text-slate-500" />
              <select
                value={filterEmployee}
                onChange={(event) => setFilterEmployee(event.target.value)}
                className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
              >
                <option value="">All agents</option>
                {agents.map((agent) => (
                  <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
              <SplitSquareHorizontal className="h-4 w-4 text-slate-500" />
              <select
                value={filterSettlementState}
                onChange={(event) => setFilterSettlementState(event.target.value as SettlementFilter)}
                className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
              >
                <option value="all">All settlement states</option>
                <option value="pending">Pending</option>
                <option value="settled">Settled</option>
                <option value="flagged">Flagged</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <OperationalAlertCard
              title={notice.title}
              message={notice.message}
              tone={notice.tone}
              meta="COD settlement batches are persisted to MongoDB and reflected in the summary above."
            />
            <OperationalAlertCard
              title="Processing shortcuts"
              message="Use the current queue selection or an employee backlog to close settlement batches quickly."
              tone="cyan"
              meta={`${pendingQueue.length} visible pending COD rows`}
            />
          </div>

          <AssignmentTable
            title="COD queue"
            subtitle="Pending and settled cash-on-delivery deliveries in the current operational slice"
            data={filteredAssignments}
            rowKey={(assignment) => assignment.assignmentId}
            columns={assignmentColumns}
            emptyState={assignmentEmptyState}
            summary={
              <div className="flex items-center gap-2 rounded-full border border-slate-700/50 bg-slate-900/40 px-3 py-1 text-xs text-slate-400">
                <Users className="h-3.5 w-3.5" />
                {selectedAssignmentIds.length} selected
              </div>
            }
            onRowClick={(assignment) => {
              setSelectedAssignmentIds((current) => current.includes(assignment.assignmentId) ? current : [...current, assignment.assignmentId]);
            }}
            actions={(assignment) => (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedAssignmentIds((current) => current.includes(assignment.assignmentId) ? current.filter((id) => id !== assignment.assignmentId) : [...current, assignment.assignmentId]);
                  }}
                  className="rounded-lg border border-slate-700/60 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-200"
                >
                  {selectedAssignmentIds.includes(assignment.assignmentId) ? 'Unselect' : 'Select'}
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedSettlementId(assignment.codSettlementBatchId || '');
                  }}
                  className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200"
                >
                  Inspect
                </button>
              </div>
            )}
          />

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/50 px-4 py-3 text-sm text-slate-400">
            <span>{filteredAssignments.length} COD rows visible</span>
            <button
              type="button"
              onClick={() => setSelectedAssignmentIds(filteredAssignments.filter((assignment) => String(assignment.codSettlementStatus || 'pending') !== 'settled').map((assignment) => assignment.assignmentId))}
              className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200"
            >
              Select visible pending
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <DeliveryTimelineCard
            title="Settlement flow"
            subtitle="The lifecycle applied to every cash-on-delivery order"
            events={workflowEvents}
          />

          <section className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Batch processing</h3>
                <p className="mt-1 text-sm text-slate-400">Process selected rows or the current backlog for one employee.</p>
              </div>
              <button
                type="button"
                onClick={() => void loadCODDashboard()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            <label className="block text-sm font-medium text-slate-300">
              Settlement agent
              <select
                value={filterEmployee}
                onChange={(event) => setFilterEmployee(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="">All agents</option>
                {agents.map((agent) => (
                  <option key={agent.employeeId} value={agent.employeeId}>{agent.employeeId} • {agent.fullName}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void processSettlement('settled', selectedAssignmentIds.length > 0 ? selectedAssignmentIds : pendingQueue.map((assignment) => assignment.assignmentId), filterEmployee || undefined)}
                disabled={processing}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/20 px-4 py-3 text-sm font-semibold text-emerald-50 transition hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Settle batch'}
              </button>
              <button
                type="button"
                onClick={() => void processSettlement('flagged', selectedAssignmentIds, filterEmployee || undefined)}
                disabled={processing || selectedAssignmentIds.length === 0}
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Flag selected
              </button>
            </div>

            <div className="rounded-xl border border-slate-700/50 bg-slate-900/40 p-4 text-sm text-slate-400">
              <p className="font-medium text-slate-200">Settlement batch hint</p>
              <p className="mt-1">Selected rows: {selectedAssignmentIds.length}. Visible pending queue: {pendingQueue.length}.</p>
              <p className="mt-2 text-xs text-slate-500">The backend will persist the batch under the <span className="font-semibold text-slate-300">delivery_cod_settlements</span> collection and stamp each assignment with a batch ID.</p>
            </div>
          </section>

          <AssignmentTable
            title="Settlement history"
            subtitle="Recent COD settlement batches written by the admin console"
            data={settlements}
            rowKey={(batch) => batch.settlementBatchId}
            columns={settlementColumns}
            emptyState={settlementEmptyState}
          />

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/50 px-4 py-3 text-sm text-slate-400">
            <span>
              Showing {settlements.length} of {settlementTotal} batches on page {settlementPage}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettlementPage((value) => Math.max(1, value - 1))}
                disabled={settlementPage === 1}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setSettlementPage((value) => Math.min(settlementPages, value + 1))}
                disabled={settlementPage === settlementPages}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>

          {settlementLoading ? (
            <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 text-sm text-slate-400">Loading settlement history...</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
