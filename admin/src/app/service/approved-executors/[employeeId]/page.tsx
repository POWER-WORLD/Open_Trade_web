'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Activity,
  Clock3,
  Edit3,
  FileText,
  RefreshCw,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Unlock,
  UserCog,
  Wrench,
} from 'lucide-react';
import { ToastProvider } from '../../../../components/ui/ToastProvider';
import {
  WorkforceActivityTimeline,
  WorkforceAnalyticsCard,
  WorkforceAssignmentPanel,
  WorkforcePerformanceChart,
  WorkforceProfileHeader,
  WorkforceSecurityPanel,
  WorkforceStatusBadge,
  type WorkforceAssignmentItem,
  type WorkforceChartPoint,
  type WorkforceMetric,
  type WorkforceTimelineEvent,
} from '../../../../components/workforce';
import { fetchWorkforceAdmin, formatCurrency, formatDateTime, formatDuration, formatRelativeTime, workforceRoutes } from '../../../../lib/workforceAdmin';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ServiceExecutorDetail {
  _id: string;
  provider_id: string;
  provider_name: string;
  provider_email: string;
  provider_phone_number: string;
  city: string;
  state: string;
  address?: string;
  profileImage?: string;
  emergencyContact?: { name?: string; phone?: string } | null;
  documents?: Array<Record<string, unknown> | string>;
  certifications?: Array<Record<string, unknown> | string>;
  experienceYears: number;
  expertiseLevel?: string;
  supportedServiceTypes: string[];
  serviceCategories: string[];
  assignedRegions: string[];
  provider_status: string;
  completedServices: number;
  earnings: number;
  provider_rating: number;
  accountActivatedAt?: string | null;
  lastLoginAt?: string | null;
  lastLogoutAt?: string | null;
  deletedAt?: string | null;
  deletedBy?: string;
  passwordResetHistory?: Array<Record<string, unknown>>;
  deviceHistory?: Array<Record<string, unknown>>;
  suspiciousActivities?: Array<Record<string, unknown>>;
  online?: boolean;
}

interface ServiceAssignment {
  assignmentId: string;
  requestId?: string;
  employeeId: string;
  customerName?: string;
  customerPhone?: string;
  serviceLocation?: string;
  serviceSummary?: string;
  status: string;
  isPaid?: boolean;
  serviceFee?: number;
  priority?: string;
  assignedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  cancelledAt?: string;
  cancelledReason?: string;
}

interface WorkSessionLog {
  sessionId?: string;
  serviceId?: string;
  requestId?: string;
  employeeId?: string;
  customerName?: string;
  status?: string;
  startedAt?: string;
  endedAt?: string;
  remarks?: string;
  createdAt?: string;
  adminId?: string;
  action?: string;
  details?: Record<string, unknown>;
}

interface ActivityLog {
  action: string;
  employeeId?: string;
  adminId?: string;
  createdAt?: string;
  details?: Record<string, unknown>;
}

interface ServiceAnalytics {
  totalWorkers: number;
  activeWorkers: number;
  suspendedWorkers: number;
  activeAssignments: number;
  completedAssignments: number;
}

interface NotificationItem {
  employeeId?: string;
  title?: string;
  body?: string;
  category?: string;
  severity?: string;
  createdAt?: string;
}

interface ProfileFormState {
  provider_name: string;
  provider_email: string;
  provider_phone_number: string;
  city: string;
  state: string;
  address: string;
  expertiseLevel: string;
  experienceYears: string;
  serviceCategories: string;
  supportedServiceTypes: string;
  assignedRegions: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

interface AssignmentFormState {
  requestId: string;
  customerName: string;
  customerPhone: string;
  serviceLocation: string;
  serviceSummary: string;
  priority: string;
  serviceFee: string;
  isPaid: boolean;
}

interface StatusFormState {
  status: string;
  reason: string;
  notes: string;
}

interface PasswordFormState {
  newPassword: string;
  confirmPassword: string;
}

const listClass = 'w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-colors';
const panelClass = 'rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm';
const labelClass = 'text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500';

function splitList(value: string) {
  return value
    .split(/[;,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'SE';
}

function pushToast(title: string, description: string, kind: 'success' | 'error' | 'info' = 'info') {
  if (typeof window !== 'undefined' && (window as any).__PUSH_TOAST) {
    (window as any).__PUSH_TOAST({ title, description, kind });
    return;
  }

  if (kind === 'error') {
    console.error('[Admin] Toast error:', title, description);
  }
}

async function safeFetch<T>(path: string, params: Record<string, string | number | boolean | undefined> = {}) {
  try {
    return await fetchWorkforceAdmin<T>(path, params);
  } catch (error) {
    console.error('Request failed:', path, error);
    return null;
  }
}

function normalizeTimestamp(value: unknown): string | Date | null | undefined {
  if (typeof value === 'string' || value instanceof Date) {
    return value;
  }

  return undefined;
}

function readTextValue(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return String(record.label || record.name || record.title || record.value || record.fileUrl || record.url || record.id || '');
  }

  return '';
}

export default function ManageServiceExecutorPage({ params }: { params: Promise<{ employeeId: string }> }) {
  const router = useRouter();
  const { employeeId } = use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [detail, setDetail] = useState<ServiceExecutorDetail | null>(null);
  const [activeAssignments, setActiveAssignments] = useState<ServiceAssignment[]>([]);
  const [assignmentHistory, setAssignmentHistory] = useState<ServiceAssignment[]>([]);
  const [workSessions, setWorkSessions] = useState<WorkSessionLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [statusLogs, setStatusLogs] = useState<ActivityLog[]>([]);
  const [analytics, setAnalytics] = useState<ServiceAnalytics | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [profileForm, setProfileForm] = useState<ProfileFormState>({
    provider_name: '',
    provider_email: '',
    provider_phone_number: '',
    city: '',
    state: '',
    address: '',
    expertiseLevel: '',
    experienceYears: '',
    serviceCategories: '',
    supportedServiceTypes: '',
    assignedRegions: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });

  const [statusForm, setStatusForm] = useState<StatusFormState>({ status: '', reason: '', notes: '' });
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>({ newPassword: '', confirmPassword: '' });
  const [assignmentForm, setAssignmentForm] = useState<AssignmentFormState>({
    requestId: '',
    customerName: '',
    customerPhone: '',
    serviceLocation: '',
    serviceSummary: '',
    priority: 'normal',
    serviceFee: '',
    isPaid: false,
  });

  const loadData = async () => {
    setLoading(true);

    const [executorResult, activeResult, historyResult, workSessionResult, activityResult, statusResult, analyticsResult, notificationResult] = await Promise.all([
      safeFetch<ApiResponse<{ executor: ServiceExecutorDetail }>>(`${workforceRoutes.service.executors}/${employeeId}`),
      safeFetch<ApiResponse<{ assignments: ServiceAssignment[] }>>(workforceRoutes.service.activeServices, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ assignments: ServiceAssignment[] }>>(workforceRoutes.service.assignments, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ logs: WorkSessionLog[] }>>(workforceRoutes.service.workSessions, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ logs: ActivityLog[] }>>(workforceRoutes.service.activityMonitoring, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ logs: ActivityLog[] }>>(workforceRoutes.service.statusLogs, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ stats: ServiceAnalytics }>>(workforceRoutes.service.analytics),
      safeFetch<ApiResponse<{ notifications: NotificationItem[] }>>(workforceRoutes.service.notifications),
    ]);

    const nextDetail = executorResult?.data?.executor ?? null;

    setDetail(nextDetail);
    setActiveAssignments(activeResult?.data?.assignments ?? []);
    setAssignmentHistory(historyResult?.data?.assignments ?? []);
    setWorkSessions(workSessionResult?.data?.logs ?? []);
    setActivityLogs(activityResult?.data?.logs ?? []);
    setStatusLogs(statusResult?.data?.logs ?? []);
    setAnalytics(analyticsResult?.data?.stats ?? null);
    setNotifications((notificationResult?.data?.notifications ?? []).filter((item) => !item.employeeId || item.employeeId === employeeId));

    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, [employeeId]);

  useEffect(() => {
    if (!detail) {
      return;
    }

    setProfileForm({
      provider_name: detail.provider_name || '',
      provider_email: detail.provider_email || '',
      provider_phone_number: detail.provider_phone_number || '',
      city: detail.city || '',
      state: detail.state || '',
      address: detail.address || '',
      expertiseLevel: detail.expertiseLevel || '',
      experienceYears: String(detail.experienceYears || ''),
      serviceCategories: (detail.serviceCategories || []).join(', '),
      supportedServiceTypes: (detail.supportedServiceTypes || []).join(', '),
      assignedRegions: (detail.assignedRegions || []).join(', '),
      emergencyContactName: detail.emergencyContact?.name || '',
      emergencyContactPhone: detail.emergencyContact?.phone || '',
    });
    setStatusForm({
      status: detail.provider_status || 'active',
      reason: '',
      notes: '',
    });
  }, [detail]);

  const timelineEvents = useMemo<WorkforceTimelineEvent[]>(() => {
    const events: WorkforceTimelineEvent[] = [
      ...activityLogs.map((entry, index) => ({
        id: `activity-${index}-${entry.createdAt || entry.action}`,
        label: entry.action.replace(/_/g, ' '),
        description: entry.details?.reason ? String(entry.details.reason) : entry.details?.status ? `Status: ${String(entry.details.status)}` : `Admin: ${entry.adminId || 'system'}`,
        timestamp: entry.createdAt,
        status: String(entry.details?.status || entry.details?.newStatus || detail?.provider_status || 'active'),
        meta: entry.details?.assignmentId ? <span className="text-xs text-zinc-500">Assignment {String(entry.details.assignmentId)}</span> : null,
      })),
      ...statusLogs.map((entry, index) => ({
        id: `status-${index}-${entry.createdAt || entry.action}`,
        label: entry.action ? entry.action.replace(/_/g, ' ') : 'Status update',
        description: entry.details?.reason ? String(entry.details.reason) : `Admin: ${entry.adminId || 'system'}`,
        timestamp: entry.createdAt,
        status: String(entry.details?.newStatus || entry.details?.status || detail?.provider_status || 'active'),
      })),
      ...notifications.map((entry, index) => ({
        id: `notification-${index}-${entry.createdAt || entry.title || 'notice'}`,
        label: entry.title || 'Notification',
        description: entry.body || entry.category || 'Operational notice',
        timestamp: entry.createdAt,
        status: entry.severity || detail?.provider_status || 'active',
      })),
    ];

    return events
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 12);
  }, [activityLogs, detail?.provider_status, notifications, statusLogs]);

  const activeAssignmentItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return activeAssignments.map((assignment) => ({
      id: assignment.assignmentId,
      title: assignment.requestId ? `Request ${assignment.requestId}` : assignment.assignmentId,
      subtitle: [assignment.customerName, assignment.serviceLocation].filter(Boolean).join(' • ') || 'Service assignment',
      status: assignment.status,
      tone: assignment.status === 'completed' ? 'emerald' : assignment.status === 'failed' ? 'rose' : assignment.status === 'paused' ? 'amber' : 'blue',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>Priority: {assignment.priority || 'normal'}</span>
          <span>{assignment.isPaid ? 'Paid' : 'Unpaid'}</span>
          <span>{formatCurrency(assignment.serviceFee || 0)}</span>
        </div>
      ),
    }));
  }, [activeAssignments]);

  const assignmentHistoryItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return assignmentHistory.slice(0, 8).map((assignment) => ({
      id: assignment.assignmentId,
      title: assignment.requestId ? `Request ${assignment.requestId}` : assignment.assignmentId,
      subtitle: [assignment.customerName, assignment.serviceLocation].filter(Boolean).join(' • ') || 'Service assignment history',
      status: assignment.status,
      tone: assignment.status === 'completed' ? 'emerald' : assignment.status === 'failed' ? 'rose' : assignment.status === 'cancelled' ? 'slate' : 'blue',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>Assigned {formatRelativeTime(assignment.assignedAt || assignment.createdAt)}</span>
          {assignment.cancelledAt ? <span>Cancelled {formatDateTime(assignment.cancelledAt)}</span> : null}
        </div>
      ),
    }));
  }, [assignmentHistory]);

  const workSessionItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return workSessions.slice(0, 8).map((session, index) => ({
      id: session.sessionId || `${session.createdAt || 'session'}-${index}`,
      title: session.sessionId ? `Session ${session.sessionId}` : session.requestId ? `Request ${session.requestId}` : `Work session ${index + 1}`,
      subtitle: [session.serviceId, session.customerName].filter(Boolean).join(' • ') || session.remarks || 'Service work session',
      status: session.status || 'open',
      tone: session.status === 'completed' ? 'emerald' : session.status === 'escalated' ? 'rose' : session.status === 'paused' ? 'amber' : 'blue',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>{formatDuration(session.startedAt || session.createdAt, session.endedAt || undefined)}</span>
          <span>{formatRelativeTime(session.startedAt || session.createdAt)}</span>
        </div>
      ),
    }));
  }, [workSessions]);

  const analyticsChart = useMemo<WorkforceChartPoint[]>(() => {
    const stats = analytics ?? { totalWorkers: 0, activeWorkers: 0, suspendedWorkers: 0, activeAssignments: 0, completedAssignments: 0 };

    return [
      { label: 'Workers', value: stats.totalWorkers },
      { label: 'Active', value: stats.activeWorkers },
      { label: 'Suspended', value: stats.suspendedWorkers },
      { label: 'Assigned', value: stats.activeAssignments },
      { label: 'Completed', value: stats.completedAssignments },
    ];
  }, [analytics]);

  const headerMetrics = useMemo<WorkforceMetric[]>(() => {
    return [
      { label: 'Completed', value: detail?.completedServices || 0, tone: 'emerald', description: 'Finished service orders' },
      { label: 'Rating', value: Number(detail?.provider_rating || 0).toFixed(1), tone: 'amber', description: 'Customer feedback score' },
      { label: 'Earnings', value: formatCurrency(detail?.earnings || 0), tone: 'blue', description: 'Gross revenue tracked' },
      { label: 'Experience', value: `${detail?.experienceYears || 0} years`, tone: 'slate', description: 'Time in the field' },
    ];
  }, [detail]);

  const analyticsCards = useMemo(() => {
    const current = detail;
    const sessionCount = workSessions.length;

    return [
      {
        title: 'Completed Services',
        value: current?.completedServices || 0,
        icon: <Wrench className="h-5 w-5" />,
        tone: 'emerald' as const,
        sparkline: [8, 10, 13, 15, 18, 20, current?.completedServices || 0],
        trend: { value: current?.completedServices || 0, direction: 'up' as const, label: 'done' },
        details: 'Historical completion count',
      },
      {
        title: 'Earnings',
        value: formatCurrency(current?.earnings || 0),
        icon: <Activity className="h-5 w-5" />,
        tone: 'blue' as const,
        sparkline: [12, 17, 14, 23, 26, 29, Number(current?.earnings || 0) / 1000],
        trend: { value: Number(current?.provider_rating || 0), direction: 'up' as const, label: 'rating' },
        details: 'Gross service revenue',
      },
      {
        title: 'Work Sessions',
        value: sessionCount,
        icon: <Clock3 className="h-5 w-5" />,
        tone: 'amber' as const,
        sparkline: [2, 3, 5, 6, 4, 7, sessionCount],
        trend: { value: sessionCount, direction: 'up' as const, label: 'sessions' },
        details: 'Recent session activity',
      },
      {
        title: 'Rating',
        value: Number(current?.provider_rating || 0).toFixed(1),
        icon: <Star className="h-5 w-5" />,
        tone: 'slate' as const,
        sparkline: [72, 74, 76, 79, 81, 83, Number(current?.provider_rating || 0) * 10],
        trend: { value: Math.round(Number(current?.provider_rating || 0) * 10), direction: 'up' as const, label: 'quality' },
        details: 'Customer satisfaction',
      },
    ];
  }, [detail, workSessions.length]);

  const handleProfileSave = async () => {
    setSaving('profile');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider_name: profileForm.provider_name,
          provider_email: profileForm.provider_email,
          provider_phone_number: profileForm.provider_phone_number,
          city: profileForm.city,
          state: profileForm.state,
          address: profileForm.address,
          expertiseLevel: profileForm.expertiseLevel,
          experienceYears: profileForm.experienceYears ? Number(profileForm.experienceYears) : undefined,
          serviceCategories: splitList(profileForm.serviceCategories),
          supportedServiceTypes: splitList(profileForm.supportedServiceTypes),
          assignedRegions: splitList(profileForm.assignedRegions),
          emergencyContact: profileForm.emergencyContactName || profileForm.emergencyContactPhone ? {
            name: profileForm.emergencyContactName,
            phone: profileForm.emergencyContactPhone,
          } : undefined,
          adminId: 'admin',
        }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Service executor updated', 'Profile changes were saved.', 'success');
        await loadData();
      } else {
        pushToast('Update failed', json.message || 'Unable to save profile changes.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Profile update failed:', error);
      pushToast('Update failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleStatusApply = async () => {
    if (!statusForm.status) {
      pushToast('Status required', 'Select a status before submitting.', 'error');
      return;
    }

    setSaving('status');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusForm.status,
          reason: statusForm.reason,
          notes: statusForm.notes,
          adminId: 'admin',
        }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Status updated', `Executor is now ${statusForm.status}.`, 'success');
        await loadData();
      } else {
        pushToast('Status update failed', json.message || 'Unable to update status.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Status update failed:', error);
      pushToast('Status update failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleResetPassword = async () => {
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 8) {
      pushToast('Password too short', 'Use at least 8 characters.', 'error');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      pushToast('Password mismatch', 'The confirmation password does not match.', 'error');
      return;
    }

    setSaving('password');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: passwordForm.newPassword, adminId: 'admin' }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Password reset', 'Temporary credentials were updated.', 'success');
        setPasswordForm({ newPassword: '', confirmPassword: '' });
        await loadData();
      } else {
        pushToast('Reset failed', json.message || 'Unable to reset password.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Password reset failed:', error);
      pushToast('Reset failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleForceLogout = async () => {
    setSaving('logout');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}/force-logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: 'admin' }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Executor logged out', 'Current session was terminated.', 'success');
        await loadData();
      } else {
        pushToast('Logout failed', json.message || 'Unable to force logout.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Force logout failed:', error);
      pushToast('Logout failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this service executor? This will mark the account as deleted.')) {
      return;
    }

    setSaving('delete');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: 'admin' }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Executor removed', 'The account has been marked deleted.', 'success');
        router.push('/service/approved-executors');
      } else {
        pushToast('Delete failed', json.message || 'Unable to delete the executor.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Account deletion failed:', error);
      pushToast('Delete failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleCreateAssignment = async () => {
    if (!assignmentForm.requestId || !assignmentForm.customerName || !assignmentForm.serviceLocation) {
      pushToast('Missing fields', 'Request ID, customer name, and service location are required.', 'error');
      return;
    }

    setSaving('assignment');
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: assignmentForm.requestId,
          employeeId,
          customerName: assignmentForm.customerName,
          customerPhone: assignmentForm.customerPhone,
          serviceLocation: assignmentForm.serviceLocation,
          serviceSummary: assignmentForm.serviceSummary,
          priority: assignmentForm.priority,
          serviceFee: assignmentForm.serviceFee ? Number(assignmentForm.serviceFee) : undefined,
          isPaid: assignmentForm.isPaid,
          adminId: 'admin',
        }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Assignment created', 'Service work assigned to this executor.', 'success');
        setAssignmentForm({
          requestId: '',
          customerName: '',
          customerPhone: '',
          serviceLocation: '',
          serviceSummary: '',
          priority: 'normal',
          serviceFee: '',
          isPaid: false,
        });
        await loadData();
      } else {
        pushToast('Assignment failed', json.message || 'Unable to create assignment.', 'error');
      }
    } catch (error) {
      console.error('[Admin/ServiceExecutor] Assignment creation failed:', error);
      pushToast('Assignment failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const headerChips = useMemo(
    () => [
      { label: detail?.serviceCategories?.length ? `${detail.serviceCategories.length} categories` : 'No categories mapped', tone: 'slate' as const },
      { label: detail?.supportedServiceTypes?.length ? `${detail.supportedServiceTypes.length} service types` : 'No service types', tone: 'slate' as const },
      { label: detail?.lastLoginAt ? `Last login ${formatRelativeTime(detail.lastLoginAt)}` : 'No login recorded', tone: 'slate' as const },
    ],
    [detail],
  );

  const serviceCategories = detail?.serviceCategories ?? [];
  const supportedServiceTypes = detail?.supportedServiceTypes ?? [];
  const assignedRegions = detail?.assignedRegions ?? [];
  const certifications = detail?.certifications ?? [];
  const documents = detail?.documents ?? [];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="text-zinc-500">Service executor not found.</p>
        <Link href="/service/approved-executors" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 shadow-sm">
          <ArrowLeft className="h-4 w-4" />
          Back to approved executors
        </Link>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between gap-3">
          <Link href="/service/approved-executors" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-100 shadow-sm">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-100 shadow-sm cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        <WorkforceProfileHeader
          imageUrl={detail.profileImage || null}
          initials={initials(detail.provider_name)}
          employeeId={detail.provider_id}
          fullName={detail.provider_name}
          subtitle={`${detail.city || 'Unassigned city'}${detail.state ? `, ${detail.state}` : ''}${detail.address ? ` • ${detail.address}` : ''}${detail.expertiseLevel ? ` • ${detail.expertiseLevel}` : ''}`}
          status={detail.provider_status}
          online={Boolean(detail.online)}
          chips={headerChips}
          metrics={headerMetrics}
          actions={
            <>
              <button type="button" onClick={() => void handleForceLogout()} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer">
                <Unlock className="h-3.5 w-3.5" />
                Force logout
              </button>
              <button type="button" onClick={() => document.getElementById('profile-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black cursor-pointer shadow-sm">
                <Edit3 className="h-3.5 w-3.5" />
                Edit profile
              </button>
              <button type="button" onClick={() => void handleDelete()} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {analyticsCards.map((card) => (
            <WorkforceAnalyticsCard key={card.title} title={card.title} value={card.value} icon={card.icon} tone={card.tone} sparkline={card.sparkline} trend={card.trend} details={card.details} />
          ))}
        </div>

        <WorkforcePerformanceChart
          title="Operational snapshot"
          subtitle="Live workforce distribution and assignment throughput."
          data={analyticsChart}
          chartType="bar"
          tone="slate"
          valueLabel="Count"
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)]">
          <div className="space-y-6">
            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">Operational details</h2>
                  <p className="mt-1 text-sm text-zinc-500">Service profile, coverage, and field readiness data.</p>
                </div>
                <WorkforceStatusBadge status={detail.provider_status} online={Boolean(detail.online)} />
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <p className={labelClass}>Account activated</p>
                  <p className="mt-2 text-sm text-zinc-900">{formatDateTime(detail.accountActivatedAt)}</p>
                  <p className="mt-1 text-xs text-zinc-400">{formatRelativeTime(detail.accountActivatedAt)}</p>
                </div>
                <div>
                  <p className={labelClass}>Last login</p>
                  <p className="mt-2 text-sm text-zinc-900">{formatDateTime(detail.lastLoginAt)}</p>
                  <p className="mt-1 text-xs text-zinc-400">{formatRelativeTime(detail.lastLoginAt)}</p>
                </div>
                <div>
                  <p className={labelClass}>Last logout</p>
                  <p className="mt-2 text-sm text-zinc-900">{formatDateTime(detail.lastLogoutAt)}</p>
                  <p className="mt-1 text-xs text-zinc-400">{formatRelativeTime(detail.lastLogoutAt)}</p>
                </div>
                <div>
                  <p className={labelClass}>Experience</p>
                  <p className="mt-2 text-sm text-zinc-900">{detail.experienceYears || 0} years</p>
                  <p className="mt-1 text-xs text-zinc-400">{detail.expertiseLevel || 'No expertise level set'}</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <p className={labelClass}>Service categories</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {serviceCategories.length > 0 ? serviceCategories.map((category) => (
                      <span key={category} className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">{category}</span>
                    )) : <span className="text-sm text-zinc-400">No service categories mapped</span>}
                  </div>
                </div>
                <div>
                  <p className={labelClass}>Service types and regions</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {supportedServiceTypes.length > 0 ? supportedServiceTypes.map((serviceType) => (
                      <span key={serviceType} className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">{serviceType}</span>
                    )) : <span className="text-sm text-zinc-400">No service types mapped</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {assignedRegions.length > 0 ? assignedRegions.map((region) => (
                      <span key={region} className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">{region}</span>
                    )) : <span className="text-sm text-zinc-400">No regions mapped</span>}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <p className={labelClass}>Emergency contact</p>
                  <p className="mt-2 text-sm text-zinc-900">{detail.emergencyContact?.name || 'No contact on record'}</p>
                  <p className="mt-1 text-xs text-zinc-400">{detail.emergencyContact?.phone || 'No phone on record'}</p>
                </div>
                <div>
                  <p className={labelClass}>Account notes</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{detail.deletedAt ? `Deleted ${formatDateTime(detail.deletedAt)} by ${detail.deletedBy || 'admin'}.` : 'No deletion or suspension markers on record.'}</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <p className={labelClass}>Certifications</p>
                  <div className="mt-2 space-y-2">
                    {certifications.length > 0 ? certifications.map((cert, index) => (
                      <div key={index} className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 text-sm text-zinc-700">
                        {readTextValue(cert) || `Certification ${index + 1}`}
                      </div>
                    )) : <p className="text-sm text-zinc-400">No certifications uploaded</p>}
                  </div>
                </div>
                <div>
                  <p className={labelClass}>Documents</p>
                  <div className="mt-2 space-y-2">
                    {documents.length > 0 ? documents.map((document, index) => (
                      <div key={index} className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 text-sm text-zinc-700">
                        {readTextValue(document) || `Document ${index + 1}`}
                      </div>
                    )) : <p className="text-sm text-zinc-400">No documents uploaded</p>}
                  </div>
                </div>
              </div>
            </section>

            <WorkforceAssignmentPanel
              title="Active service assignments"
              subtitle="Assignments currently in queue or in motion."
              items={activeAssignmentItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No active assignments found for this executor.</div>}
            />

            <WorkforceAssignmentPanel
              title="Assignment history"
              subtitle="Recent service work for this executor."
              items={assignmentHistoryItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No assignment history found.</div>}
            />

            <WorkforceAssignmentPanel
              title="Work sessions"
              subtitle="Session logs and service execution timing."
              items={workSessionItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No work sessions found.</div>}
            />

            <WorkforceActivityTimeline
              title="Activity timeline"
              subtitle="Merged operational events, status changes, and notifications."
              events={timelineEvents}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No activity available yet.</div>}
            />

            <WorkforceSecurityPanel
              title="Security and session history"
              subtitle="Audit trail, device history, and protection signals."
              accountStatus={detail.provider_status}
              online={Boolean(detail.online)}
              lastLoginAt={detail.lastLoginAt}
              passwordResetHistory={detail.passwordResetHistory?.map((event, index) => ({
                id: `reset-${index}`,
                label: `Reset ${index + 1}`,
                description: String(event.performedBy || event.adminId || 'admin'),
                timestamp: normalizeTimestamp(event.resetAt || event.createdAt),
              }))}
              deviceHistory={detail.deviceHistory?.map((event, index) => ({
                id: `device-${index}`,
                label: String(event.deviceName || event.deviceId || event.ipAddress || `Device ${index + 1}`),
                description: String(event.platform || event.browser || event.location || 'Device session'),
                timestamp: normalizeTimestamp(event.lastSeenAt || event.createdAt),
              }))}
              suspiciousActivities={detail.suspiciousActivities?.map((event, index) => ({
                id: `suspicious-${index}`,
                label: String(event.title || event.reason || `Flag ${index + 1}`),
                description: String(event.description || event.details || 'Suspicious activity'),
                timestamp: normalizeTimestamp(event.createdAt || event.detectedAt),
              }))}
            />
          </div>

          <aside className="space-y-4">
            <section id="profile-editor" className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Profile editor</h3>
                  <p className="mt-1 text-sm text-zinc-500">Adjust service coverage and core contact details.</p>
                </div>
                <UserCog className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>Full name</label>
                  <input value={profileForm.provider_name} onChange={(event) => setProfileForm((current) => ({ ...current, provider_name: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input value={profileForm.provider_email} onChange={(event) => setProfileForm((current) => ({ ...current, provider_email: event.target.value }))} className={listClass} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Phone</label>
                    <input value={profileForm.provider_phone_number} onChange={(event) => setProfileForm((current) => ({ ...current, provider_phone_number: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Experience years</label>
                    <input type="number" value={profileForm.experienceYears} onChange={(event) => setProfileForm((current) => ({ ...current, experienceYears: event.target.value }))} className={listClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Expertise level</label>
                  <input value={profileForm.expertiseLevel} onChange={(event) => setProfileForm((current) => ({ ...current, expertiseLevel: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>City</label>
                  <input value={profileForm.city} onChange={(event) => setProfileForm((current) => ({ ...current, city: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>State</label>
                  <input value={profileForm.state} onChange={(event) => setProfileForm((current) => ({ ...current, state: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>Address</label>
                  <textarea value={profileForm.address} onChange={(event) => setProfileForm((current) => ({ ...current, address: event.target.value }))} className={`${listClass} min-h-24`} />
                </div>
                <div>
                  <label className={labelClass}>Service categories</label>
                  <textarea value={profileForm.serviceCategories} onChange={(event) => setProfileForm((current) => ({ ...current, serviceCategories: event.target.value }))} placeholder="Installation, repair, maintenance" className={`${listClass} min-h-20`} />
                </div>
                <div>
                  <label className={labelClass}>Supported service types</label>
                  <textarea value={profileForm.supportedServiceTypes} onChange={(event) => setProfileForm((current) => ({ ...current, supportedServiceTypes: event.target.value }))} placeholder="Home visit, pickup, emergency" className={`${listClass} min-h-20`} />
                </div>
                <div>
                  <label className={labelClass}>Assigned regions</label>
                  <textarea value={profileForm.assignedRegions} onChange={(event) => setProfileForm((current) => ({ ...current, assignedRegions: event.target.value }))} placeholder="North, South, East" className={`${listClass} min-h-20`} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Emergency contact name</label>
                    <input value={profileForm.emergencyContactName} onChange={(event) => setProfileForm((current) => ({ ...current, emergencyContactName: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Emergency contact phone</label>
                    <input value={profileForm.emergencyContactPhone} onChange={(event) => setProfileForm((current) => ({ ...current, emergencyContactPhone: event.target.value }))} className={listClass} />
                  </div>
                </div>
              </div>

              <button type="button" disabled={saving === 'profile'} onClick={() => void handleProfileSave()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm">
                <Edit3 className="h-4 w-4" />
                {saving === 'profile' ? 'Saving profile...' : 'Save profile'}
              </button>
            </section>

            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Status management</h3>
                  <p className="mt-1 text-sm text-zinc-500">Update the executor's operational state.</p>
                </div>
                <Clock3 className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>Status</label>
                  <select value={statusForm.status} onChange={(event) => setStatusForm((current) => ({ ...current, status: event.target.value }))} className={listClass}>
                    {['active', 'busy', 'offline', 'suspended', 'blocked', 'unavailable', 'deleted'].map((option) => (
                      <option key={option} value={option}>
                        {option.replace(/_/g, ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Reason</label>
                  <textarea value={statusForm.reason} onChange={(event) => setStatusForm((current) => ({ ...current, reason: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <div>
                  <label className={labelClass}>Notes</label>
                  <textarea value={statusForm.notes} onChange={(event) => setStatusForm((current) => ({ ...current, notes: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
              </div>

              <button type="button" disabled={saving === 'status'} onClick={() => void handleStatusApply()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm">
                <ShieldCheck className="h-4 w-4" />
                {saving === 'status' ? 'Updating status...' : 'Apply status'}
              </button>
            </section>

            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Security actions</h3>
                  <p className="mt-1 text-sm text-zinc-500">Reset credentials or terminate the current session.</p>
                </div>
                <Shield className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>New password</label>
                  <input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>Confirm password</label>
                  <input type="password" value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} className={listClass} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" disabled={saving === 'password'} onClick={() => void handleResetPassword()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm">
                  <Unlock className="h-4 w-4" />
                  {saving === 'password' ? 'Resetting...' : 'Reset password'}
                </button>
                <button type="button" disabled={saving === 'logout'} onClick={() => void handleForceLogout()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer">
                  <ShieldCheck className="h-4 w-4" />
                  {saving === 'logout' ? 'Logging out...' : 'Force logout'}
                </button>
              </div>
            </section>

            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Create assignment</h3>
                  <p className="mt-1 text-sm text-zinc-500">Dispatch a service request directly to this executor.</p>
                </div>
                <Wrench className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>Request ID</label>
                  <input value={assignmentForm.requestId} onChange={(event) => setAssignmentForm((current) => ({ ...current, requestId: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>Customer name</label>
                  <input value={assignmentForm.customerName} onChange={(event) => setAssignmentForm((current) => ({ ...current, customerName: event.target.value }))} className={listClass} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Customer phone</label>
                    <input value={assignmentForm.customerPhone} onChange={(event) => setAssignmentForm((current) => ({ ...current, customerPhone: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Priority</label>
                    <select value={assignmentForm.priority} onChange={(event) => setAssignmentForm((current) => ({ ...current, priority: event.target.value }))} className={listClass}>
                      {['low', 'normal', 'high', 'urgent'].map((option) => (
                        <option key={option} value={option}>{option.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Service location</label>
                  <textarea value={assignmentForm.serviceLocation} onChange={(event) => setAssignmentForm((current) => ({ ...current, serviceLocation: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <div>
                  <label className={labelClass}>Service summary</label>
                  <textarea value={assignmentForm.serviceSummary} onChange={(event) => setAssignmentForm((current) => ({ ...current, serviceSummary: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Service fee</label>
                    <input type="number" value={assignmentForm.serviceFee} onChange={(event) => setAssignmentForm((current) => ({ ...current, serviceFee: event.target.value }))} className={listClass} />
                  </div>
                  <label className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800">
                    <input type="checkbox" checked={assignmentForm.isPaid} onChange={(event) => setAssignmentForm((current) => ({ ...current, isPaid: event.target.checked }))} className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" />
                    Paid service
                  </label>
                </div>
              </div>

              <button type="button" disabled={saving === 'assignment'} onClick={() => void handleCreateAssignment()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm">
                <Wrench className="h-4 w-4" />
                {saving === 'assignment' ? 'Creating...' : 'Create assignment'}
              </button>
            </section>

            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Quick checks</h3>
                  <p className="mt-1 text-sm text-zinc-500">Fast signals for daily operations.</p>
                </div>
                <FileText className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3 text-sm text-zinc-600">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">Current state</p>
                  <p className="mt-1 font-medium text-zinc-900">{detail.provider_status}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">Last observed</p>
                  <p className="mt-1 font-medium text-zinc-900">{detail.lastLoginAt ? formatDateTime(detail.lastLoginAt) : 'No login recorded'}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">Workload</p>
                  <p className="mt-1 font-medium text-zinc-900">{activeAssignments.length} active assignments</p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </ToastProvider>
  );
}