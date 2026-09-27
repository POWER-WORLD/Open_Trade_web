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
  delivery_id: string;
  profileImage?: string;
  delivery_full_name: string;
  delivery_email: string;
  delivery_phone_number: string;
  city: string;
  state: string;
  assignedRegions: string[];
  delivery_status: string;
  completedDeliveries: number;
  failedDeliveries: number;
  delivery_rating: number;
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
  return agent.delivery_full_name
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
    const suspendedCount = agents.filter((agent) => agent.delivery_status === 'suspended').length;
    const blockedCount = agents.filter((agent) => agent.delivery_status === 'blocked').length;
    const inactiveCount = agents.filter((agent) => ['unavailable', 'inactive'].includes(agent.delivery_status)).length;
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

        return rows.find((agent) => agent.delivery_id === current.delivery_id) || current;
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
    void loadStatusLogs(selectedAgent?.delivery_id);
  }, [loadStatusLogs, selectedAgent?.delivery_id]);

  useEffect(() => {
    if (!selectedAgent) {
      return;
    }

    setStatusDraft((current) => ({
      ...current,
      status: selectedAgent.delivery_status === 'blocked' ? 'blocked' : selectedAgent.delivery_status === 'unavailable' ? 'unavailable' : selectedAgent.delivery_status === 'active' ? 'active' : 'suspended',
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
        ? `${deliveryAdminRoutes.agents}/${selectedAgent.delivery_id}/reactivate`
        : statusDraft.status === 'blocked'
          ? `${deliveryAdminRoutes.agents}/${selectedAgent.delivery_id}/block`
          : statusDraft.status === 'suspended'
            ? `${deliveryAdminRoutes.agents}/${selectedAgent.delivery_id}/suspend`
            : `${deliveryAdminRoutes.agents}/${selectedAgent.delivery_id}`;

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
        message: `${selectedAgent.delivery_full_name} is now ${statusLabel(statusDraft.status)}.`,
        tone: 'emerald',
      });

      await loadAgents();
      await loadStatusLogs(selectedAgent.delivery_id);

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
      accessor: (agent) => agent.delivery_full_name,
      render: (agent) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-zinc-200 bg-zinc-100">
            {agent.profileImage ? (
              <img src={agent.profileImage} alt={agent.delivery_full_name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-semibold text-zinc-700">{agentInitials(agent)}</span>
            )}
          </div>
          <div>
            <p className="font-semibold text-zinc-900">{agent.delivery_full_name}</p>
            <p className="text-xs text-zinc-500">{agent.delivery_id}</p>
            <p className="text-xs text-zinc-400">{agent.city}, {agent.state}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      accessor: (agent) => agent.delivery_status,
      render: (agent) => <DeliveryStatusBadge status={agent.delivery_status} online={false} />,
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (agent) => (
        <div className="space-y-1 text-sm">
          <p className="text-zinc-800">{agent.statusReason || 'Not recorded'}</p>
          <p className="text-xs text-zinc-400">{agent.statusNotes || 'No internal note recorded'}</p>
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
          <p className="text-zinc-800">{agent.deliveryCompletionRate.toFixed(1)}% completion</p>
          <p className="text-xs text-zinc-400">★ {agent.delivery_rating.toFixed(1)} • {agent.completedDeliveries} completed</p>
          <p className="text-xs text-zinc-400">₹{formatCurrency(agent.totalCODCollected)}</p>
        </div>
      ),
    },
    {
      key: 'regions',
      label: 'Regions',
      render: (agent) => (
        <div className="flex flex-wrap gap-1.5">
          {agent.assignedRegions.slice(0, 2).map((region) => (
            <span key={region} className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
              {region}
            </span>
          ))}
          {agent.assignedRegions.length > 2 ? (
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
              +{agent.assignedRegions.length - 2}
            </span>
          ) : null}
        </div>
      ),
    },
  ];

  const emptyState = (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-12 text-center text-zinc-500">
      No agents matched the current suspension filter.
    </div>
  );

  const selectedTimeline = selectedAgent ? visibleLogs : [];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-800">
            <ShieldAlert className="h-3.5 w-3.5" />
            Delivery Agent Control Center
          </div>
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">Suspended Agents</h1>
          <p className="max-w-3xl text-sm text-zinc-500">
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

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.9fr)]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm md:col-span-1">
            <Search className="h-4 w-4 text-zinc-400" />
            <input
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, ID, phone, email"
              className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
            <Filter className="h-4 w-4 text-zinc-400" />
            <select
              value={filterStatus}
              onChange={(event) => {
                setFilterStatus(event.target.value as StatusTarget | '');
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
            <MapPin className="h-4 w-4 text-zinc-400" />
            <select
              value={filterRegion}
              onChange={(event) => {
                setFilterRegion(event.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-sm text-zinc-900 focus:outline-none cursor-pointer"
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
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)]">
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-zinc-200 bg-white py-16 shadow-sm">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
            </div>
          ) : (
            <AssignmentTable
              title="Inactive workforce roster"
              subtitle="Searchable table of suspended, blocked, and restricted agents"
              data={agents}
              rowKey={(agent) => agent.delivery_id}
              columns={columns}
              emptyState={emptyState}
              onRowClick={(agent) => {
                setSelectedAgent(agent);
                setStatusDraft({
                  status: agent.delivery_status === 'blocked' ? 'blocked' : agent.delivery_status === 'unavailable' ? 'unavailable' : agent.delivery_status === 'active' ? 'active' : 'suspended',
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-200 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reactivate
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedAgent(agent);
                      setStatusDraft({ status: 'blocked', reason: agent.statusReason || 'Policy block', notes: agent.statusNotes || '' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 cursor-pointer"
                  >
                    <Ban className="h-3 w-3" />
                    Block
                  </button>
                </div>
              )}
            />
          )}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs sm:text-sm text-zinc-600 shadow-sm">
            <span>
              Showing {agents.length} of {totalCount} records on page {currentPage}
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
                disabled={agents.length < ITEMS_PER_PAGE}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 shadow-xs cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:hidden">
            {agents.map((agent) => (
              <AgentMonitoringCard
                key={agent.delivery_id}
                employeeId={agent.delivery_id}
                fullName={agent.delivery_full_name}
                status={agent.delivery_status}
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
                  { label: 'Rating', value: agent.delivery_rating.toFixed(1) },
                  { label: 'COD', value: `₹${Math.round(agent.totalCODCollected).toLocaleString('en-IN')}` },
                ]}
                actions={(
                  <>
                    <button type="button" onClick={() => setSelectedAgent(agent)} className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer">Review</button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAgent(agent);
                        setStatusDraft({ status: 'active', reason: agent.statusReason || 'Reactivation requested', notes: agent.statusNotes || '' });
                      }}
                      className="rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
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
              employeeId={selectedAgent.delivery_id}
              fullName={selectedAgent.delivery_full_name}
              status={selectedAgent.delivery_status}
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

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Status Action Workflow</h3>
                <p className="mt-1 text-sm text-zinc-500">Apply a controlled recovery, block, or suspension update with internal notes.</p>
              </div>
              <div className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-700">
                {selectedAgent ? statusLabel(selectedAgent.delivery_status) : 'No selection'}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <label className="block text-sm font-medium text-zinc-700">
                Target status
                <select
                  value={statusDraft.status}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, status: event.target.value as StatusTarget }))}
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 cursor-pointer"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-zinc-700">
                Suspension reason
                <textarea
                  value={statusDraft.reason}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, reason: event.target.value }))}
                  rows={3}
                  placeholder="Suspicious activity, COD fraud, repeated complaints, inactivity, policy violation..."
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
                />
              </label>

              <label className="block text-sm font-medium text-zinc-700">
                Internal notes
                <textarea
                  value={statusDraft.notes}
                  onChange={(event) => setStatusDraft((current) => ({ ...current, notes: event.target.value }))}
                  rows={3}
                  placeholder="Operational context, escalation notes, or follow-up instructions"
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'suspended' }))}
                  className="rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200 cursor-pointer"
                >
                  Suspend
                </button>
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'active' }))}
                  className="rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200 cursor-pointer"
                >
                  Reactivate
                </button>
                <button
                  type="button"
                  onClick={() => setStatusDraft((current) => ({ ...current, status: 'blocked' }))}
                  className="rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-xs sm:text-sm font-semibold text-zinc-800 transition hover:bg-zinc-200 cursor-pointer"
                >
                  Permanently block
                </button>
                <button
                  type="button"
                  onClick={() => void handleStatusChange()}
                  disabled={!selectedAgent || updating}
                  className="rounded-xl bg-zinc-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {updating ? 'Applying...' : 'Apply action'}
                </button>
              </div>
            </div>
          </section>

          <DeliveryTimelineCard
            title="Suspension timeline"
            subtitle={selectedAgent ? `History for ${selectedAgent.delivery_full_name}` : 'Select an agent to review status changes'}
            events={selectedTimeline}
            emptyState={(
              <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">
                No status history recorded for the selected agent yet.
              </div>
            )}
          />

          {selectedAgent ? (
            <OperationalAlertCard
              title={selectedAgent.delivery_status === 'blocked' ? 'Hard block active' : 'Review note'}
              message={selectedAgent.statusReason || 'No suspension reason is currently recorded.'}
              tone={toneForStatus(selectedAgent.delivery_status)}
              meta={selectedAgent.statusNotes || `Suspended by ${selectedAgent.suspendedBy || 'system'} • ${formatDateTime(selectedAgent.statusChangedAt)}`}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
