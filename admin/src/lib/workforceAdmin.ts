export {
  buildQuery,
  deliveryProgressFromStatus,
  formatCompactNumber,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  operationalToneChartColors,
  operationalToneStyles,
  statusLabel,
  toneForStatus,
  type OperationalTone,
} from './deliveryAdmin';

export const workforceRoutes = {
  delivery: {
    agents: '/api/admin/delivery/agents',
    activeDeliveries: '/api/admin/delivery/deliveries/active',
    assignments: '/api/admin/delivery/assignments',
    codStatus: '/api/admin/delivery/cod/status',
    codSettlements: '/api/admin/delivery/cod/settlements',
    codSettlementProcess: '/api/admin/delivery/cod/settlements/process',
    analytics: '/api/admin/delivery/analytics',
    activityMonitoring: '/api/admin/delivery/activity-monitoring',
    statusLogs: '/api/admin/delivery/status-logs',
    notifications: '/api/admin/delivery/notifications',
    locations: '/api/admin/delivery/locations',
  },
  service: {
    executors: '/api/admin/service/executors',
    activeServices: '/api/admin/service/assignments/active',
    assignments: '/api/admin/service/assignments',
    workSessions: '/api/admin/service/work-sessions',
    analytics: '/api/admin/service/analytics',
    activityMonitoring: '/api/admin/service/activity-monitoring',
    statusLogs: '/api/admin/service/status-logs',
    notifications: '/api/admin/service/notifications',
    locations: '/api/admin/service/locations',
  },
} as const;

export async function fetchWorkforceAdmin<T>(path: string, params: Record<string, string | number | boolean | undefined | null> = {}, init: RequestInit = {}): Promise<T> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    query.set(key, String(value));
  });

  const response = await fetch(`${path}${query.toString() ? `?${query.toString()}` : ''}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || 'Request failed');
  }

  return payload as T;
}

export function formatDuration(start?: string | Date | null, end?: string | Date | null) {
  if (!start) {
    return 'N/A';
  }

  const startTime = new Date(start).getTime();
  const endTime = end ? new Date(end).getTime() : Date.now();
  const delta = Math.max(0, endTime - startTime);
  const totalMinutes = Math.floor(delta / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}m`;
  }

  return `${hours}h ${minutes}m`;
}
