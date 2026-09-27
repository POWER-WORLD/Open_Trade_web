'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock3,
  CreditCard,
  Edit3,
  MapPin,
  Package,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  Truck,
  Unlock,
  UserCog,
} from 'lucide-react';
import { ToastProvider } from '../../../../components/ui/ToastProvider';
import {
  WorkforceActivityTimeline,
  WorkforceAnalyticsCard,
  WorkforceAssignmentPanel,
  WorkforceProfileHeader,
  WorkforceSecurityPanel,
  WorkforceStatusBadge,
  type WorkforceAssignmentItem,
  type WorkforceChartPoint,
  type WorkforceMetric,
  type WorkforceTimelineEvent,
} from '../../../../components/workforce';
import { fetchWorkforceAdmin, formatCurrency, formatDateTime, formatRelativeTime, workforceRoutes } from '../../../../lib/workforceAdmin';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface DeliveryWorkerDetail {
  _id: string;
  delivery_id?: string;
  employeeId: string;
  delivery_full_name?: string;
  fullName: string;
  delivery_email?: string;
  email: string;
  delivery_phone_number?: string;
  phone: string;
  city: string;
  state: string;
  address?: string;
  profileImage?: string;
  delivery_vehicle_type?: string;
  vehicleType: string;
  delivery_vehicle_number?: string;
  vehicleNumber?: string;
  vehicleModel?: string;
  deliveryType?: string;
  operationalStatus?: string;
  shiftInfo?: string | Record<string, unknown> | null;
  currentWorkload?: number;
  assignedRegions: string[];
  delivery_status?: string;
  status: string;
  completedDeliveries: number;
  failedDeliveries: number;
  customerRating: number;
  deliveryCompletionRate: number;
  totalCODCollected: number;
  totalEarnings: number;
  accountActivatedAt?: string | null;
  lastLoginAt?: string | null;
  lastLogoutAt?: string | null;
  deletedAt?: string | null;
  deletedBy?: string;
  statusReason?: string;
  statusNotes?: string;
  statusChangedAt?: string | null;
  suspendedBy?: string;
  previousStatus?: string;
  deviceHistory?: Array<Record<string, unknown>>;
  suspiciousActivities?: Array<Record<string, unknown>>;
  passwordResetHistory?: Array<Record<string, unknown>>;
  online?: boolean;
}

interface DeliveryAssignment {
  assignmentId: string;
  orderId?: string;
  employeeId: string;
  customerName?: string;
  customerPhone?: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  status: string;
  isCOD?: boolean;
  codAmount?: number;
  codSettlementStatus?: string;
  deliveryZone?: string;
  priority?: string;
  workloadNotes?: string;
  estimatedDeliveryTime?: string;
  assignedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  failedAt?: string;
  failureReason?: string;
  cancelledAt?: string;
  cancelledReason?: string;
}

interface ActivityLog {
  action: string;
  employeeId?: string;
  adminId?: string;
  createdAt?: string;
  details?: Record<string, unknown>;
}

interface CodSummary {
  totalDue: number;
  totalCollected: number;
  pending: number;
  pendingCount: number;
  settledCount: number;
  collectedCount: number;
  flaggedCount: number;
  averageTicket: number;
  settlementRate: number;
}

interface CodSettlement {
  settlementBatchId: string;
  employeeId: string;
  status: string;
  amount?: number;
  notes?: string;
  processedAt?: string;
  createdAt?: string;
  processedBy?: string;
}

interface DeliveryAnalytics {
  totalWorkers: number;
  activeWorkers: number;
  suspendedWorkers: number;
  activeAssignments: number;
  completedAssignments: number;
}

interface DeliveryNotification {
  employeeId?: string;
  title?: string;
  body?: string;
  category?: string;
  severity?: string;
  createdAt?: string;
}

interface ProfileFormState {
  delivery_full_name: string;
  delivery_email: string;
  delivery_phone_number: string;
  city: string;
  state: string;
  address: string;
  delivery_vehicle_type: string;
  delivery_vehicle_number: string;
  vehicleModel: string;
  assignedRegions: string;
}

interface AssignmentFormState {
  orderId: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  deliveryZone: string;
  priority: string;
  codAmount: string;
  estimatedDeliveryTime: string;
  workloadNotes: string;
  isCOD: boolean;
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

const listClass = 'w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900';
const panelClass = 'rounded-xl border border-zinc-200 bg-white p-5 shadow-sm';
const labelClass = 'text-xs font-semibold uppercase tracking-wider text-zinc-500';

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
    .join('') || 'DA';
}

function pushToast(title: string, description: string, kind: 'success' | 'error' | 'info' = 'info') {
  if (typeof window !== 'undefined' && (window as any).__PUSH_TOAST) {
    (window as any).__PUSH_TOAST({ title, description, kind });
    return;
  }

  if (kind === 'error') {
    console.error(title, description);
  } else {
    console.log(title, description);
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

export default function ManageDeliveryAgentPage({ params }: { params: Promise<{ employeeId: string }> }) {
  const router = useRouter();
  const { employeeId } = use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [detail, setDetail] = useState<DeliveryWorkerDetail | null>(null);
  const [activeDeliveries, setActiveDeliveries] = useState<DeliveryAssignment[]>([]);
  const [assignmentHistory, setAssignmentHistory] = useState<DeliveryAssignment[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [statusLogs, setStatusLogs] = useState<ActivityLog[]>([]);
  const [codSummary, setCodSummary] = useState<CodSummary | null>(null);
  const [codSettlements, setCodSettlements] = useState<CodSettlement[]>([]);
  const [analytics, setAnalytics] = useState<DeliveryAnalytics | null>(null);
  const [notifications, setNotifications] = useState<DeliveryNotification[]>([]);

  const [profileForm, setProfileForm] = useState<ProfileFormState>({
    delivery_full_name: '',
    delivery_email: '',
    delivery_phone_number: '',
    city: '',
    state: '',
    address: '',
    delivery_vehicle_type: '',
    delivery_vehicle_number: '',
    vehicleModel: '',
    assignedRegions: '',
  });

  const [statusForm, setStatusForm] = useState<StatusFormState>({ status: '', reason: '', notes: '' });
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>({ newPassword: '', confirmPassword: '' });
  const [assignmentForm, setAssignmentForm] = useState<AssignmentFormState>({
    orderId: '',
    customerName: '',
    customerPhone: '',
    pickupAddress: '',
    deliveryAddress: '',
    deliveryZone: '',
    priority: 'normal',
    codAmount: '',
    estimatedDeliveryTime: '',
    workloadNotes: '',
    isCOD: false,
  });

  const loadData = async () => {
    setLoading(true);

    const [agentResult, activeResult, historyResult, activityResult, statusResult, codResult, settlementResult, analyticsResult, notificationResult] = await Promise.all([
      safeFetch<ApiResponse<{ agent: DeliveryWorkerDetail }>>(`${workforceRoutes.delivery.agents}/${employeeId}`),
      safeFetch<ApiResponse<{ assignments: DeliveryAssignment[] }>>(workforceRoutes.delivery.activeDeliveries, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ assignments: DeliveryAssignment[] }>>(workforceRoutes.delivery.assignments, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ logs: ActivityLog[] }>>(workforceRoutes.delivery.activityMonitoring, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ logs: ActivityLog[] }>>(workforceRoutes.delivery.statusLogs, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ summary: CodSummary }>>(workforceRoutes.delivery.codStatus),
      safeFetch<ApiResponse<{ settlements: CodSettlement[] }>>(workforceRoutes.delivery.codSettlements, { employeeId, limit: 12 }),
      safeFetch<ApiResponse<{ stats: DeliveryAnalytics }>>(workforceRoutes.delivery.analytics),
      safeFetch<ApiResponse<{ notifications: DeliveryNotification[] }>>(workforceRoutes.delivery.notifications),
    ]);

    const nextDetail = agentResult?.data?.agent ?? null;

    setDetail(nextDetail);
    setActiveDeliveries(activeResult?.data?.assignments ?? []);
    setAssignmentHistory(historyResult?.data?.assignments ?? []);
    setActivityLogs(activityResult?.data?.logs ?? []);
    setStatusLogs(statusResult?.data?.logs ?? []);
    setCodSummary(codResult?.data?.summary ?? null);
    setCodSettlements(settlementResult?.data?.settlements ?? []);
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
      delivery_full_name: detail.delivery_full_name || detail.fullName || '',
      delivery_email: detail.delivery_email || detail.email || '',
      delivery_phone_number: detail.delivery_phone_number || detail.phone || '',
      city: detail.city || '',
      state: detail.state || '',
      address: detail.address || '',
      delivery_vehicle_type: detail.delivery_vehicle_type || detail.vehicleType || '',
      delivery_vehicle_number: detail.delivery_vehicle_number || detail.vehicleNumber || '',
      vehicleModel: detail.vehicleModel || '',
      assignedRegions: (detail.assignedRegions || []).join(', '),
    });
    setStatusForm({
      status: detail.status || 'active',
      reason: detail.statusReason || '',
      notes: detail.statusNotes || '',
    });
  }, [detail]);

  const timelineEvents = useMemo<WorkforceTimelineEvent[]>(() => {
    const events: WorkforceTimelineEvent[] = [
      ...activityLogs.map((entry, index) => ({
        id: `activity-${index}-${entry.createdAt || entry.action}`,
        label: entry.action.replace(/_/g, ' '),
        description: entry.details?.reason ? String(entry.details.reason) : entry.details?.status ? `Status: ${String(entry.details.status)}` : `Admin: ${entry.adminId || 'system'}`,
        timestamp: entry.createdAt,
        status: String(entry.details?.status || entry.details?.newStatus || detail?.status || 'active'),
        meta: entry.details?.assignmentId ? <span className="text-xs text-zinc-500">Assignment {String(entry.details.assignmentId)}</span> : null,
      })),
      ...statusLogs.map((entry, index) => ({
        id: `status-${index}-${entry.createdAt || entry.action}`,
        label: entry.action ? entry.action.replace(/_/g, ' ') : 'Status update',
        description: entry.details?.reason ? String(entry.details.reason) : `Admin: ${entry.adminId || 'system'}`,
        timestamp: entry.createdAt,
        status: String(entry.details?.newStatus || entry.details?.status || detail?.status || 'active'),
      })),
      ...notifications.map((entry, index) => ({
        id: `notification-${index}-${entry.createdAt || entry.title || 'notice'}`,
        label: entry.title || 'Notification',
        description: entry.body || entry.category || 'Operational notice',
        timestamp: entry.createdAt,
        status: entry.severity || detail?.status || 'active',
      })),
    ];

    return events
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 12);
  }, [activityLogs, detail?.status, notifications, statusLogs]);

  const activeDeliveryItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return activeDeliveries.map((assignment) => ({
      id: assignment.assignmentId,
      title: assignment.orderId ? `Order ${assignment.orderId}` : assignment.assignmentId,
      subtitle: [assignment.customerName, assignment.deliveryAddress || assignment.pickupAddress].filter(Boolean).join(' • ') || 'Delivery assignment',
      status: assignment.status,
      tone: assignment.status === 'delivered' ? 'emerald' : assignment.status === 'failed' ? 'rose' : assignment.status === 'delayed' ? 'amber' : 'blue',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>{assignment.deliveryZone || 'No zone'}</span>
          <span>Priority: {assignment.priority || 'normal'}</span>
          {assignment.isCOD ? <span>COD {formatCurrency(assignment.codAmount || 0)}</span> : <span>Non-COD</span>}
        </div>
      ),
    }));
  }, [activeDeliveries]);

  const assignmentHistoryItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return assignmentHistory.slice(0, 8).map((assignment) => ({
      id: assignment.assignmentId,
      title: assignment.orderId ? `Order ${assignment.orderId}` : assignment.assignmentId,
      subtitle: [assignment.customerName, assignment.deliveryAddress || assignment.pickupAddress].filter(Boolean).join(' • ') || 'Delivery assignment history',
      status: assignment.status,
      tone: assignment.status === 'delivered' ? 'emerald' : assignment.status === 'failed' ? 'rose' : assignment.status === 'cancelled' ? 'slate' : 'blue',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>Assigned {formatRelativeTime(assignment.assignedAt || assignment.createdAt)}</span>
          {assignment.failedAt ? <span>Failed {formatDateTime(assignment.failedAt)}</span> : null}
          {assignment.cancelledAt ? <span>Cancelled {formatDateTime(assignment.cancelledAt)}</span> : null}
        </div>
      ),
    }));
  }, [assignmentHistory]);

  const codSettlementItems = useMemo<WorkforceAssignmentItem[]>(() => {
    return codSettlements.slice(0, 8).map((settlement) => ({
      id: settlement.settlementBatchId,
      title: settlement.settlementBatchId,
      subtitle: [settlement.processedBy, settlement.notes].filter(Boolean).join(' • ') || 'COD settlement batch',
      status: settlement.status,
      tone: settlement.status === 'settled' ? 'emerald' : settlement.status === 'flagged' ? 'rose' : 'amber',
      meta: (
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span>{formatCurrency(settlement.amount || 0)}</span>
          <span>{formatRelativeTime(settlement.processedAt || settlement.createdAt)}</span>
        </div>
      ),
    }));
  }, [codSettlements]);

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
    const current = detail ?? ({ completedDeliveries: 0, failedDeliveries: 0, customerRating: 0, deliveryCompletionRate: 0, totalCODCollected: 0, totalEarnings: 0 } as DeliveryWorkerDetail);

    return [
      { label: 'Completed', value: current.completedDeliveries, tone: 'emerald', description: 'Successful deliveries' },
      { label: 'Failed', value: current.failedDeliveries, tone: 'rose', description: 'Problem deliveries' },
      { label: 'Completion', value: `${Number(current.deliveryCompletionRate || 0).toFixed(1)}%`, tone: 'blue', description: 'Operational efficiency' },
      { label: 'Rating', value: Number(current.customerRating || 0).toFixed(1), tone: 'amber', description: 'Customer feedback score' },
    ];
  }, [detail]);

  const analyticsCards = useMemo(() => {
    const current = detail;
    const settlementRate = codSummary?.settlementRate ?? 0;
    const pendingSettlement = codSummary?.pending ?? 0;

    return [
      {
        title: 'COD Collected',
        value: formatCurrency(current?.totalCODCollected || 0),
        icon: <CreditCard className="h-5 w-5" />,
        tone: 'amber' as const,
        sparkline: [12, 18, 11, 24, 28, 21, Number(current?.totalCODCollected || 0) / 1000],
        trend: { value: Math.round(settlementRate), direction: 'up' as const, label: 'settled' },
        details: `${pendingSettlement} pending settlements`,
      },
      {
        title: 'Earnings',
        value: formatCurrency(current?.totalEarnings || 0),
        icon: <Truck className="h-5 w-5" />,
        tone: 'emerald' as const,
        sparkline: [14, 16, 19, 25, 21, 30, Number(current?.totalEarnings || 0) / 1000],
        trend: { value: Math.round(Number(current?.deliveryCompletionRate || 0)), direction: 'up' as const, label: 'completion' },
        details: 'Estimated gross earnings',
      },
      {
        title: 'Active Deliveries',
        value: activeDeliveries.length,
        icon: <Package className="h-5 w-5" />,
        tone: 'blue' as const,
        sparkline: [4, 5, 7, 9, 6, 8, activeDeliveries.length],
        trend: { value: activeDeliveries.length, direction: 'up' as const, label: 'open' },
        details: 'Currently assigned work',
      },
      {
        title: 'Settlement Rate',
        value: `${settlementRate.toFixed(1)}%`,
        icon: <ShieldCheck className="h-5 w-5" />,
        tone: 'slate' as const,
        sparkline: [65, 68, 72, 74, 77, 80, settlementRate],
        trend: { value: settlementRate, direction: 'up' as const, label: 'COD' },
        details: codSummary ? `${codSummary.settledCount} settled batches` : 'Settlement data unavailable',
      },
    ];
  }, [activeDeliveries.length, codSummary, detail]);

  const handleProfileSave = async () => {
    setSaving('profile');
    try {
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delivery_full_name: profileForm.delivery_full_name,
          delivery_email: profileForm.delivery_email,
          delivery_phone_number: profileForm.delivery_phone_number,
          city: profileForm.city,
          state: profileForm.state,
          address: profileForm.address,
          delivery_vehicle_type: profileForm.delivery_vehicle_type,
          delivery_vehicle_number: profileForm.delivery_vehicle_number,
          vehicleModel: profileForm.vehicleModel,
          assignedRegions: splitList(profileForm.assignedRegions),
          adminId: 'admin',
        }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Delivery agent updated', 'Profile changes were saved.', 'success');
        await loadData();
      } else {
        pushToast('Update failed', json.message || 'Unable to save profile changes.', 'error');
      }
    } catch (error) {
      console.error(error);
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
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}`, {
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
        pushToast('Status updated', `Agent is now ${statusForm.status}.`, 'success');
        await loadData();
      } else {
        pushToast('Status update failed', json.message || 'Unable to update status.', 'error');
      }
    } catch (error) {
      console.error(error);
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
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}/reset-password`, {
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
      console.error(error);
      pushToast('Reset failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleForceLogout = async () => {
    setSaving('logout');
    try {
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}/force-logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: 'admin' }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Agent logged out', 'Current session was terminated.', 'success');
        await loadData();
      } else {
        pushToast('Logout failed', json.message || 'Unable to force logout.', 'error');
      }
    } catch (error) {
      console.error(error);
      pushToast('Logout failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this delivery agent? This will mark the account as deleted.')) {
      return;
    }

    setSaving('delete');
    try {
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: 'admin' }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Agent removed', 'The account has been marked deleted.', 'success');
        router.push('/delivery/approved-agents');
      } else {
        pushToast('Delete failed', json.message || 'Unable to delete the agent.', 'error');
      }
    } catch (error) {
      console.error(error);
      pushToast('Delete failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const handleCreateAssignment = async () => {
    if (!assignmentForm.orderId || !assignmentForm.customerName || !assignmentForm.deliveryAddress) {
      pushToast('Missing fields', 'Order ID, customer name, and delivery address are required.', 'error');
      return;
    }

    setSaving('assignment');
    try {
      const response = await fetch(`/api/admin/delivery/agents/${employeeId}/assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: assignmentForm.orderId,
          employeeId,
          customerName: assignmentForm.customerName,
          customerPhone: assignmentForm.customerPhone,
          pickupAddress: assignmentForm.pickupAddress,
          deliveryAddress: assignmentForm.deliveryAddress,
          deliveryZone: assignmentForm.deliveryZone,
          priority: assignmentForm.priority,
          codAmount: assignmentForm.codAmount ? Number(assignmentForm.codAmount) : undefined,
          estimatedDeliveryTime: assignmentForm.estimatedDeliveryTime,
          workloadNotes: assignmentForm.workloadNotes,
          isCOD: assignmentForm.isCOD,
          adminId: 'admin',
        }),
      });
      const json = await response.json();

      if (json.success) {
        pushToast('Assignment created', 'Delivery order assigned to this agent.', 'success');
        setAssignmentForm({
          orderId: '',
          customerName: '',
          customerPhone: '',
          pickupAddress: '',
          deliveryAddress: '',
          deliveryZone: '',
          priority: 'normal',
          codAmount: '',
          estimatedDeliveryTime: '',
          workloadNotes: '',
          isCOD: false,
        });
        await loadData();
      } else {
        pushToast('Assignment failed', json.message || 'Unable to create assignment.', 'error');
      }
    } catch (error) {
      console.error(error);
      pushToast('Assignment failed', 'Network or server error.', 'error');
    } finally {
      setSaving(null);
    }
  };

  const headerChips = useMemo(
    () => [
      { label: detail?.assignedRegions?.length ? `${detail.assignedRegions.length} regions` : 'No region mapped', tone: 'blue' as const },
      { label: detail?.operationalStatus || 'Operational profile', tone: 'slate' as const },
      { label: detail?.lastLoginAt ? `Last login ${formatRelativeTime(detail.lastLoginAt)}` : 'No login recorded', tone: 'emerald' as const },
    ],
    [detail],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-4 py-8 text-center bg-white rounded-xl border border-zinc-200 shadow-sm">
        <p className="text-zinc-500 text-sm">Delivery agent not found.</p>
        <Link href="/delivery/approved-agents" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 px-4 py-2 text-xs sm:text-sm font-medium text-zinc-900 hover:bg-zinc-100">
          <ArrowLeft className="h-4 w-4" />
          Back to approved agents
        </Link>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between gap-3">
          <Link href="/delivery/approved-agents" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-100 shadow-sm">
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
          initials={initials(detail.delivery_full_name || detail.fullName || '')}
          employeeId={detail.delivery_id || detail.employeeId}
          fullName={detail.delivery_full_name || detail.fullName || ''}
          subtitle={`${detail.city || 'Unassigned city'}${detail.state ? `, ${detail.state}` : ''}${detail.address ? ` • ${detail.address}` : ''}${detail.delivery_vehicle_type || detail.vehicleType ? ` • ${detail.delivery_vehicle_type || detail.vehicleType}` : ''}`}
          status={detail.delivery_status || detail.status}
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

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.95fr)]">
          <div className="space-y-6">
            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-900">Operational details</h2>
                  <p className="mt-1 text-sm text-zinc-500">Core profile data and the current operating posture for this delivery agent.</p>
                </div>
                <WorkforceStatusBadge status={detail.status} online={Boolean(detail.online)} />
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
                  <p className={labelClass}>Current workload</p>
                  <p className="mt-2 text-sm text-zinc-900">{detail.currentWorkload ?? 0} active items</p>
                  <p className="mt-1 text-xs text-zinc-400">{detail.operationalStatus || 'No operational status set'}</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <p className={labelClass}>Assigned regions</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detail.assignedRegions.length > 0 ? detail.assignedRegions.map((region) => (
                      <span key={region} className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">
                        {region}
                      </span>
                    )) : <span className="text-sm text-zinc-400">No regions mapped</span>}
                  </div>
                </div>
                <div>
                  <p className={labelClass}>Status notes</p>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{detail.statusReason || detail.statusNotes || 'No status notes available.'}</p>
                  {detail.deletedAt ? <p className="mt-2 text-xs text-zinc-500">Deleted {formatDateTime(detail.deletedAt)} by {detail.deletedBy || 'admin'}</p> : null}
                </div>
              </div>
            </section>

            <WorkforceAssignmentPanel
              title="Active deliveries"
              subtitle="Assignments currently in progress or awaiting action."
              items={activeDeliveryItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No active deliveries found for this agent.</div>}
            />

            <WorkforceAssignmentPanel
              title="Assignment history"
              subtitle="Recent delivery work items tied to this agent."
              items={assignmentHistoryItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No assignment history found.</div>}
            />

            <WorkforceAssignmentPanel
              title="COD settlements"
              subtitle="Recent settlement batches and collection status."
              items={codSettlementItems}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No COD settlement batches found.</div>}
            />

            <WorkforceActivityTimeline
              title="Activity timeline"
              subtitle="Merged operational events, status changes, and notifications."
              events={timelineEvents}
              emptyState={<div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-sm text-zinc-500">No activity available yet.</div>}
            />

            <WorkforceSecurityPanel
              title="Security and session history"
              subtitle="Audit trail, device history, and account protection signals."
              accountStatus={detail.status}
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
                  <p className="mt-1 text-sm text-zinc-500">Adjust core identity and operational coverage for the agent.</p>
                </div>
                <UserCog className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>Full name</label>
                  <input value={profileForm.delivery_full_name} onChange={(event) => setProfileForm((current) => ({ ...current, delivery_full_name: event.target.value }))} className={listClass} />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input value={profileForm.delivery_email} onChange={(event) => setProfileForm((current) => ({ ...current, delivery_email: event.target.value }))} className={listClass} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Phone</label>
                    <input value={profileForm.delivery_phone_number} onChange={(event) => setProfileForm((current) => ({ ...current, delivery_phone_number: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Vehicle type</label>
                    <input value={profileForm.delivery_vehicle_type} onChange={(event) => setProfileForm((current) => ({ ...current, delivery_vehicle_type: event.target.value }))} className={listClass} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Vehicle number</label>
                    <input value={profileForm.delivery_vehicle_number} onChange={(event) => setProfileForm((current) => ({ ...current, delivery_vehicle_number: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Vehicle model</label>
                    <input value={profileForm.vehicleModel} onChange={(event) => setProfileForm((current) => ({ ...current, vehicleModel: event.target.value }))} className={listClass} />
                  </div>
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
                  <label className={labelClass}>Assigned regions</label>
                  <textarea value={profileForm.assignedRegions} onChange={(event) => setProfileForm((current) => ({ ...current, assignedRegions: event.target.value }))} placeholder="North, South, East" className={`${listClass} min-h-20`} />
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
                  <p className="mt-1 text-sm text-zinc-500">Update operational state and the reason trail.</p>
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
                  <p className="mt-1 text-sm text-zinc-500">Dispatch a new delivery order directly to this agent.</p>
                </div>
                <Package className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelClass}>Order ID</label>
                  <input value={assignmentForm.orderId} onChange={(event) => setAssignmentForm((current) => ({ ...current, orderId: event.target.value }))} className={listClass} />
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
                  <label className={labelClass}>Pickup address</label>
                  <textarea value={assignmentForm.pickupAddress} onChange={(event) => setAssignmentForm((current) => ({ ...current, pickupAddress: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <div>
                  <label className={labelClass}>Delivery address</label>
                  <textarea value={assignmentForm.deliveryAddress} onChange={(event) => setAssignmentForm((current) => ({ ...current, deliveryAddress: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Delivery zone</label>
                    <input value={assignmentForm.deliveryZone} onChange={(event) => setAssignmentForm((current) => ({ ...current, deliveryZone: event.target.value }))} className={listClass} />
                  </div>
                  <div>
                    <label className={labelClass}>COD amount</label>
                    <input type="number" value={assignmentForm.codAmount} onChange={(event) => setAssignmentForm((current) => ({ ...current, codAmount: event.target.value }))} className={listClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Estimated delivery time</label>
                  <input value={assignmentForm.estimatedDeliveryTime} onChange={(event) => setAssignmentForm((current) => ({ ...current, estimatedDeliveryTime: event.target.value }))} className={listClass} placeholder="2026-05-20 18:30" />
                </div>
                <div>
                  <label className={labelClass}>Workload notes</label>
                  <textarea value={assignmentForm.workloadNotes} onChange={(event) => setAssignmentForm((current) => ({ ...current, workloadNotes: event.target.value }))} className={`${listClass} min-h-20`} />
                </div>
                <label className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800">
                  <input type="checkbox" checked={assignmentForm.isCOD} onChange={(event) => setAssignmentForm((current) => ({ ...current, isCOD: event.target.checked }))} className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" />
                  Cash on delivery
                </label>
              </div>

              <button type="button" disabled={saving === 'assignment'} onClick={() => void handleCreateAssignment()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shadow-sm">
                <Package className="h-4 w-4" />
                {saving === 'assignment' ? 'Creating...' : 'Create assignment'}
              </button>
            </section>

            <section className={panelClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Quick checks</h3>
                  <p className="mt-1 text-sm text-zinc-500">Fast signals for daily operations.</p>
                </div>
                <MapPin className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="mt-4 space-y-3 text-sm text-zinc-600">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">Current state</p>
                  <p className="mt-1 font-medium text-zinc-900">{detail.status}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">Last observed</p>
                  <p className="mt-1 font-medium text-zinc-900">{detail.lastLoginAt ? formatDateTime(detail.lastLoginAt) : 'No login recorded'}</p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                  <p className="text-xs uppercase tracking-wide text-zinc-400">COD profile</p>
                  <p className="mt-1 font-medium text-zinc-900">{codSummary ? `${formatCurrency(codSummary.totalCollected)} collected` : 'Summary unavailable'}</p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </ToastProvider>
  );
}