"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Ban, Filter, MapPin, RotateCcw, Search, ShieldAlert, UserCheck } from 'lucide-react';
import { AssignmentTable } from '@/components/delivery/AssignmentTable';
import { AgentMonitoringCard } from '@/components/delivery/AgentMonitoringCard';
import { DeliveryTimelineCard } from '@/components/delivery/DeliveryTimelineCard';
import { OperationalAlertCard } from '@/components/delivery/OperationalAlertCard';
import { OperationalStatusCard } from '@/components/delivery/OperationalStatusCard';
import { DeliveryStatusBadge } from '@/components/delivery/DeliveryStatusBadge';
import { deliveryAdminRoutes, fetchDeliveryAdmin, formatCurrency, formatDateTime, statusLabel, toneForStatus } from '@/lib/deliveryAdmin';
import type { SortableColumn } from '@/components/ui/SortableTable';

interface SuspendedAgentRecord {
  _id: string;
  employeeId: string;
  profileImage?: string;
  fullName: string;
  email: string;
  phone: string;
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
  statusReason?: string;
  statusNotes?: string;
  statusChangedAt?: string | null;
  suspendedBy?: string;
  previousStatus?: string;
}

interface StatusLogRecord {
  statusLogId?: string;
  employeeId: string;
  previousStatus: string;
  newStatus: string;
  reason: string;
  performedBy?: string;
  createdAt: string;
}

type StatusTarget = 'suspended' | 'blocked' | 'unavailable' | 'active' | 'on_delivery';

const STATUS_OPTIONS: Array<{ label: string; value: StatusTarget }> = [
  { label: 'Suspended', value: 'suspended' },
  { label: 'Blocked', value: 'blocked' },
  { label: 'Unavailable', value: 'unavailable' },
  { label: 'Active', value: 'active' },
  { label: 'On Delivery', value: 'on_delivery' },
];

const ITEMS_PER_PAGE = 15;

function agentInitials(agent: SuspendedAgentRecord) {
  return agent.fullName
    .split(' ')
    .map((value) => value.trim().charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function buildTimelineEvent(log: StatusLogRecord) {
  return {
    label: `${statusLabel(log.newStatus)} status update`,
    description: `${log.reason} ${log.performedBy ? `• by ${log.performedBy}` : ''}`.trim(),
    timestamp: log.createdAt,
    status: log.newStatus,
    tone: toneForStatus(log.newStatus),
  };
}

export default function SuspendedAgentsPage() {
  const [agents, setAgents] = useState<SuspendedAgentRecord[]>([]);
  const [statusLogs, setStatusLogs] = useState<StatusLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusTarget | ''>('suspended');
  const [filterRegion, setFilterRegion] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<SuspendedAgentRecord | null>(null);
  const [statusDraft, setStatusDraft] = useState<{ status: StatusTarget; reason: string; notes: string }>({
    status: 'active',
    reason: '',
    notes: '',
  });
  const [notice, setNotice] = useState<{ title: string; message: string; tone: 'emerald' | 'amber' | 'rose' | 'blue' }>({
    title: 'Suspension center',
    message: 'Select an agent to review suspension history and apply a control action.',
    tone: 'blue',
  });

  const deferredSearch = useDeferredValue(searchQuery);

  const regionOptions = useMemo(
    () => Array.from(new Set(agents.flatMap((agent) => agent.assignedRegions))).sort((left, right) => left.localeCompare(right)),
    [agents],
  );

  const summary = useMemo(() => {
    const suspendedCount = agents.filter((agent) => agent.status === 'suspended').length;
    const blockedCount = agents.filter((agent) => agent.status === 'blocked').length;
    const inactiveCount = agents.filter((agent) => ['unavailable', 'inactive'].includes(agent.status)).length;
    const averageCompletion = agents.length > 0
      ? agents.reduce((sum, agent) => sum + agent.deliveryCompletionRate, 0) / agents.length
      : 0;

    return {
      suspendedCount,
      blockedCount,
      inactiveCount,
      averageCompletion,
    };
  }, [agents]);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await fetchDeliveryAdmin<{ data: { agents: SuspendedAgentRecord[]; total: number } }>(
        deliveryAdminRoutes.agents,
        {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          status: filterStatus || undefined,
          region: filterRegion || undefined,
          q: deferredSearch || undefined,
        },
      );

      const rows = payload?.data?.agents || [];
      setAgents(rows);
      setTotalCount(payload?.data?.total || 0);

      setSelectedAgent((current) => {
        if (!current) {
          return rows[0] || null;
        }

        return rows.find((agent) => agent.employeeId === current.employeeId) || current;
      });
    } catch (error) {
      console.error('Failed to fetch suspended agents:', error);
      setNotice({
        title: 'Load failed',
        message: error instanceof Error ? error.message : 'Failed to load suspended agents.',
        tone: 'rose',
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, deferredSearch, filterRegion, filterStatus]);

  const loadStatusLogs = useCallback(async (employeeId?: string) => {
    try {
      const payload = await fetchDeliveryAdmin<{ data: { logs: StatusLogRecord[] } }>(
        deliveryAdminRoutes.statusLogs,
        {
          page: 1,
          limit: 12,
          employeeId: employeeId || undefined,
        },
      );

      setStatusLogs(payload?.data?.logs || []);
    } catch (error) {
      console.error('Failed to load status logs:', error);
      setStatusLogs([]);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  useEffect(() => {
    void loadStatusLogs(selectedAgent?.employeeId);
  }, [loadStatusLogs, selectedAgent?.employeeId]);

  useEffect(() => {
    if (!selectedAgent) {
      return;
    }

    setStatusDraft((current) => ({
      ...current,
      status: selectedAgent.status === 'blocked' ? 'blocked' : selectedAgent.status === 'unavailable' ? 'unavailable' : selectedAgent.status === 'active' ? 'active' : 'suspended',
      reason: selectedAgent.statusReason || current.reason,
      notes: selectedAgent.statusNotes || current.notes,
    }));
  }, [selectedAgent]);

  const visibleLogs = useMemo(() => [...statusLogs].reverse().map(buildTimelineEvent), [statusLogs]);

  const handleStatusChange = useCallback(async () => {
    if (!selectedAgent) {
      return;
    }

    setUpdating(true);
    try {
      const endpoint = statusDraft.status === 'active'
        ? `${deliveryAdminRoutes.agents}/${selectedAgent.employeeId}/reactivate`
        : statusDraft.status === 'blocked'
          ? `${deliveryAdminRoutes.agents}/${selectedAgent.employeeId}/block`
          : statusDraft.status === 'suspended'
            ? `${deliveryAdminRoutes.agents}/${selectedAgent.employeeId}/suspend`
            : `${deliveryAdminRoutes.agents}/${selectedAgent.employeeId}`;

      const payload = await fetchDeliveryAdmin<{ data: { status: string } }>(endpoint, undefined, {
        method: 'PATCH',
        body: JSON.stringify({
          status: statusDraft.status,
          reason: statusDraft.reason,
          notes: statusDraft.notes,
          adminId: 'admin-ui',
        }),
      });

      setNotice({
        title: 'Status updated',
        message: `${selectedAgent.fullName} is now ${statusLabel(statusDraft.status)}.`,
        tone: 'emerald',
      });

      await loadAgents();
      await loadStatusLogs(selectedAgent.employeeId);

      if (payload?.data?.status) {
        setStatusDraft((current) => ({ ...current, reason: '', notes: '' }));
      }
    } catch (error) {
      setNotice({
        title: 'Update failed',
        message: error instanceof Error ? error.message : 'Could not update the selected agent.',
        tone: 'rose',
      });
    } finally {
      setUpdating(false);
    }
  }, [loadAgents, loadStatusLogs, selectedAgent, statusDraft.notes, statusDraft.reason, statusDraft.status]);

  const columns: SortableColumn<SuspendedAgentRecord>[] = [
    {
      key: 'employee',
      label: 'Employee',
      sortable: true,
      accessor: (agent) => agent.fullName,
      render: (agent) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-slate-900/70">
            {agent.profileImage ? (
              <img src={agent.profileImage} alt={agent.fullName} className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm font-semibold text-slate-200">{agentInitials(agent)}</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-slate-100">{agent.fullName}</p>
            <p className="text-xs text-slate-400">{agent.employeeId}</p>
            <p className="text-xs text-slate-500">{agent.city}, {agent.state}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      accessor: (agent) => agent.status,
      render: (agent) => <DeliveryStatusBadge status={agent.status} online={false} />,
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (agent) => (
        <div className="space-y-1 text-sm">
          <p className="text-slate-200">{agent.statusReason || 'Not recorded'}</p>
          <p className="text-xs text-slate-500">{agent.statusNotes || 'No internal note recorded'}</p>
        </div>
      ),
    },
    {
      key: 'performance',
      label: 'Performance',
      sortable: true,
      accessor: (agent) => agent.deliveryCompletionRate,
      render: (agent) => (
        <div className="space-y-1 text-sm">
          <p className="text-slate-200">{agent.deliveryCompletionRate.toFixed(1)}% completion</p>
          <p className="text-xs text-slate-500">⭐ {agent.customerRating.toFixed(1)} • {agent.completedDeliveries} completed</p>
          <p className="text-xs text-slate-500">₹{formatCurrency(agent.totalCODCollected)}</p>
        </div>
      ),
    },
    {
      key: 'regions',
      label: 'Regions',
      render: (agent) => (
        <div className="flex flex-wrap gap-1.5">
          {agent.assignedRegions.slice(0, 2).map((region) => (
            <span key={region} className="rounded-full border border-slate-700/60 bg-slate-900/50 px-2 py-1 text-[11px] text-slate-300">
              {region}
            </span>
          ))}
          {agent.assignedRegions.length > 2 ? (
            <span className="rounded-full border border-slate-700/60 bg-slate-900/50 px-2 py-1 text-[11px] text-slate-400">
              +{agent.assignedRegions.length - 2}
            </span>
          ) : null}
        </div>
      ),
    },
  ];

  const emptyState = (
    <div className="rounded-2xl border border-dashed border-slate-700/60 bg-slate-800/30 px-6 py-12 text-center text-slate-400">
      No agents matched the current suspension filter.
    </div>
  );

  const selectedTimeline = selectedAgent ? visibleLogs : [];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-rose-200">
            <ShieldAlert className="h-3.5 w-3.5" />
            Delivery Agent Control Center
          </div>
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-slate-100">Suspended Agents</h1>
          <p className="max-w-3xl text-slate-400">
            Manage blocked, suspended, restricted, and inactive delivery agents with a status timeline, internal notes, and direct recovery actions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OperationalStatusCard
          title="Suspended"
          value={summary.suspendedCount}
          icon={<Ban className="h-5 w-5" />}
          tone="yellow"
          description="Agents currently under suspension review"
        />
        <OperationalStatusCard
          title="Blocked"
          value={summary.blockedCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="rose"
          description="Accounts with hard blocks or severe policy breaches"
        />
        <OperationalStatusCard
          title="Inactive"
          value={summary.inactiveCount}
          icon={<UserCheck className="h-5 w-5" />}
          tone="slate"
          description="Unavailable or inactive workforce members"
        />
        <OperationalStatusCard
          title="Avg Completion"
          value={`${summary.averageCompletion.toFixed(1)}%`}
          icon={<RotateCcw className="h-5 w-5" />}
          tone="emerald"
          description="Average delivery completion rate in the current result set"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-700/50 bg-slate-800/50 p-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.9fr)]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 md:col-span-1">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, employee ID, phone, email"
              className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
            <Filter className="h-4 w-4 text-slate-500" />
            <select
              value={filterStatus}
              onChange={(event) => {
                setFilterStatus(event.target.value as StatusTarget | '');
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3">
            <MapPin className="h-4 w-4 text-slate-500" />
            <select
              value={filterRegion}
              onChange={(event) => {
                setFilterRegion(event.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-sm text-slate-100 focus:outline-none"
            >
              <option value="">All regions</option>
              {regionOptions.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => void loadAgents()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-900/40 px-4 py-3 text-sm font-medium text-slate-100 transition hover:border-slate-600 hover:bg-slate-900/70"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)]">
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-700/50 bg-slate-800/50 py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-700 border-t-indigo-500" />
            </div>
          ) : (
            <AssignmentTable
              title="Inactive workforce roster"
              subtitle="Searchable table of suspended, blocked, and restricted agents"
              data={agents}
              rowKey={(agent) => agent.employeeId}
              columns={columns}
              emptyState={emptyState}
              onRowClick={(agent) => {
                setSelectedAgent(agent);
                setStatusDraft({
                  status: agent.status === 'blocked' ? 'blocked' : agent.status === 'unavailable' ? 'unavailable' : agent.status === 'active' ? 'active' : 'suspended',
                  reason: agent.statusReason || '',
                  notes: agent.statusNotes || '',
                });
              }}
              actions={(agent) => (
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedAgent(agent);
                      setStatusDraft({ status: 'active', reason: agent.statusReason || 'Reactivation requested', notes: agent.statusNotes || '' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reactivate
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedAgent(agent);
                      setStatusDraft({ status: 'blocked', reason: agent.statusReason || 'Policy block', notes: agent.statusNotes || '' });
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Block
                  </button>
                </div>
              )}
            />
          )}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/50 bg-slate-800/50 px-4 py-3 text-sm text-slate-400">
            <span>
              Showing {agents.length} of {totalCount} records on page {currentPage}
            </span>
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
                disabled={agents.length < ITEMS_PER_PAGE}
                className="rounded-lg border border-slate-700/50 bg-slate-900/40 px-3 py-2 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:hidden">
            {agents.map((agent) => (
              <AgentMonitoringCard
                key={agent.employeeId}
                employeeId={agent.employeeId}
                fullName={agent.fullName}
                status={agent.status}
                city={agent.city}
                state={agent.state}
                assignedRegions={agent.assignedRegions}
                currentAssignment={agent.statusReason || 'Restricted workforce member'}
                lastActiveAt={agent.lastLoginAt || agent.statusChangedAt || agent.accountActivatedAt}
                activeDuration={agent.statusChangedAt ? formatDateTime(agent.statusChangedAt) : 'N/A'}
                recentActivity={agent.statusNotes || 'No internal note recorded.'}
                metricBadges={[
                  { label: 'Completed', value: agent.completedDeliveries },
                  { label: 'Failed', value: agent.failedDeliveries },
                  { label: 'Rating', value: agent.customerRating.toFixed(1) },
                  { label: 'COD', value: `₹${Math.round(agent.totalCODCollected).toLocaleString('en-IN')}` },
                ]}
                actions={(
                  <>
                    <button type="button" onClick={() => setSelectedAgent(agent)} className="rounded-lg border border-slate-700/60 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-200">Review</button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAgent(agent);
                        setStatusDraft({ status: 'active', reason: agent.statusReason || 'Reactivation requested', notes: agent.statusNotes || '' });
                      }}
                      className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"
                    >
                      Reactivate
                    </button>
                  </>
                )}
              />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <OperationalAlertCard
            title={notice.title}
            message={notice.message}
            tone={notice.tone}
            meta="Enterprise workforce controls and audit trail"
          />

          {selectedAgent ? (
            <AgentMonitoringCard
              employeeId={selectedAgent.employeeId}
              fullName={selectedAgent.fullName}
              status={selectedAgent.status}
              city={selectedAgent.city}
              state={selectedAgent.state}
              assignedRegions={selectedAgent.assignedRegions}
              currentAssignment={selectedAgent.statusReason || 'Suspension review in progress'}
              lastActiveAt={selectedAgent.lastLoginAt || selectedAgent.statusChangedAt || selectedAgent.accountActivatedAt}
              activeDuration={selectedAgent.statusChangedAt ? formatDateTime(selectedAgent.statusChangedAt) : 'N/A'}
              recentActivity={selectedAgent.statusNotes || 'No internal note recorded'}
              metricBadges={[
                { label: 'Completed', value: selectedAgent.completedDeliveries },
                { label: 'Failed', value: selectedAgent.failedDeliveries },
                { label: 'Completion', value: `${selectedAgent.deliveryCompletionRate.toFixed(1)}%` },
                { label: 'Earnings', value: formatCurrency(selectedAgent.totalEarnings) },
              ]}
            />
          ) : null}

          <section className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Status Action Workflow</h3>
                <p className="mt-1 text-sm text-slate-400">Apply a controlled recovery, block, or suspension update with internal notes.</p>
              </div>
              <div className="rounded-full border border-slate-700/50 bg-slate-900/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                {selectedAgent ? statusLabel(selectedAgent.status) : 'No selection'}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <label className="block text-sm font-medium text-slate-300">
                Target status
                <select
                  value={statusDraft.status}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, status: event.target.value as StatusTarget }))}
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-300">
                Suspension reason
                <textarea
                  value={statusDraft.reason}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, reason: event.target.value }))}
                  rows={3}
                  placeholder="Suspicious activity, COD fraud, repeated complaints, inactivity, policy violation..."
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </label>

              <label className="block text-sm font-medium text-slate-300">
                Internal notes
                <textarea
                  value={statusDraft.notes}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, notes: event.target.value }))}
                  rows={3}
                  placeholder="Operational context, escalation notes, or follow-up instructions"
                  className="mt-2 w-full rounded-xl border border-slate-700/50 bg-slate-900/50 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'suspended' }))}
                  className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm font-medium text-yellow-100 transition hover:bg-yellow-500/20"
                >
                  Suspend
                </button>
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'active' }))}
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-100 transition hover:bg-emerald-500/20"
                >
                  Reactivate
                </button>
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'blocked' }))}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-100 transition hover:bg-rose-500/20"
                >
                  Permanently block
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange()}
                  disabled={!selectedAgent || updating}
                  className="rounded-xl border border-indigo-500/30 bg-indigo-500/20 px-4 py-3 text-sm font-semibold text-indigo-50 transition hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updating ? 'Applying...' : 'Apply action'}
                </button>
              </div>
            </div>
          </section>

          <DeliveryTimelineCard
            title="Suspension timeline"
            subtitle={selectedAgent ? `History for ${selectedAgent.fullName}` : 'Select an agent to review status changes'}
            events={selectedTimeline}
            emptyState={(
              <div className="rounded-xl border border-dashed border-slate-700/60 px-4 py-6 text-sm text-slate-400">
                No status history recorded for the selected agent yet.
              </div>
            )}
          />

          {selectedAgent ? (
            <OperationalAlertCard
              title={selectedAgent.status === 'blocked' ? 'Hard block active' : 'Review note'}
              message={selectedAgent.statusReason || 'No suspension reason is currently recorded.'}
              tone={toneForStatus(selectedAgent.status)}
              meta={selectedAgent.statusNotes || `Suspended by ${selectedAgent.suspendedBy || 'system'} • ${formatDateTime(selectedAgent.statusChangedAt)}`}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
