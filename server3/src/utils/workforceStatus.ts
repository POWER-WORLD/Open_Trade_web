export type WorkforceRole = 'delivery-agent' | 'service-executor';

export const APPLICATION_STATUSES = [
  'pending',
  'under_review',
  'resubmission_required',
  'approved',
  'rejected',
] as const;

export type CanonicalApplicationStatus = (typeof APPLICATION_STATUSES)[number];

const TERMINAL_APPLICATION_STATUSES = new Set<string>(['approved', 'rejected', 'active']);

export const DELIVERY_STATUS_FLOW = [
  'placed',
  'confirmed',
  'packed',
  'assigned',
  'accepted',
  'picked_up',
  'out_for_delivery',
  'reached_location',
  'delivered',
  'rejected',
  'failed',
] as const;

export const SERVICE_STATUS_FLOW = [
  'assigned',
  'accepted',
  'on_the_way',
  'reached_location',
  'service_started',
  'in_progress',
  'ready_for_completion',
  'completed',
] as const;

export function cleanText(value: unknown): string {
  return String(value ?? '').trim();
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => cleanText(item)).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function normalizeApplicationStatus(raw: unknown): CanonicalApplicationStatus {
  const value = cleanText(raw).toLowerCase().replace(/[\s-]+/g, '_');
  if (value === 'approved' || value === 'verified' || value === 'active') return 'approved';
  if (value === 'rejected' || value === 'declined') return 'rejected';
  if (value === 'under_review' || value === 'reviewing' || value === 'in_review') return 'under_review';
  if (value === 'resubmission_required' || value === 'resubmission' || value === 'resubmit') {
    return 'resubmission_required';
  }
  return 'pending';
}

/**
 * Resolves a single authoritative application status even if legacy documents
 * have mismatched `status`, `delivery_status`, `provider_status`, or `employeeId`.
 */
export function resolveCanonicalApplicationStatus(doc: Record<string, any> | null | undefined): CanonicalApplicationStatus {
  if (!doc) return 'pending';

  const candidates = [doc.status, doc.delivery_status, doc.provider_status]
    .map((v) => cleanText(v).toLowerCase().replace(/[\s-]+/g, '_'))
    .filter(Boolean);

  if (candidates.some((c) => c === 'approved' || c === 'verified' || c === 'active')) {
    return 'approved';
  }
  if (cleanText(doc.employeeId || doc.employee_id || doc.delivery_id || doc.provider_id) && doc.activatedAt) {
    return 'approved';
  }
  if (candidates.includes('rejected') || candidates.includes('declined')) {
    return 'rejected';
  }
  if (candidates.includes('resubmission_required') || candidates.includes('resubmission')) {
    return 'resubmission_required';
  }
  if (candidates.includes('under_review') || candidates.includes('reviewing') || candidates.includes('in_review')) {
    return 'under_review';
  }
  return 'pending';
}

/**
 * Builds an accurate MongoDB filter for application queries.
 * Prevents verified/approved applications with stale sub-status fields from leaking into pending queues.
 */
export function buildApplicationStatusFilter(rawStatus: unknown): Record<string, unknown> | null {
  const normalized = cleanText(rawStatus).toLowerCase().replace(/[\s-]+/g, '_');
  if (!normalized || normalized === 'all') {
    return null;
  }

  const approvedRx = /^(approved|verified|active)$/i;
  const rejectedRx = /^(rejected|declined)$/i;
  const notApprovedOrRejected: Record<string, unknown>[] = [
    { status: { $not: approvedRx } },
    { delivery_status: { $not: approvedRx } },
    { provider_status: { $not: approvedRx } },
    { status: { $not: rejectedRx } },
    { delivery_status: { $not: rejectedRx } },
    { provider_status: { $not: rejectedRx } },
    {
      $or: [
        { employeeId: { $exists: false } },
        { employeeId: null },
        { employeeId: '' },
      ],
    },
  ];

  if (normalized === 'approved' || normalized === 'verified') {
    return {
      $or: [
        { status: approvedRx },
        { delivery_status: approvedRx },
        { provider_status: approvedRx },
      ],
    };
  }

  if (normalized === 'rejected') {
    return {
      $and: [
        { status: { $not: approvedRx } },
        { delivery_status: { $not: approvedRx } },
        { provider_status: { $not: approvedRx } },
        {
          $or: [
            { status: rejectedRx },
            { delivery_status: rejectedRx },
            { provider_status: rejectedRx },
          ],
        },
      ],
    };
  }

  if (normalized === 'pending_queue') {
    const queueRx = /^(pending|under_review|reviewing|in_review|resubmission_required|resubmission)$/i;
    return {
      $and: [
        ...notApprovedOrRejected,
        {
          $or: [
            { status: queueRx },
            { delivery_status: queueRx },
            { provider_status: queueRx },
            { status: { $exists: false } },
          ],
        },
      ],
    };
  }

  if (normalized === 'under_review') {
    const rx = /^(under_review|reviewing|in_review)$/i;
    return {
      $and: [
        ...notApprovedOrRejected,
        { $or: [{ status: rx }, { delivery_status: rx }, { provider_status: rx }] },
      ],
    };
  }

  if (normalized === 'resubmission_required' || normalized === 'resubmission') {
    const rx = /^(resubmission_required|resubmission|resubmit)$/i;
    return {
      $and: [
        ...notApprovedOrRejected,
        { $or: [{ status: rx }, { delivery_status: rx }, { provider_status: rx }] },
      ],
    };
  }

  // Default: 'pending'
  const pendingRx = /^pending$/i;
  const nonPendingQueueRx = /^(under_review|reviewing|in_review|resubmission_required|resubmission|resubmit)$/i;
  return {
    $and: [
      ...notApprovedOrRejected,
      { status: { $not: nonPendingQueueRx } },
      { delivery_status: { $not: nonPendingQueueRx } },
      { provider_status: { $not: nonPendingQueueRx } },
      {
        $or: [
          { status: pendingRx },
          { delivery_status: pendingRx },
          { provider_status: pendingRx },
          { status: { $exists: false } },
        ],
      },
    ],
  };
}

export function normalizeDeliveryStatusInput(raw: unknown): string {
  const s = cleanText(raw).toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'arrived') return 'reached_location';
  if (s === 'in_transit') return 'out_for_delivery';
  return s;
}

export function normalizeServiceStatusInput(raw: unknown): string {
  const s = cleanText(raw).toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'en_route' || s === 'enroute') return 'on_the_way';
  if (s === 'arrived') return 'reached_location';
  return s;
}

export function isWorkerEligibleForAssignment(worker: Record<string, any>): { ok: boolean; reason?: string } {
  const status = cleanText(
    worker.deliver_agent_status || worker.delivery_status || worker.provider_status || worker.status || 'active',
  ).toLowerCase();

  if (status !== 'active' && status !== 'online' && status !== 'available') {
    return { ok: false, reason: `Worker account is currently ${status}. Only active verified workers can be assigned.` };
  }

  const verificationStatus = cleanText(worker.verification_status).toLowerCase();
  if (verificationStatus === 'rejected' || verificationStatus === 'pending' || verificationStatus === 'unverified') {
    return { ok: false, reason: `Worker verification status is ${verificationStatus}.` };
  }

  return { ok: true };
}

export function isVerificationChecklistComplete(checklist: Record<string, unknown> | undefined, role: WorkforceRole): boolean {
  if (!checklist || typeof checklist !== 'object') return false;
  const idOk = Boolean(checklist.idVerified ?? checklist.identityVerified);
  const addressOk = Boolean(checklist.addressVerified);
  const backgroundOk = Boolean(checklist.backgroundVerified);
  const roleOk =
    role === 'delivery-agent'
      ? Boolean(checklist.licenseVerified ?? checklist.licenseOrTradeVerified) && Boolean(checklist.vehicleVerified)
      : Boolean(checklist.tradeVerified ?? checklist.licenseOrTradeVerified);
  return idOk && addressOk && backgroundOk && roleOk;
}

export function computeAuthoritativeTrustScore(document: Record<string, any>): number {
  const draft = document?.draft && typeof document.draft === 'object' ? document.draft : {};
  const phone = cleanText(document?.delivery_phone_number || document?.provider_phone_number || document?.phone || draft.phone);
  const email = cleanText(document?.delivery_email || document?.provider_email || document?.email || draft.email);
  const uploads = Array.isArray(document?.uploads)
    ? document.uploads
    : Array.isArray(draft.uploads)
      ? draft.uploads
      : Array.isArray(document?.documents)
        ? document.documents
        : [];
  const city = cleanText(document?.city || draft.city);
  const pin = cleanText(document?.address_pin_code || draft.address_pin_code);
  const hasRoleEvidence = Boolean(
    cleanText(document?.delivery_vehicle_number || draft.delivery_vehicle_number) ||
      cleanText(document?.skills || draft.skills) ||
      (Array.isArray(document?.certifications) && document.certifications.length > 0) ||
      cleanText(draft.certifications),
  );

  let score = 30;
  if (phone.length >= 10) score += 15;
  if (email.includes('@')) score += 10;
  if (uploads.length >= 2) score += 25;
  else if (uploads.length === 1) score += 15;
  if (hasRoleEvidence) score += 10;
  if (city && pin) score += 10;
  return Math.min(score, 100);
}

export function isTerminalApplicationStatus(status: string): boolean {
  return TERMINAL_APPLICATION_STATUSES.has(status.toLowerCase());
}
