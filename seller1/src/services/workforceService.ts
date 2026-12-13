/**
 * Workforce Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side service for accessing seller-scoped Delivery Fleet and
 * Service Workforce data via the seller backend (server1) workforce proxy.
 *
 * All requests are authenticated with the seller's JWT token.
 * Endpoint base: /api/seller/workforce/*
 */

import { apiRequest, clearApiCache } from './apiClient';

// ─── Core Role & Status Types ─────────────────────────────────────────────────

export type WorkforceRole = 'delivery-agent' | 'service-executor';

export type ApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'resubmission_required'
  | 'approved'
  | 'rejected';

export interface ApplicationStatusCounts {
  all: number;
  pending: number;
  under_review: number;
  resubmission_required: number;
  approved: number;
  rejected: number;
}

// ─── Legacy & Raw API Types (Preserved for Backwards Compatibility) ───────────

export interface DeliveryAgent {
  _id: string;
  deliver_agent_id: string;
  deliver_agent_full_name: string;
  deliver_agent_email: string;
  deliver_agent_phone: string;
  city: string;
  state: string;
  deliver_agent_vehicle_type: string;
  deliver_agent_vehicle_number?: string;
  deliver_agent_status: string;
  deliver_agent_rating: number;
  completed_deliveries: number;
  failed_deliveries: number;
  delivery_completion_rate: number;
  assigned_regions: string[];
  shift?: string;
  online?: boolean;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  temp_password_used?: boolean;
  tempPasswordUsed?: boolean;
  credential_status?: string;
  credentialStatus?: string;
  activated_at?: string;
  activatedAt?: string;
}

export interface ApplicationUploadItem {
  type: 'profile_photo' | 'government_id' | 'driving_license' | 'certification' | 'portfolio' | 'work_image';
  label: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  publicId?: string | null;
  uploadedAt?: string;
}

export interface VerificationChecklistState {
  idVerified?: boolean;
  licenseVerified?: boolean;
  vehicleVerified?: boolean;
  addressVerified?: boolean;
  backgroundVerified?: boolean;
  tradeVerified?: boolean;
}

export interface DeliveryApplication {
  delivery_id?: string;
  applicationId: string;
  application_id?: string;
  delivery_full_name?: string;
  delivery_phone_number?: string;
  delivery_email?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city: string;
  state: string;
  country?: string;
  address_pin_code?: string;
  pincode?: string;
  emergencyContact?: string;
  availability?: string;
  delivery_vehicle_type?: string;
  delivery_vehicle_number?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  previousDeliveryExperience?: string;
  preferredDeliveryZones?: string;
  languagePreferences?: string;
  submittedAt: string;
  updatedAt?: string;
  delivery_status?: string;
  application_status?: string;
  verification_status?: string;
  status?: string;
  shop_id?: string;
  shopName?: string;
  seller_id?: string;
  uploads?: ApplicationUploadItem[];
  documents?: unknown[];
  trust_score?: number;
  trustScore?: number;
  verification_checklist?: VerificationChecklistState;
  verificationChecklist?: VerificationChecklistState;
  rejectionReason?: string;
  reviewNotes?: string;
  resubmissionRequiredFor?: string[];
  compensationRate?: string | number;
  verifiedBy?: string;
  activatedAt?: string;
  temporaryPassword?: string;
  draft?: Record<string, unknown>;
}

export interface DeliveryAssignment {
  assignment_id: string;
  order_id?: string;
  deliver_agent_id: string;
  worker_name?: string;
  shop_id?: string;
  seller_id?: string;
  buyer_id?: string;
  buyer_full_name?: string;
  buyer_phone_number?: string;
  pickup_address?: string;
  delivery_address?: string;
  order_total_amount?: number;
  order_payment_method?: string;
  assignment_status: string;
  is_cod?: boolean;
  cod_amount?: number;
  delivery_zone?: string;
  delivery_otp?: string;
  otp_status?: string;
  otp_sent_at?: string;
  otp_expires_at?: string;
  otp_verified_at?: string;
  priority?: string;
  assigned_at?: string;
  accepted_at?: string;
  picked_up_at?: string;
  out_for_delivery_at?: string;
  arrived_at?: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceExecutor {
  _id: string;
  provider_id: string;
  provider_name: string;
  provider_email: string;
  provider_phone_number: string;
  city: string;
  state: string;
  provider_status: string;
  provider_rating: number;
  provider_experience: number;
  completed_services?: number;
  completedServices?: number;
  failed_services?: number;
  service_completion_rate?: number;
  assigned_regions?: string[];
  categories: string[];
  subcategories?: string[];
  shift?: string;
  online?: boolean;
  must_change_password?: boolean;
  mustChangePassword?: boolean;
  temp_password_used?: boolean;
  tempPasswordUsed?: boolean;
  credential_status?: string;
  credentialStatus?: string;
  activated_at?: string;
  activatedAt?: string;
}

export interface ServiceApplication {
  provider_id?: string;
  applicationId: string;
  application_id?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  delivery_full_name?: string;
  delivery_phone_number?: string;
  delivery_email?: string;
  provider_name?: string;
  provider_email?: string;
  provider_phone_number?: string;
  address?: string;
  city: string;
  state: string;
  country?: string;
  address_pin_code?: string;
  pincode?: string;
  emergencyContact?: string;
  availability?: string;
  skills?: string;
  categories?: string[];
  subcategories?: string[];
  experienceYears?: number;
  certifications?: string;
  preferredWorkingZones?: string;
  previousCompanyDetails?: string;
  portfolioNote?: string;
  submittedAt: string;
  updatedAt?: string;
  status?: string;
  delivery_status?: string;
  provider_status?: string;
  application_status?: string;
  verification_status?: string;
  shop_id?: string;
  shopName?: string;
  seller_id?: string;
  uploads?: ApplicationUploadItem[];
  documents?: unknown[];
  portfolio?: unknown[];
  trust_score?: number;
  trustScore?: number;
  verification_checklist?: VerificationChecklistState;
  verificationChecklist?: VerificationChecklistState;
  rejectionReason?: string;
  reviewNotes?: string;
  resubmissionRequiredFor?: string[];
  compensationRate?: string | number;
  verifiedBy?: string;
  activatedAt?: string;
  temporaryPassword?: string;
  draft?: Record<string, unknown>;
}

export interface ServiceAssignment {
  assignment_id: string;
  booking_id?: string;
  executor_id: string;
  worker_name?: string;
  shop_id?: string;
  service_id?: string;
  service_name?: string;
  buyer_id?: string;
  buyer_full_name?: string;
  buyer_phone_number?: string;
  service_address?: string;
  assignment_status: string;
  priority?: string;
  service_fee?: number;
  is_paid?: boolean;
  payment_status?: string;
  service_otp?: string;
  otp_status?: string;
  otp_sent_at?: string;
  otp_expires_at?: string;
  otp_verified_at?: string;
  booking_date?: string;
  time_slot?: string;
  assigned_at?: string;
  accepted_at?: string;
  en_route_at?: string;
  in_progress_at?: string;
  ready_for_completion_at?: string;
  completed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface WorkforceAnalytics {
  total_workers: number;
  active_workers: number;
  suspended_workers: number;
  active_assignments: number;
  completed_assignments: number;
  failed_assignments: number;
  utilization_rate: number | null;
  completion_rate: number | null;
  reliability_rate: number | null;
  csat_score: number | null;
  otp_verified_completions?: number | null;
  otp_verified_count?: number | null;
  otp_verification_rate?: number | null;
  avg_completion_minutes?: number | null;
  avg_turnaround_minutes?: number | null;
  sla_on_time_rate?: number | null;
  pending_applications_count?: number | null;
  status_label: 'no_data' | 'operational';
}

export interface PaginatedResponse<T> {
  success: boolean;
  message?: string;
  data: {
    total: number;
    page: number;
    pages: number;
    counts?: Partial<ApplicationStatusCounts>;
    summary?: Partial<ApplicationStatusCounts>;
    agents?: T[];
    executors?: T[];
    applications?: T[];
    assignments?: T[];
    stats?: WorkforceAnalytics;
  };
}

// ─── Unified Normalized Types ─────────────────────────────────────────────────

export interface NormalizedWorkforceApplication {
  applicationId: string;
  role: WorkforceRole;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  status: ApplicationStatus;
  submittedAt: string;
  updatedAt?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  skills?: string;
  categories: string[];
  experienceYears?: number | string;
  preferredZones?: string;
  uploads: ApplicationUploadItem[];
  trustScore?: number;
  shopName?: string;
  rejectionReason?: string;
  reviewNotes?: string;
  raw: DeliveryApplication | ServiceApplication;
}

export interface NormalizedWorkforceMember {
  workerId: string;
  recordId: string;
  role: WorkforceRole;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: string;
  online: boolean;
  rating: number;
  completedCount: number;
  failedCount: number;
  completionRate: number | null;
  vehicleType?: string;
  vehicleNumber?: string;
  experienceYears?: number;
  categories: string[];
  assignedRegions: string[];
  shift?: string;
  credentialStatus: 'active' | 'temp_pending' | 'revoked';
  mustChangePassword: boolean;
  activatedAt?: string;
  raw: DeliveryAgent | ServiceExecutor;
}

export interface NormalizedWorkforceAssignment {
  assignmentId: string;
  role: WorkforceRole;
  referenceId: string;
  referenceLabel: string;
  workerId: string;
  workerName: string;
  buyerName: string;
  buyerPhone: string;
  pickupAddress: string;
  destinationAddress: string;
  status: string;
  priority: string;
  amount: number | null;
  isCod: boolean;
  codAmount: number;
  paymentStatus: string;
  zone: string;
  serviceName?: string;
  bookingDate?: string;
  timeSlot?: string;
  otpStatus: 'not_sent' | 'dispatched' | 'verified';
  otpSentAt?: string;
  otpExpiresAt?: string;
  otpVerifiedAt?: string;
  assignedAt?: string;
  completedAt?: string;
  updatedAt?: string;
  raw: DeliveryAssignment | ServiceAssignment;
}

export interface TemporaryPasswordIssuance {
  workerId: string;
  workerName: string;
  email: string;
  role: WorkforceRole;
  temporaryPassword: string;
  singleUse: boolean;
  mustChangePassword: boolean;
  notificationSent: boolean;
  emailSent: boolean;
  deliveryChannelLabel: string;
  issuedAt: string;
  expiresAt?: string;
}

// ─── Normalization Helpers ────────────────────────────────────────────────────

const APPROVED_STATUS_ALIASES = new Set([
  'approved',
  'verified',
  'active',
  'activated',
  'accepted',
  'onboarded',
]);

const UNDER_REVIEW_ALIASES = new Set([
  'under_review',
  'under review',
  'in_review',
  'in review',
  'reviewing',
]);

const RESUBMISSION_ALIASES = new Set([
  'resubmission_required',
  'resubmission',
  'resubmit',
  'changes_requested',
  'action_required',
]);

const REJECTED_ALIASES = new Set([
  'rejected',
  'declined',
  'denied',
  'revoked',
]);

export function normalizeApplicationStatus(rawStatus: unknown): ApplicationStatus {
  const normalized = String(rawStatus || 'pending')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  if (APPROVED_STATUS_ALIASES.has(normalized)) return 'approved';
  if (UNDER_REVIEW_ALIASES.has(normalized)) return 'under_review';
  if (RESUBMISSION_ALIASES.has(normalized)) return 'resubmission_required';
  if (REJECTED_ALIASES.has(normalized)) return 'rejected';
  return 'pending';
}

export function resolveRawApplicationStatus(
  app: Partial<DeliveryApplication & ServiceApplication> | Record<string, unknown>
): ApplicationStatus {
  const record = app as Record<string, unknown>;
  const candidates = [
    record.status,
    record.application_status,
    record.verification_status,
    record.delivery_status,
    record.provider_status,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return normalizeApplicationStatus(candidate);
    }
  }
  return 'pending';
}

export function normalizeApplicationRecord(
  app: DeliveryApplication | ServiceApplication,
  role: WorkforceRole
): NormalizedWorkforceApplication {
  const record = app as unknown as Record<string, any>;
  const draft = (record.draft && typeof record.draft === 'object' ? record.draft : {}) as Record<string, any>;
  const uploads = Array.isArray(record.uploads) && record.uploads.length > 0
    ? (record.uploads as ApplicationUploadItem[])
    : Array.isArray(draft.uploads)
      ? (draft.uploads as ApplicationUploadItem[])
      : [];

  const categoriesRaw = record.categories ?? draft.categories ?? [];
  const categories = Array.isArray(categoriesRaw)
    ? categoriesRaw.map((c) => String(c).trim()).filter(Boolean)
    : typeof categoriesRaw === 'string'
      ? categoriesRaw.split(',').map((c) => c.trim()).filter(Boolean)
      : [];

  return {
    applicationId: String(record.applicationId || record.application_id || record.delivery_id || record.provider_id || ''),
    role,
    fullName: String(record.fullName || record.delivery_full_name || record.provider_name || draft.fullName || 'Applicant'),
    email: String(record.email || record.delivery_email || record.provider_email || draft.email || '—'),
    phone: String(record.phone || record.delivery_phone_number || record.provider_phone_number || draft.phone || '—'),
    city: String(record.city || draft.city || ''),
    state: String(record.state || draft.state || ''),
    pincode: String(record.address_pin_code || record.pincode || draft.pincode || ''),
    address: String(record.address || record.address_line_1 || draft.address || ''),
    status: resolveRawApplicationStatus(record),
    submittedAt: String(record.submittedAt || record.createdAt || record.created_at || ''),
    updatedAt: record.updatedAt || record.updated_at,
    vehicleType: record.vehicleType || record.delivery_vehicle_type || draft.vehicleType || draft.delivery_vehicle_type,
    vehicleNumber: record.vehicleNumber || record.delivery_vehicle_number || draft.vehicleNumber || draft.delivery_vehicle_number,
    skills: record.skills || draft.skills || (categories.length > 0 ? categories.join(', ') : undefined),
    categories,
    experienceYears: record.experienceYears ?? draft.yearsOfExperience ?? draft.experienceYears,
    preferredZones: record.preferredDeliveryZones || record.preferredWorkingZones || draft.preferredDeliveryZones || draft.preferredWorkingZones,
    uploads,
    trustScore: typeof (record.trust_score ?? record.trustScore) === 'number' ? Number(record.trust_score ?? record.trustScore) : undefined,
    shopName: record.shopName,
    rejectionReason: record.rejectionReason || record.rejection_reason,
    reviewNotes: record.reviewNotes || record.review_notes,
    raw: app,
  };
}

export function normalizeWorkforceMember(
  member: DeliveryAgent | ServiceExecutor,
  role: WorkforceRole
): NormalizedWorkforceMember {
  const rec = member as unknown as Record<string, any>;
  const isDelivery = role === 'delivery-agent';
  const rawStatus = String(
    isDelivery
      ? rec.deliver_agent_status || rec.status || 'active'
      : rec.provider_status || rec.status || 'active'
  ).toLowerCase();

  const mustChange = Boolean(rec.must_change_password ?? rec.mustChangePassword ?? (rec.temp_password_used === false || rec.tempPasswordUsed === false));
  const rawCred = String(rec.credential_status || rec.credentialStatus || '').toLowerCase();
  const credentialStatus: NormalizedWorkforceMember['credentialStatus'] =
    rawStatus === 'blocked' || rawStatus === 'revoked' || rawCred === 'revoked'
      ? 'revoked'
      : mustChange || rawCred === 'temp_pending' || rawCred === 'pending_password_change'
        ? 'temp_pending'
        : 'active';

  const completedCount = Number(
    isDelivery
      ? rec.completed_deliveries ?? rec.completedDeliveries ?? 0
      : rec.completed_services ?? rec.completedServices ?? 0
  );
  const failedCount = Number(
    isDelivery
      ? rec.failed_deliveries ?? 0
      : rec.failed_services ?? 0
  );
  const explicitRate = isDelivery ? rec.delivery_completion_rate : rec.service_completion_rate;

  return {
    workerId: String(isDelivery ? rec.deliver_agent_id || rec._id : rec.provider_id || rec._id),
    recordId: String(rec._id || rec.deliver_agent_id || rec.provider_id || ''),
    role,
    fullName: String(isDelivery ? rec.deliver_agent_full_name || 'Delivery Agent' : rec.provider_name || 'Service Executor'),
    email: String(isDelivery ? rec.deliver_agent_email || '—' : rec.provider_email || '—'),
    phone: String(isDelivery ? rec.deliver_agent_phone || '—' : rec.provider_phone_number || '—'),
    city: String(rec.city || ''),
    state: String(rec.state || ''),
    status: rawStatus,
    online: Boolean(rec.online),
    rating: Number(isDelivery ? rec.deliver_agent_rating ?? 0 : rec.provider_rating ?? 0),
    completedCount,
    failedCount,
    completionRate: typeof explicitRate === 'number' && Number.isFinite(explicitRate) ? explicitRate : null,
    vehicleType: rec.deliver_agent_vehicle_type,
    vehicleNumber: rec.deliver_agent_vehicle_number,
    experienceYears: typeof rec.provider_experience === 'number' ? rec.provider_experience : undefined,
    categories: Array.isArray(rec.categories) ? rec.categories : [],
    assignedRegions: Array.isArray(rec.assigned_regions) ? rec.assigned_regions : [],
    shift: rec.shift,
    credentialStatus,
    mustChangePassword: mustChange,
    activatedAt: rec.activated_at || rec.activatedAt,
    raw: member,
  };
}

export function normalizeAssignmentStatus(rawStatus: unknown): string {
  return String(rawStatus || 'assigned')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

export function normalizeWorkforceAssignment(
  assignment: DeliveryAssignment | ServiceAssignment,
  role: WorkforceRole
): NormalizedWorkforceAssignment {
  const rec = assignment as unknown as Record<string, any>;
  const isDelivery = role === 'delivery-agent';
  const status = normalizeAssignmentStatus(rec.assignment_status || rec.status);

  const rawOtpStatus = String(rec.otp_status || rec.otpStatus || '').toLowerCase();
  const isCompleted = status === 'delivered' || status === 'completed';
  const otpVerified = Boolean(rec.otp_verified ?? rec.otpVerified ?? rec.otp_verified_at) || rawOtpStatus === 'verified' || isCompleted;
  const otpDispatched = Boolean(rec.otp_dispatched ?? rec.otpDispatched ?? rec.otp_sent_at) || rawOtpStatus === 'dispatched' || rawOtpStatus === 'sent' || rawOtpStatus === 'pending';
  const otpStatus: NormalizedWorkforceAssignment['otpStatus'] = otpVerified
    ? 'verified'
    : otpDispatched
      ? 'dispatched'
      : 'not_sent';

  return {
    assignmentId: String(rec.assignment_id || rec._id || ''),
    role,
    referenceId: String(isDelivery ? rec.order_id || '' : rec.booking_id || ''),
    referenceLabel: isDelivery ? 'Order' : 'Booking',
    workerId: String(isDelivery ? rec.deliver_agent_id || '' : rec.executor_id || ''),
    workerName: String(rec.worker_name || ''),
    buyerName: String(rec.buyer_full_name || rec.buyer_name || '—'),
    buyerPhone: String(rec.buyer_phone_number || ''),
    pickupAddress: typeof rec.pickup_address === 'string' ? rec.pickup_address : '',
    destinationAddress: typeof (isDelivery ? rec.delivery_address : rec.service_address) === 'string'
      ? String(isDelivery ? rec.delivery_address : rec.service_address)
      : '',
    status,
    priority: String(rec.priority || 'standard').toLowerCase(),
    amount: isDelivery
      ? (typeof rec.order_total_amount === 'number' ? rec.order_total_amount : null)
      : (typeof rec.service_fee === 'number' ? rec.service_fee : null),
    isCod: Boolean(rec.is_cod),
    codAmount: Number(rec.cod_amount ?? 0),
    paymentStatus: String(rec.payment_status || rec.order_payment_method || (rec.is_cod ? 'COD' : 'Prepaid')),
    zone: String(rec.delivery_zone || ''),
    serviceName: rec.service_name,
    bookingDate: rec.booking_date,
    timeSlot: rec.time_slot,
    otpStatus,
    otpSentAt: rec.otp_sent_at,
    otpExpiresAt: rec.otp_expires_at,
    otpVerifiedAt: rec.otp_verified_at,
    assignedAt: rec.assigned_at || rec.created_at,
    completedAt: rec.completed_at,
    updatedAt: rec.updated_at,
    raw: assignment,
  };
}

// ─── Role Endpoint Base Helper ────────────────────────────────────────────────

const getRolePath = (role: WorkforceRole): 'delivery' | 'service' =>
  role === 'delivery-agent' ? 'delivery' : 'service';

const getMembersSegment = (role: WorkforceRole): 'agents' | 'executors' =>
  role === 'delivery-agent' ? 'agents' : 'executors';

// ─── Delivery Fleet API ───────────────────────────────────────────────────────

export interface DeliveryAgentsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  region?: string;
  skipCache?: boolean;
  token: string;
}

export interface DeliveryApplicationsParams {
  page?: number;
  limit?: number;
  city?: string;
  delivery_vehicle_type?: string;
  status?: string;
  q?: string;
  skipCache?: boolean;
  token: string;
}

export interface DeliveryAssignmentsParams {
  page?: number;
  limit?: number;
  status?: string;
  employeeId?: string;
  skipCache?: boolean;
  token: string;
}

export const fetchDeliveryAgents = async (params: DeliveryAgentsParams): Promise<PaginatedResponse<DeliveryAgent>> => {
  const { token, page, limit, q, status, region, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (region) query.set('region', region);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/agents${qs}`, { method: 'GET', token, skipCache });
};

export const fetchDeliveryAgent = async (employeeId: string, token: string): Promise<{ success: boolean; data?: { agent: DeliveryAgent } }> => {
  return apiRequest(`/api/seller/workforce/delivery/agents/${employeeId}`, { method: 'GET', token });
};

export const fetchDeliveryApplications = async (params: DeliveryApplicationsParams): Promise<PaginatedResponse<DeliveryApplication>> => {
  const { token, page, limit, city, delivery_vehicle_type, status, q, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (city) query.set('city', city);
  if (delivery_vehicle_type) query.set('delivery_vehicle_type', delivery_vehicle_type);
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/applications${qs}`, { method: 'GET', token, skipCache });
};

export const fetchDeliveryApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: DeliveryApplication } }> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}`, { method: 'GET', token });
};

export interface ApproveApplicationPayload {
  temporary_password?: string;
  review_notes?: string;
  assigned_regions?: string[];
  categories?: string[];
  subcategories?: string[];
  compensation_rate?: string | number;
  verification_checklist?: Record<string, boolean | undefined>;
  trust_score?: number;
  test_unverified_override?: boolean;
  override_reason?: string;
}

export interface ApproveApplicationResponse {
  success: boolean;
  data?: {
    application_id?: string;
    applicationId?: string;
    employee_id?: string;
    employeeId?: string;
    deliver_agent_id?: string;
    executor_id?: string;
    status: string;
    temporary_password?: string;
    temporaryPassword?: string;
    single_use_temp_password?: boolean;
    must_change_password?: boolean;
    mustChangePassword?: boolean;
    notification_sent?: boolean;
    notificationSent?: boolean;
    email_dispatched?: boolean;
    email_sent?: boolean;
    emailSent?: boolean;
    verification_status?: string;
    expires_at?: string;
    expiresAt?: string;
    trust_score?: number;
  };
  message?: string;
}

export const approveDeliveryApplication = async (
  applicationId: string,
  payload: ApproveApplicationPayload,
  token: string
): Promise<ApproveApplicationResponse> => {
  const result = await apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/approve`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const rejectDeliveryApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  const result = await apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/reject`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const requestResubmissionDeliveryApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    resubmissionRequiredFor: string[];
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  const result = await apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/resubmission`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const submitDeliveryApplication = async (
  body: Record<string, unknown>,
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string } }> => {
  const result = await apiRequest('/api/seller/workforce/delivery/applications', { method: 'POST', body, token });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const fetchDeliveryAssignments = async (params: DeliveryAssignmentsParams): Promise<PaginatedResponse<DeliveryAssignment>> => {
  const { token, page, limit, status, employeeId, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (status) query.set('status', status);
  if (employeeId) query.set('employee_id', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/assignments${qs}`, { method: 'GET', token, skipCache });
};

export const createDeliveryAssignment = async (
  payload: {
    order_id: string;
    deliver_agent_id: string;
    priority?: string;
    delivery_zone?: string;
    workload_notes?: string;
    estimated_delivery_time?: string;
  },
  token: string
): Promise<{ success: boolean; data?: DeliveryAssignment; message?: string }> => {
  const result = await apiRequest('/api/seller/workforce/delivery/assignments', {
    method: 'POST',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const fetchDeliveryAnalytics = async (
  token: string,
  skipCache = false
): Promise<{ success: boolean; data?: { stats: WorkforceAnalytics } }> => {
  return apiRequest('/api/seller/workforce/delivery/analytics', { method: 'GET', token, skipCache });
};

// ─── Service Workforce API ────────────────────────────────────────────────────

export interface ServiceExecutorsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  categories?: string;
  skipCache?: boolean;
  token: string;
}

export interface ServiceApplicationsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  categories?: string;
  city?: string;
  skipCache?: boolean;
  token: string;
}

export interface ServiceAssignmentsParams {
  page?: number;
  limit?: number;
  status?: string;
  employeeId?: string;
  skipCache?: boolean;
  token: string;
}

export const fetchServiceExecutors = async (params: ServiceExecutorsParams): Promise<PaginatedResponse<ServiceExecutor>> => {
  const { token, page, limit, q, status, categories, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (categories) query.set('categories', categories);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/executors${qs}`, { method: 'GET', token, skipCache });
};

export const fetchServiceExecutor = async (employeeId: string, token: string): Promise<{ success: boolean; data?: { executor: ServiceExecutor } }> => {
  return apiRequest(`/api/seller/workforce/service/executors/${employeeId}`, { method: 'GET', token });
};

export const fetchServiceApplications = async (params: ServiceApplicationsParams): Promise<PaginatedResponse<ServiceApplication>> => {
  const { token, page, limit, q, status, categories, city, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (categories) query.set('categories', categories);
  if (city) query.set('city', city);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/applications${qs}`, { method: 'GET', token, skipCache });
};

export const fetchServiceApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: ServiceApplication } }> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}`, { method: 'GET', token });
};

export const approveServiceApplication = async (
  applicationId: string,
  payload: ApproveApplicationPayload,
  token: string
): Promise<ApproveApplicationResponse> => {
  const result = await apiRequest(`/api/seller/workforce/service/applications/${applicationId}/approve`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const rejectServiceApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  const result = await apiRequest(`/api/seller/workforce/service/applications/${applicationId}/reject`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const requestResubmissionServiceApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    resubmissionRequiredFor: string[];
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  const result = await apiRequest(`/api/seller/workforce/service/applications/${applicationId}/resubmission`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const submitServiceApplication = async (
  body: Record<string, unknown>,
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string } }> => {
  const result = await apiRequest('/api/seller/workforce/service/applications', { method: 'POST', body, token });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const fetchServiceAssignments = async (params: ServiceAssignmentsParams): Promise<PaginatedResponse<ServiceAssignment>> => {
  const { token, page, limit, status, employeeId, skipCache } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (status) query.set('status', status);
  if (employeeId) query.set('employee_id', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/assignments${qs}`, { method: 'GET', token, skipCache });
};

export const createServiceAssignment = async (
  payload: {
    booking_id: string;
    executor_id: string;
    priority?: string;
    service_notes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: ServiceAssignment; message?: string }> => {
  const result = await apiRequest('/api/seller/workforce/service/assignments', {
    method: 'POST',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export const fetchServiceAnalytics = async (
  token: string,
  skipCache = false
): Promise<{ success: boolean; data?: { stats: WorkforceAnalytics } }> => {
  return apiRequest('/api/seller/workforce/service/analytics', { method: 'GET', token, skipCache });
};

// ─── Unified Role-Parameterized Workforce Operations ──────────────────────────

export interface UnifiedApplicationsQuery {
  token: string;
  page?: number;
  limit?: number;
  status?: ApplicationStatus | 'all';
  q?: string;
  city?: string;
  vehicleType?: string;
  categories?: string;
  skipCache?: boolean;
}

export interface UnifiedApplicationsResult {
  applications: NormalizedWorkforceApplication[];
  total: number;
  page: number;
  pages: number;
  counts?: Partial<ApplicationStatusCounts>;
}

/**
 * Fetches and normalizes applications for either role, applying defensive status filtering
 * so verified/approved or rejected applications never leak into the pending queue.
 */
export const fetchWorkforceApplications = async (
  role: WorkforceRole,
  params: UnifiedApplicationsQuery
): Promise<UnifiedApplicationsResult> => {
  const statusParam = params.status && params.status !== 'all' ? params.status : undefined;
  const response =
    role === 'delivery-agent'
      ? await fetchDeliveryApplications({
          token: params.token,
          page: params.page,
          limit: params.limit,
          status: statusParam,
          q: params.q,
          city: params.city,
          delivery_vehicle_type: params.vehicleType,
          skipCache: params.skipCache,
        })
      : await fetchServiceApplications({
          token: params.token,
          page: params.page,
          limit: params.limit,
          status: statusParam,
          q: params.q,
          categories: params.categories,
          city: params.city,
          skipCache: params.skipCache,
        });

  const data = (response?.data || {}) as PaginatedResponse<DeliveryApplication | ServiceApplication>['data'];
  const rawList = Array.isArray(data.applications) ? data.applications : [];
  const normalized = rawList.map((item) => normalizeApplicationRecord(item, role));

  // Defensive client-side guard: if a specific status tab is active, never display items
  // whose normalized status does not match (prevents stale/unnormalized verified items in pending).
  const filtered =
    statusParam !== undefined
      ? normalized.filter((item) => item.status === statusParam)
      : normalized;

  const removedMismatch = normalized.length - filtered.length;
  const rawTotal = typeof data.total === 'number' ? data.total : filtered.length;
  const adjustedTotal = Math.max(filtered.length, rawTotal - removedMismatch);

  return {
    applications: filtered,
    total: adjustedTotal,
    page: typeof data.page === 'number' ? data.page : params.page || 1,
    pages: typeof data.pages === 'number' ? Math.max(1, data.pages) : 1,
    counts: data.counts || data.summary,
  };
};

/**
 * Computes accurate cross-status KPI counts across the full queue.
 */
export const fetchWorkforceApplicationCounts = async (
  role: WorkforceRole,
  token: string,
  skipCache = false
): Promise<ApplicationStatusCounts> => {
  const statuses: ApplicationStatus[] = [
    'pending',
    'under_review',
    'resubmission_required',
    'approved',
    'rejected',
  ];

  // Probe the 'all' endpoint first in case server returns a summary/counts object
  const allProbe = await fetchWorkforceApplications(role, {
    token,
    page: 1,
    limit: 1,
    status: 'all',
    skipCache,
  });

  if (
    allProbe.counts &&
    typeof allProbe.counts.pending === 'number' &&
    typeof allProbe.counts.approved === 'number'
  ) {
    return {
      all: allProbe.counts.all ?? allProbe.total,
      pending: allProbe.counts.pending ?? 0,
      under_review: allProbe.counts.under_review ?? 0,
      resubmission_required: allProbe.counts.resubmission_required ?? 0,
      approved: allProbe.counts.approved ?? 0,
      rejected: allProbe.counts.rejected ?? 0,
    };
  }

  const results = await Promise.all(
    statuses.map((st) =>
      fetchWorkforceApplications(role, {
        token,
        page: 1,
        limit: 1,
        status: st,
        skipCache,
      }).catch(() => ({ total: 0, applications: [], page: 1, pages: 1 }))
    )
  );

  const counts: ApplicationStatusCounts = {
    all: allProbe.total,
    pending: results[0].total,
    under_review: results[1].total,
    resubmission_required: results[2].total,
    approved: results[3].total,
    rejected: results[4].total,
  };

  if (counts.all === 0) {
    counts.all =
      counts.pending +
      counts.under_review +
      counts.resubmission_required +
      counts.approved +
      counts.rejected;
  }

  return counts;
};

export const approveWorkforceApplication = async (
  role: WorkforceRole,
  applicationId: string,
  payload: ApproveApplicationPayload,
  token: string
): Promise<ApproveApplicationResponse> => {
  return role === 'delivery-agent'
    ? approveDeliveryApplication(applicationId, payload, token)
    : approveServiceApplication(applicationId, payload, token);
};

export const rejectWorkforceApplication = async (
  role: WorkforceRole,
  applicationId: string,
  payload: { reason: string; reviewNotes?: string },
  token: string
) => {
  return role === 'delivery-agent'
    ? rejectDeliveryApplication(applicationId, payload, token)
    : rejectServiceApplication(applicationId, payload, token);
};

export const requestWorkforceResubmission = async (
  role: WorkforceRole,
  applicationId: string,
  payload: { reason: string; resubmissionRequiredFor: string[]; reviewNotes?: string },
  token: string
) => {
  return role === 'delivery-agent'
    ? requestResubmissionDeliveryApplication(applicationId, payload, token)
    : requestResubmissionServiceApplication(applicationId, payload, token);
};

export const submitWorkforceApplication = async (
  role: WorkforceRole,
  body: Record<string, unknown>,
  token: string
) => {
  return role === 'delivery-agent'
    ? submitDeliveryApplication(body, token)
    : submitServiceApplication(body, token);
};

export interface UnifiedMembersQuery {
  token: string;
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  region?: string;
  categories?: string;
  skipCache?: boolean;
}

export const fetchWorkforceMembers = async (
  role: WorkforceRole,
  params: UnifiedMembersQuery
): Promise<{
  members: NormalizedWorkforceMember[];
  total: number;
  page: number;
  pages: number;
}> => {
  const response =
    role === 'delivery-agent'
      ? await fetchDeliveryAgents(params)
      : await fetchServiceExecutors(params);

  const data = response?.data || ({} as PaginatedResponse<DeliveryAgent | ServiceExecutor>['data']);
  const rawList = role === 'delivery-agent' ? data.agents || [] : data.executors || [];

  return {
    members: rawList.map((m) => normalizeWorkforceMember(m, role)),
    total: data.total || 0,
    page: data.page || params.page || 1,
    pages: Math.max(1, data.pages || 1),
  };
};

export const markWorkforceApplicationUnderReview = async (
  role: WorkforceRole,
  applicationId: string,
  payload: { review_notes?: string; reviewNotes?: string } = {},
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  const rolePath = getRolePath(role);
  const result = await apiRequest(`/api/seller/workforce/${rolePath}/applications/${applicationId}/under-review`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

/**
 * Re-issues a single-use temporary password for an existing verified worker.
 */
export const reissueWorkforceMemberTempPassword = async (
  role: WorkforceRole,
  workerId: string,
  payload: { temporary_password?: string; reason?: string },
  token: string
): Promise<ApproveApplicationResponse> => {
  const rolePath = getRolePath(role);
  const seg = getMembersSegment(role);
  const result = await apiRequest(`/api/seller/workforce/${rolePath}/${seg}/${workerId}/reissue-temp-password`, {
    method: 'POST',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

/**
 * Updates an active worker's operational status (active, suspended, blocked, inactive).
 */
export const updateWorkforceMemberStatus = async (
  role: WorkforceRole,
  workerId: string,
  payload: { status: 'active' | 'inactive' | 'suspended' | 'blocked'; reason?: string },
  token: string
): Promise<{ success: boolean; message?: string; data?: Record<string, unknown> }> => {
  const rolePath = getRolePath(role);
  const seg = getMembersSegment(role);
  const result = await apiRequest(`/api/seller/workforce/${rolePath}/${seg}/${workerId}/status`, {
    method: 'PATCH',
    body: payload,
    token,
  });
  clearApiCache('/api/seller/workforce');
  return result;
};

export interface UnifiedAssignmentsQuery {
  token: string;
  page?: number;
  limit?: number;
  status?: string;
  employeeId?: string;
  skipCache?: boolean;
}

export const fetchWorkforceAssignments = async (
  role: WorkforceRole,
  params: UnifiedAssignmentsQuery
): Promise<{
  assignments: NormalizedWorkforceAssignment[];
  total: number;
  page: number;
  pages: number;
}> => {
  const response =
    role === 'delivery-agent'
      ? await fetchDeliveryAssignments(params)
      : await fetchServiceAssignments(params);

  const data = response?.data || ({} as PaginatedResponse<DeliveryAssignment | ServiceAssignment>['data']);
  const rawList = data.assignments || [];

  return {
    assignments: rawList.map((a) => normalizeWorkforceAssignment(a, role)),
    total: data.total || 0,
    page: data.page || params.page || 1,
    pages: Math.max(1, data.pages || 1),
  };
};

export const fetchWorkforceAnalytics = async (
  role: WorkforceRole,
  token: string,
  skipCache = false
): Promise<WorkforceAnalytics | null> => {
  const response =
    role === 'delivery-agent'
      ? await fetchDeliveryAnalytics(token, skipCache)
      : await fetchServiceAnalytics(token, skipCache);
  const data = response?.data as { stats?: WorkforceAnalytics } | WorkforceAnalytics | undefined;
  if (!data) return null;
  if ('stats' in data && data.stats) return data.stats;
  return data as WorkforceAnalytics;
};
