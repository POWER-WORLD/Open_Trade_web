'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  NormalizedWorkforceAssignment,
  WorkforceRole,
  fetchWorkforceAssignments,
} from '@/services/workforceService';
import { WorkforceAssignModal } from '@/components/workforce/WorkforceAssignmentModals';
import {
  WORKFORCE_ROLE_CONFIG,
  resolveLifecycleStageIndex,
} from '@/components/workforce/workforceConfig';
import {
  WorkforceKpiGrid,
  WorkforceKpiItem,
  WorkforcePagination,
} from '@/components/workforce/WorkforceSharedPrimitives';
import { formatAddressText, formatCurrency, formatDateTime } from '@/utils/formatters';
import { cn } from '@/lib/utils';

// ─── OTP Status Badge ─────────────────────────────────────────────────────────

const AssignmentOtpBadge: React.FC<{
  otpStatus: NormalizedWorkforceAssignment['otpStatus'];
}> = ({ otpStatus }) => {
  if (otpStatus === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        OTP Verified
      </span>
    );
  }
  if (otpStatus === 'dispatched') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
        <KeyRound className="h-3 w-3" aria-hidden="true" />
        OTP Sent to Buyer
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
      <Clock className="h-3 w-3" aria-hidden="true" />
      OTP Pending
    </span>
  );
};

// ─── Lifecycle Progress Stepper ───────────────────────────────────────────────

const AssignmentLifecycleStepper: React.FC<{
  role: WorkforceRole;
  status: string;
  compact?: boolean;
}> = ({ role, status, compact = false }) => {
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const isTerminalError = status === 'failed' || status === 'cancelled' || status === 'rejected';

  if (isTerminalError) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        <span className="capitalize">{status.replace(/_/g, ' ')}</span>
      </div>
    );
  }

  const activeIdx = resolveLifecycleStageIndex(role, status);

  if (compact) {
    const pct = Math.round(((activeIdx + 1) / cfg.lifecycleStages.length) * 100);
    const currentStageLabel = cfg.lifecycleStages[activeIdx]?.label || status.replace(/_/g, ' ');
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-700">{currentStageLabel}</span>
          <span className="font-mono text-slate-400">
            Stage {activeIdx + 1}/{cfg.lifecycleStages.length}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn('h-1.5 rounded-full bg-gradient-to-r transition-all duration-300', cfg.theme.progressGradient)}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
      {cfg.lifecycleStages.map((stage, idx) => {
        const done = idx <= activeIdx;
        const current = idx === activeIdx;
        return (
          <div
            key={stage.id}
            className={cn(
              'flex flex-col items-center rounded-xl border p-2.5 text-center transition-colors',
              current
                ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                : done
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-400'
            )}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider">Step {idx + 1}</span>
            <span className="mt-0.5 text-[11px] font-semibold leading-tight">{stage.label}</span>
          </div>
        );
      })}
    </div>
  );
};

// ─── Assignment Detail Modal ──────────────────────────────────────────────────

const AssignmentDetailModal: React.FC<{
  assignment: NormalizedWorkforceAssignment | null;
  onClose: () => void;
}> = ({ assignment, onClose }) => {
  if (!assignment) return null;

  const cfg = WORKFORCE_ROLE_CONFIG[assignment.role];
  const isDelivery = assignment.role === 'delivery-agent';
  const pickupText = formatAddressText(assignment.pickupAddress);
  const destinationText = formatAddressText(assignment.destinationAddress);
  const sourceDetailRoute = assignment.referenceId
    ? isDelivery
      ? `/seller/orders/${assignment.referenceId}`
      : `/seller/bookings/${assignment.referenceId}`
    : null;

  return (
    <BaseModal
      isOpen={Boolean(assignment)}
      onClose={onClose}
      title={assignment.assignmentId}
      description={
        assignment.referenceId
          ? `${assignment.referenceLabel} Ref: ${assignment.referenceId}`
          : cfg.assignmentNoun
      }
      icon={cfg.assignmentIcon}
      iconColorClass={cfg.theme.iconBox}
      maxWidthClass="max-w-2xl"
      actions={
        <div className="flex w-full items-center justify-between gap-2">
          {sourceDetailRoute ? (
            <Button asChild variant="outline" className="rounded-xl gap-1.5">
              <Link href={sourceDetailRoute}>
                <ExternalLink className="h-3.5 w-3.5" />
                Open {assignment.referenceLabel} Details
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" onClick={onClose} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
            Close Details
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="font-medium text-muted-foreground">Stage</span>
            <StatusBadge status={assignment.status} size="sm" />
          </div>
          <AssignmentOtpBadge otpStatus={assignment.otpStatus} />
        </div>

        <div className="space-y-2">
          <h4 className="font-semibold uppercase tracking-wider text-muted-foreground">
            Real-Time Execution Lifecycle
          </h4>
          <AssignmentLifecycleStepper role={assignment.role} status={assignment.status} />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-4">
          <div>
            <span className="font-medium text-muted-foreground">Assigned {cfg.singularTitle}</span>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {assignment.workerName
                ? `${assignment.workerName} (${assignment.workerId})`
                : assignment.workerId || 'Unassigned'}
            </p>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Customer</span>
            <p className="mt-0.5 text-sm font-semibold text-foreground">{assignment.buyerName}</p>
            {assignment.buyerPhone && (
              <p className="text-[11px] text-muted-foreground">{assignment.buyerPhone}</p>
            )}
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Payment / Amount</span>
            <p className="mt-0.5 font-semibold text-foreground">
              {assignment.isCod
                ? `Cash on Delivery (${formatCurrency(assignment.codAmount)})`
                : assignment.amount !== null
                  ? `${formatCurrency(assignment.amount)} (${assignment.paymentStatus})`
                  : assignment.paymentStatus}
            </p>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Priority & Zone</span>
            <p className="mt-0.5 font-semibold capitalize text-foreground">
              {assignment.priority} {assignment.zone ? `• ${assignment.zone}` : ''}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-semibold uppercase tracking-wider text-muted-foreground">
            {isDelivery ? 'Dispatch Route' : 'Service Venue & Schedule'}
          </h4>
          <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
            {isDelivery && (
              <>
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />
                  <div>
                    <span className="font-medium text-muted-foreground">Pickup Location</span>
                    <p className="mt-0.5 font-semibold text-foreground">{pickupText || 'Shop Warehouse'}</p>
                  </div>
                </div>
                <div className="ml-1.5 h-3 border-l-2 border-dashed border-border" />
              </>
            )}
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <span className="font-medium text-muted-foreground">
                  {isDelivery ? 'Delivery Destination' : 'Customer Venue'}
                </span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {destinationText || 'Customer address on file'}
                </p>
                {(assignment.bookingDate || assignment.timeSlot) && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Slot: {assignment.bookingDate ? new Date(assignment.bookingDate).toLocaleDateString() : ''}{' '}
                    {assignment.timeSlot}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Buyer Completion OTP Telemetry */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900">Buyer Completion OTP Audit</span>
            <AssignmentOtpBadge otpStatus={assignment.otpStatus} />
          </div>
          <p className="text-[11px] text-slate-600">
            Completion OTPs are delivered exclusively to the buyer&apos;s notifications and entered by the {cfg.singularTitle.toLowerCase()} on Deliver3 to finalize handoff.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-500">
            <span>Dispatched: {formatDateTime(assignment.otpSentAt)}</span>
            <span>Expires: {formatDateTime(assignment.otpExpiresAt)}</span>
            <span>Verified: {formatDateTime(assignment.otpVerifiedAt)}</span>
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

// ─── Unified Assignment Card ──────────────────────────────────────────────────

const WorkforceAssignmentCard: React.FC<{
  assignment: NormalizedWorkforceAssignment;
  onSelect: (assignment: NormalizedWorkforceAssignment) => void;
}> = ({ assignment, onSelect }) => {
  const cfg = WORKFORCE_ROLE_CONFIG[assignment.role];
  const Icon = cfg.assignmentIcon;
  const isDelivery = assignment.role === 'delivery-agent';
  const pickupText = formatAddressText(assignment.pickupAddress);
  const destinationText = formatAddressText(assignment.destinationAddress);

  return (
    <button
      type="button"
      onClick={() => onSelect(assignment)}
      className={cn(
        'group flex w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:shadow-md',
        cfg.theme.hoverBorder
      )}
    >
      <div className="w-full space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform group-hover:scale-105',
                cfg.theme.iconGradient
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className={cn('truncate text-sm font-semibold text-slate-900 transition-colors', cfg.theme.hoverText)}>
                {assignment.assignmentId}
              </h3>
              {assignment.referenceId && (
                <p className="truncate font-mono text-xs text-slate-400">
                  {assignment.referenceLabel}: {assignment.referenceId}
                </p>
              )}
            </div>
          </div>
          <StatusBadge status={assignment.status} size="sm" />
        </div>

        <AssignmentLifecycleStepper role={assignment.role} status={assignment.status} compact />

        {(pickupText || destinationText) && (
          <div className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
            {isDelivery && pickupText && (
              <div className="flex items-start gap-2 text-slate-600">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                <span className="truncate">
                  <strong className="text-slate-700">Pickup:</strong> {pickupText}
                </span>
              </div>
            )}
            {destinationText && (
              <div className="flex items-start gap-2 text-slate-600">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="truncate">
                  <strong className="text-slate-700">{isDelivery ? 'Drop:' : 'Venue:'}</strong> {destinationText}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-1.5 text-xs text-slate-600">
          {assignment.workerId && (
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">
                {cfg.singularTitle}:{' '}
                <strong className="text-slate-800">
                  {assignment.workerName
                    ? `${assignment.workerName} (${assignment.workerId})`
                    : assignment.workerId}
                </strong>
              </span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">Customer: {assignment.buyerName}</span>
          </div>
          {assignment.assignedAt && (
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{new Date(assignment.assignedAt).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <AssignmentOtpBadge otpStatus={assignment.otpStatus} />
        <div className="flex items-center gap-2">
          {assignment.isCod ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              COD: {formatCurrency(assignment.codAmount)}
            </span>
          ) : assignment.amount !== null ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {formatCurrency(assignment.amount)}
            </span>
          ) : null}
          <span className="text-[11px] font-medium capitalize text-slate-500">
            {assignment.priority}
          </span>
        </div>
      </div>
    </button>
  );
};

// ─── Main Shared Assignments View ───────────────────────────────────────────────

export const WorkforceAssignmentsView: React.FC<{ role: WorkforceRole }> = ({ role }) => {
  const { token, loading: authLoading } = useAuth() as { token?: string; loading?: boolean };
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const Icon = cfg.icon;
  const AssignmentIcon = cfg.assignmentIcon;

  const [assignments, setAssignments] = useState<NormalizedWorkforceAssignment[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignment, setSelectedAssignment] = useState<NormalizedWorkforceAssignment | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const loadAssignments = useCallback(
    async (page: number, status: string, skipCache = false) => {
      if (!token) {
        if (!authLoading) setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWorkforceAssignments(role, {
          token,
          page,
          limit: 12,
          status: status || undefined,
          skipCache,
        });
        setAssignments(res.assignments);
        setTotal(res.total);
        setPages(res.pages);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load assignments';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [authLoading, token, role]
  );

  useEffect(() => {
    void loadAssignments(currentPage, statusFilter, false);
  }, [loadAssignments, currentPage, statusFilter]);

  const handleRefresh = () => {
    void loadAssignments(currentPage, statusFilter, true);
    toast.success('Assignments refreshed');
  };

  const filteredAssignments = useMemo(() => {
    if (!searchQuery.trim()) return assignments;
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter(
      (a) =>
        a.assignmentId.toLowerCase().includes(q) ||
        a.referenceId.toLowerCase().includes(q) ||
        a.workerId.toLowerCase().includes(q) ||
        a.workerName.toLowerCase().includes(q) ||
        a.buyerName.toLowerCase().includes(q) ||
        a.destinationAddress.toLowerCase().includes(q)
    );
  }, [assignments, searchQuery]);

  const kpiItems: WorkforceKpiItem[] = useMemo(() => {
    const completed = assignments.filter(
      (a) => a.status === 'delivered' || a.status === 'completed'
    ).length;
    const awaitingOtp = assignments.filter(
      (a) =>
        a.otpStatus === 'dispatched' ||
        a.status === 'reached_location' ||
        a.status === 'arrived' ||
        a.status === 'ready_for_completion'
    ).length;
    const failed = assignments.filter(
      (a) => a.status === 'failed' || a.status === 'cancelled' || a.status === 'rejected'
    ).length;
    const inFlight = Math.max(0, assignments.length - completed - failed);

    return [
      {
        id: 'total',
        label: 'Total Dispatches',
        value: total,
        helper: 'All tracked jobs',
        icon: AssignmentIcon,
        iconBgClass: cfg.theme.iconBox,
      },
      {
        id: 'active',
        label: 'In Progress',
        value: inFlight,
        helper: 'Active on current page',
        icon: Clock,
        iconBgClass: 'bg-sky-50 text-sky-700',
      },
      {
        id: 'otp',
        label: 'Awaiting Buyer OTP',
        value: awaitingOtp,
        helper: 'OTP sent / arrived',
        icon: KeyRound,
        iconBgClass: 'bg-amber-50 text-amber-800',
      },
      {
        id: 'completed',
        label: 'OTP Completed',
        value: completed,
        helper: 'Verified handoffs',
        icon: CheckCircle2,
        iconBgClass: 'bg-emerald-50 text-emerald-700',
      },
    ];
  }, [assignments, total, AssignmentIcon, cfg.theme.iconBox]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.assignmentsCopy.title}
        description={cfg.assignmentsCopy.description}
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setIsAssignModalOpen(true)}
              className={cn('rounded-xl gap-1.5', cfg.theme.primaryButton)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {cfg.assignmentsCopy.assignCtaLabel}
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link href={cfg.routes.directory} className="inline-flex items-center gap-1.5">
                <Icon className="h-4 w-4" aria-hidden="true" />
                Manage {cfg.pluralTitle}
              </Link>
            </Button>
          </div>
        }
      />

      <WorkforceKpiGrid items={kpiItems} columnsClass="grid-cols-2 lg:grid-cols-4" />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search by assignment ID, ${cfg.assignmentSourceLabel.toLowerCase().includes('order') ? 'order' : 'booking'}, worker, or customer...`}
            className={cn(
              'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2',
              cfg.theme.focusRing
            )}
          />
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Filter assignments by stage"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={cn(
              'rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2',
              cfg.theme.focusRing
            )}
          >
            {cfg.assignmentFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh assignments"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => void loadAssignments(currentPage, statusFilter, true)}
          retrying={loading}
          compact
        />
      )}

      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{filteredAssignments.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> assignment{total !== 1 ? 's' : ''}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          icon={Package}
          title={cfg.assignmentsCopy.emptyTitle}
          description={cfg.assignmentsCopy.emptyDescription}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => setIsAssignModalOpen(true)}
                className={cn('rounded-xl gap-1.5', cfg.theme.primaryButton)}
              >
                <Plus className="h-3.5 w-3.5" />
                {cfg.assignmentsCopy.assignCtaLabel}
              </Button>
              <Link
                href={cfg.assignmentSourceRoute}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {cfg.assignmentSourceLabel}
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssignments.map((assignment) => (
            <WorkforceAssignmentCard
              key={assignment.assignmentId}
              assignment={assignment}
              onSelect={setSelectedAssignment}
            />
          ))}
        </div>
      )}

      <WorkforcePagination
        currentPage={currentPage}
        totalPages={pages}
        onPageChange={setCurrentPage}
      />

      <AssignmentDetailModal
        assignment={selectedAssignment}
        onClose={() => setSelectedAssignment(null)}
      />

      <WorkforceAssignModal
        role={role}
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        token={token || ''}
        onSuccess={() => void loadAssignments(1, statusFilter, true)}
      />
    </div>
  );
};
