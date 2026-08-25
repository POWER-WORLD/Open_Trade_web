export const deliveryAdminRoutes = {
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
} as const;

export type OperationalTone = keyof typeof operationalToneStyles;

export const operationalToneStyles = {
  emerald: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-900 text-white border-zinc-900',
  },
  blue: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-800 text-white border-zinc-800',
  },
  cyan: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-700 text-white border-zinc-700',
  },
  amber: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-200 text-zinc-900 border-zinc-300 font-medium',
  },
  yellow: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-100 text-zinc-800 border-zinc-200 font-medium',
  },
  rose: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-900 text-white border-zinc-900 font-medium',
  },
  violet: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-100 text-zinc-900 border-zinc-300 font-medium',
  },
  slate: {
    shell: 'bg-white',
    border: 'border-zinc-200',
    title: 'text-zinc-500',
    value: 'text-zinc-900',
    icon: 'text-zinc-400',
    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
} as const;

export const operationalToneChartColors: Record<OperationalTone, string> = {
  emerald: '#09090b',
  blue: '#18181b',
  cyan: '#27272a',
  amber: '#3f3f46',
  yellow: '#52525b',
  rose: '#18181b',
  violet: '#3f3f46',
  slate: '#71717a',
};

export interface DeliveryProgressSnapshot {
  percent: number;
  label: string;
  tone: OperationalTone;
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export async function fetchDeliveryAdmin<T>(path: string, params?: Record<string, string | number | boolean | undefined | null>, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${path}${buildQuery(params ?? {})}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.message || payload?.error || 'Request failed';
    throw new Error(message);
  }

  return payload as T;
}

export function getAdminPayload<T>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  return (payload as { data?: T }).data ?? null;
}

export function getAdminList<T>(payload: unknown, key: string): T[] {
  const data = getAdminPayload<Record<string, unknown>>(payload);
  const list = data?.[key];

  return Array.isArray(list) ? (list as T[]) : [];
}

export function formatDateTime(value?: string | Date | null) {
  if (!value) {
    return 'N/A';
  }

  return new Date(value).toLocaleString();
}

export function formatDate(value?: string | Date | null) {
  if (!value) {
    return 'N/A';
  }

  return new Date(value).toLocaleDateString();
}

export function formatRelativeTime(value?: string | Date | null) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value).getTime();
  const delta = Date.now() - date;

  if (delta < 60_000) {
    return 'just now';
  }

  if (delta < 3_600_000) {
    return `${Math.max(1, Math.round(delta / 60_000))}m ago`;
  }

  if (delta < 86_400_000) {
    return `${Math.max(1, Math.round(delta / 3_600_000))}h ago`;
  }

  return `${Math.max(1, Math.round(delta / 86_400_000))}d ago`;
}

export function formatCurrency(value?: number | string | null) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

export function formatCompactNumber(value?: number | string | null) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(amount);
}

export function statusLabel(status?: string | null) {
  return String(status || 'unknown').replace(/_/g, ' ').toUpperCase();
}

export function toneForStatus(status?: string | null): OperationalTone {
  const normalized = String(status || '').toLowerCase();

  if (['active', 'approved', 'delivered', 'completed', 'settled', 'verified'].includes(normalized)) {
    return 'emerald';
  }

  if (['accepted', 'assigned', 'on_delivery', 'in_transit'].includes(normalized)) {
    return 'blue';
  }

  if (['picked_up', 'in_progress', 'near_destination'].includes(normalized)) {
    return 'cyan';
  }

  if (['pending', 'under_review', 'pending_settlement'].includes(normalized)) {
    return 'yellow';
  }

  if (['delayed', 'suspicious'].includes(normalized)) {
    return 'amber';
  }

  if (['failed', 'rejected', 'blocked', 'suspended', 'cancelled'].includes(normalized)) {
    return 'rose';
  }

  if (['reassigned', 'activity', 'monitoring'].includes(normalized)) {
    return 'violet';
  }

  return 'slate';
}

export function deliveryProgressFromStatus(status?: string | null): DeliveryProgressSnapshot {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'assigned') {
    return { percent: 18, label: 'Assigned', tone: 'blue' };
  }

  if (normalized === 'accepted') {
    return { percent: 30, label: 'Accepted', tone: 'cyan' };
  }

  if (normalized === 'picked_up') {
    return { percent: 48, label: 'Picked up', tone: 'cyan' };
  }

  if (normalized === 'in_progress' || normalized === 'in_transit') {
    return { percent: 68, label: 'On route', tone: 'amber' };
  }

  if (normalized === 'near_destination') {
    return { percent: 82, label: 'Near destination', tone: 'amber' };
  }

  if (normalized === 'delivered' || normalized === 'completed') {
    return { percent: 100, label: 'Delivered', tone: 'emerald' };
  }

  if (normalized === 'failed' || normalized === 'delayed') {
    return { percent: 58, label: normalized === 'failed' ? 'Failed' : 'Delayed', tone: normalized === 'failed' ? 'rose' : 'amber' };
  }

  return { percent: 10, label: statusLabel(status), tone: 'slate' };
}

export function normalizeStringList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === 'string') {
    return value.split(/[;,\n]/).map((item) => item.trim()).filter(Boolean);
  }

  return [];
}
