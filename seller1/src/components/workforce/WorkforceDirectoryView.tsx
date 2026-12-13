'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Truck,
  UserCheck,
  UserX,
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
  NormalizedWorkforceMember,
  TemporaryPasswordIssuance,
  WorkforceRole,
  fetchWorkforceMembers,
  reissueWorkforceMemberTempPassword,
  updateWorkforceMemberStatus,
} from '@/services/workforceService';
import { WORKFORCE_ROLE_CONFIG } from '@/components/workforce/workforceConfig';
import {
  TemporaryPasswordBanner,
  TemporaryPasswordModal,
  WorkforceCredentialBadge,
  WorkforceKpiGrid,
  WorkforceKpiItem,
  WorkforcePagination,
} from '@/components/workforce/WorkforceSharedPrimitives';
import { cn } from '@/lib/utils';

// ─── Member Status Indicator ──────────────────────────────────────────────────

const MemberStatusPill: React.FC<{ status: string; online: boolean; isDelivery: boolean }> = ({
  status,
  online,
  isDelivery,
}) => (
  <div className="flex items-center gap-1.5">
    {online && (
      <span className="relative flex h-2 w-2" title="Online now">
        <span
          className={cn(
            'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
            isDelivery ? 'bg-emerald-400' : 'bg-teal-400'
          )}
        />
        <span
          className={cn(
            'relative inline-flex h-2 w-2 rounded-full',
            isDelivery ? 'bg-emerald-500' : 'bg-teal-500'
          )}
        />
      </span>
    )}
    <StatusBadge status={status || 'inactive'} size="sm" />
  </div>
);

// ─── Member Inspection & Credential Management Modal ──────────────────────────

const MemberDetailModal: React.FC<{
  member: NormalizedWorkforceMember | null;
  token: string;
  onClose: () => void;
  onUpdated: (issuance?: TemporaryPasswordIssuance) => void;
}> = ({ member, token, onClose, onUpdated }) => {
  const [busyAction, setBusyAction] = useState<'reset' | 'status' | null>(null);
  const [customTempPwd, setCustomTempPwd] = useState('');

  if (!member) return null;

  const cfg = WORKFORCE_ROLE_CONFIG[member.role];
  const isDelivery = member.role === 'delivery-agent';
  const isActive = member.status === 'active';
  const isRevoked = member.status === 'blocked' || member.status === 'suspended';

  const handleReissueTempPassword = async () => {
    if (!token) return;
    setBusyAction('reset');
    try {
      const res = await reissueWorkforceMemberTempPassword(
        member.role,
        member.workerId,
        {
          ...(customTempPwd.trim().length >= 6 ? { temporary_password: customTempPwd.trim() } : {}),
          reason: 'Seller triggered single-use temporary password reset',
        },
        token
      );
      const data = res?.data;
      const issuedPwd = data?.temporary_password || data?.temporaryPassword || customTempPwd.trim();
      const emailDispatched = Boolean(data?.email_dispatched ?? data?.email_sent ?? data?.emailSent);
      if (!issuedPwd) {
        toast.success('Temporary password reset requested');
        onUpdated();
      } else {
        const issuance: TemporaryPasswordIssuance = {
          workerId: member.workerId,
          workerName: member.fullName,
          email: member.email,
          role: member.role,
          temporaryPassword: issuedPwd,
          singleUse: true,
          mustChangePassword: true,
          emailSent: emailDispatched,
          notificationSent: Boolean(data?.notification_sent ?? data?.notificationSent ?? emailDispatched),
          deliveryChannelLabel: emailDispatched ? 'Emailed & Ready' : 'Single-Use Password Re-issued',
          issuedAt: new Date().toISOString(),
        };
        toast.success('Single-use temporary password re-issued');
        setCustomTempPwd('');
        onUpdated(issuance);
      }
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to reset temporary password');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleStatus = async (nextStatus: 'active' | 'suspended' | 'blocked') => {
    if (!token) return;
    setBusyAction('status');
    try {
      await updateWorkforceMemberStatus(
        member.role,
        member.workerId,
        { status: nextStatus },
        token
      );
      toast.success(`${member.fullName} marked as ${nextStatus}`);
      onUpdated();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to update worker status');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <BaseModal
      isOpen={Boolean(member)}
      onClose={() => !busyAction && onClose()}
      closeDisabled={Boolean(busyAction)}
      title={member.fullName}
      description={`${cfg.workerIdLabel}: ${member.workerId}`}
      icon={cfg.icon}
      iconColorClass={cfg.theme.iconBox}
      maxWidthClass="max-w-xl"
      actions={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{cfg.directoryCopy.verifiedFooterLabel}</span>
          <Button type="button" onClick={onClose} disabled={Boolean(busyAction)} className="rounded-xl">
            Close Details
          </Button>
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="font-medium text-muted-foreground">Operational Status</span>
            <MemberStatusPill status={member.status} online={member.online} isDelivery={isDelivery} />
          </div>
          <WorkforceCredentialBadge credentialStatus={member.credentialStatus} />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
            <span className="font-medium text-muted-foreground">
              {isDelivery ? 'Deliveries' : 'Completed Jobs'}
            </span>
            <p className="mt-0.5 text-xl font-bold text-foreground">{member.completedCount}</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
            <span className="font-medium text-muted-foreground">Rating</span>
            <div className="mt-0.5 flex items-center justify-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span className="text-xl font-bold text-foreground">{member.rating.toFixed(1)}</span>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
            <span className="font-medium text-muted-foreground">
              {isDelivery ? 'Vehicle' : 'Experience'}
            </span>
            <p className="mt-0.5 text-base font-bold capitalize text-foreground">
              {isDelivery ? member.vehicleType || 'Standard' : `${member.experienceYears ?? 0} Years`}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">Contact & Coverage</h3>
          <div className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-4 text-sm">
            <div className="flex items-center gap-3 text-foreground">
              <Mail className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span className="truncate font-medium">{member.email}</span>
            </div>
            <div className="flex items-center gap-3 text-foreground">
              <Phone className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span className="font-medium">{member.phone}</span>
            </div>
            <div className="flex items-center gap-3 text-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span className="font-medium">
                {[member.city, member.state].filter(Boolean).join(', ') || 'Base Service Zone'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-4">
          {isDelivery ? (
            <>
              <div>
                <span className="text-muted-foreground">Vehicle Plate</span>
                <p className="mt-0.5 font-mono font-semibold text-foreground">{member.vehicleNumber || '—'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Completion Rate</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {member.completionRate !== null ? `${member.completionRate}%` : '—'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="text-muted-foreground">Shift / Mode</span>
                <p className="mt-0.5 font-semibold capitalize text-foreground">{member.shift || 'Flexible'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Availability</span>
                <p className="mt-0.5 font-semibold text-foreground">
                  {member.online ? 'Available for Bookings' : 'Standby / Scheduled'}
                </p>
              </div>
            </>
          )}
        </div>

        {(member.assignedRegions.length > 0 || member.categories.length > 0) && (
          <div className="space-y-2">
            <h3 className="font-semibold uppercase tracking-wider text-muted-foreground">
              {isDelivery ? 'Assigned Delivery Zones' : 'Trade Specialties & Zones'}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {member.categories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800"
                >
                  {cat}
                </span>
              ))}
              {member.assignedRegions.map((region) => (
                <span
                  key={region}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
                >
                  {region}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Credential & Access Management */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-slate-900">Portal Credentials & Access Control</h4>
              <p className="text-[11px] text-slate-500">
                Re-issue a single-use temporary password or update operational access on Deliver3.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={customTempPwd}
              onChange={(e) => setCustomTempPwd(e.target.value)}
              placeholder="Optional custom temp password (min 6 chars)"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={Boolean(busyAction)}
              onClick={handleReissueTempPassword}
              className="rounded-xl gap-1.5"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {busyAction === 'reset' ? 'Issuing...' : 'Re-issue Temp Password'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-2.5">
            {isActive ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={Boolean(busyAction)}
                  onClick={() => handleToggleStatus('suspended')}
                  className="rounded-xl border-amber-300 text-amber-800 hover:bg-amber-50 gap-1.5"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Suspend Access
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={Boolean(busyAction)}
                  onClick={() => handleToggleStatus('blocked')}
                  className="rounded-xl border-rose-300 text-rose-700 hover:bg-rose-50 gap-1.5"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Revoke Access
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={Boolean(busyAction)}
                onClick={() => handleToggleStatus('active')}
                className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 gap-1.5"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {isRevoked ? 'Restore Active Access' : 'Activate Worker'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

// ─── Unified Member Card ──────────────────────────────────────────────────────

const WorkforceMemberCard: React.FC<{
  member: NormalizedWorkforceMember;
  onSelect: (member: NormalizedWorkforceMember) => void;
}> = ({ member, onSelect }) => {
  const cfg = WORKFORCE_ROLE_CONFIG[member.role];
  const Icon = cfg.icon;
  const isDelivery = member.role === 'delivery-agent';

  return (
    <button
      type="button"
      onClick={() => onSelect(member)}
      className={cn(
        'group flex w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:shadow-md',
        cfg.theme.hoverBorder
      )}
    >
      <div className="w-full">
        <div className="mb-3 flex items-start justify-between gap-2">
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
                {member.fullName}
              </h3>
              <p className="truncate font-mono text-xs text-slate-400">{member.workerId}</p>
            </div>
          </div>
          <MemberStatusPill status={member.status} online={member.online} isDelivery={isDelivery} />
        </div>

        <div className="mt-3 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{member.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>{member.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{[member.city, member.state].filter(Boolean).join(', ') || '—'}</span>
          </div>
          {isDelivery && member.vehicleNumber && (
            <div className="flex items-center gap-2">
              <Truck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="font-mono text-[11px]">{member.vehicleNumber}</span>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <WorkforceCredentialBadge credentialStatus={member.credentialStatus} />
          {member.assignedRegions.slice(0, 2).map((zone) => (
            <span
              key={zone}
              className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600"
            >
              {zone}
            </span>
          ))}
          {!isDelivery &&
            member.categories.slice(0, 2).map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-teal-100 bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700"
              >
                {cat}
              </span>
            ))}
        </div>
      </div>

      <div className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-slate-100 pt-4">
        <div className="text-center">
          <p className="text-base font-bold text-slate-900">{member.completedCount}</p>
          <p className="text-[11px] font-medium text-slate-400">
            {isDelivery ? 'Deliveries' : 'Services'}
          </p>
        </div>
        <div className="border-x border-slate-100 text-center">
          <div className="flex items-center justify-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <p className="text-base font-bold text-slate-900">{member.rating.toFixed(1)}</p>
          </div>
          <p className="text-[11px] font-medium text-slate-400">Rating</p>
        </div>
        <div className="text-center">
          <p className="truncate text-base font-bold capitalize text-slate-900">
            {isDelivery ? member.vehicleType || '—' : `${member.experienceYears ?? 0}y`}
          </p>
          <p className="text-[11px] font-medium text-slate-400">
            {isDelivery ? 'Vehicle' : 'Exp'}
          </p>
        </div>
      </div>
    </button>
  );
};

// ─── Main Shared Directory View ───────────────────────────────────────────────

const ITEMS_PER_PAGE = 12;

export const WorkforceDirectoryView: React.FC<{ role: WorkforceRole }> = ({ role }) => {
  const { token, loading: authLoading } = useAuth() as { token?: string; loading?: boolean };
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const Icon = cfg.icon;

  const [members, setMembers] = useState<NormalizedWorkforceMember[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedMember, setSelectedMember] = useState<NormalizedWorkforceMember | null>(null);
  const [latestIssuance, setLatestIssuance] = useState<TemporaryPasswordIssuance | null>(null);
  const [modalIssuance, setModalIssuance] = useState<TemporaryPasswordIssuance | null>(null);

  const loadMembers = useCallback(
    async (page: number, q: string, status: string, skipCache = false) => {
      if (!token) {
        if (!authLoading) setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWorkforceMembers(role, {
          token,
          page,
          limit: ITEMS_PER_PAGE,
          q: q.trim() || undefined,
          status: status || undefined,
          skipCache,
        });
        setMembers(res.members);
        setTotal(res.total);
        setPages(res.pages);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : `Failed to load ${cfg.pluralTitle.toLowerCase()}`;
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [authLoading, token, role, cfg.pluralTitle]
  );

  useEffect(() => {
    void loadMembers(currentPage, searchQuery, statusFilter, false);
  }, [loadMembers, currentPage, searchQuery, statusFilter]);

  const handleRefresh = () => {
    setCurrentPage(1);
    void loadMembers(1, searchQuery, statusFilter, true);
    toast.success(`${cfg.domainTitle} refreshed`);
  };

  const activeCount = useMemo(
    () => members.filter((m) => m.status === 'active' || m.online).length,
    [members]
  );
  const onlineCount = useMemo(() => members.filter((m) => m.online).length, [members]);
  const pendingPwdCount = useMemo(
    () => members.filter((m) => m.credentialStatus === 'temp_pending').length,
    [members]
  );
  const avgRating = useMemo(() => {
    const rated = members.filter((m) => m.rating > 0);
    if (rated.length === 0) return '—';
    return (rated.reduce((sum, m) => sum + m.rating, 0) / rated.length).toFixed(1);
  }, [members]);

  const kpiItems: WorkforceKpiItem[] = [
    {
      id: 'total',
      label: `Total ${cfg.pluralTitle}`,
      value: total,
      helper: 'Verified roster',
      icon: Icon,
      iconBgClass: cfg.theme.iconBox,
    },
    {
      id: 'online',
      label: 'Online Live',
      value: onlineCount,
      helper: 'Ready for dispatch',
      icon: Radio,
      iconBgClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'active',
      label: 'Active Status',
      value: activeCount,
      helper: 'Enabled accounts',
      icon: CheckCircle2,
      iconBgClass: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'pending-pwd',
      label: 'Temp Password',
      value: pendingPwdCount,
      helper: 'Awaiting 1st login',
      icon: KeyRound,
      iconBgClass: 'bg-amber-50 text-amber-800',
    },
    {
      id: 'rating',
      label: 'Avg Rating',
      value: avgRating,
      helper: 'Customer feedback',
      icon: Star,
      iconBgClass: 'bg-purple-50 text-purple-700',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.directoryCopy.title}
        description={cfg.directoryCopy.description}
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
            <Link href={cfg.routes.applications} className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Pending Applications
            </Link>
          </Button>
        }
      />

      <TemporaryPasswordBanner
        issuance={latestIssuance}
        onDismiss={() => setLatestIssuance(null)}
      />

      <WorkforceKpiGrid items={kpiItems} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCurrentPage(1);
            void loadMembers(1, searchQuery, statusFilter, true);
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label={`Search ${cfg.pluralTitle.toLowerCase()}`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, phone, city..."
              className={cn(
                'w-full rounded-xl border border-input bg-background py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2',
                cfg.theme.focusRing
              )}
            />
          </div>
          <Button type="submit" className={cn('rounded-xl px-4', cfg.theme.primaryButton)}>
            Search
          </Button>
        </form>

        <div className="flex gap-2">
          <select
            aria-label={`Filter ${cfg.pluralTitle.toLowerCase()} by status`}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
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
            aria-label={`Refresh ${cfg.pluralTitle.toLowerCase()}`}
            className="rounded-xl border border-input bg-background p-2.5 shadow-sm transition-colors hover:bg-accent"
          >
            <RefreshCw className={cn('h-4 w-4 text-muted-foreground', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => void loadMembers(currentPage, searchQuery, statusFilter, true)}
          retrying={loading}
          compact
        />
      )}

      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{members.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> {cfg.singularTitle.toLowerCase()}
          {total !== 1 ? 's' : ''}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : members.length === 0 ? (
        <EmptyState
          icon={Icon}
          title={cfg.directoryCopy.emptyTitle}
          description={cfg.directoryCopy.emptyDescription}
          action={
            <Link
              href={cfg.routes.applications}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Review Pending Applications
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <WorkforceMemberCard
              key={member.recordId || member.workerId}
              member={member}
              onSelect={setSelectedMember}
            />
          ))}
        </div>
      )}

      <WorkforcePagination
        currentPage={currentPage}
        totalPages={pages}
        onPageChange={setCurrentPage}
      />

      <MemberDetailModal
        member={selectedMember}
        token={token || ''}
        onClose={() => setSelectedMember(null)}
        onUpdated={(issuance) => {
          if (issuance) {
            setLatestIssuance(issuance);
            setModalIssuance(issuance);
          }
          void loadMembers(currentPage, searchQuery, statusFilter, true);
        }}
      />

      <TemporaryPasswordModal
        issuance={modalIssuance}
        onClose={() => setModalIssuance(null)}
      />
    </div>
  );
};
