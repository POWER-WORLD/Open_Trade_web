/**
 * Workforce Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side service for accessing seller-scoped Delivery Fleet and
 * Service Workforce data via the seller backend (server1) workforce proxy.
 *
 * All requests are authenticated with the seller's JWT token.
 * Endpoint base: /api/seller/workforce/*
 */

import { apiRequest } from './apiClient';

// ─── Types ────────────────────────────────────────────────────────────────────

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
  online?: boolean;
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
  status?: string;
  shop_id?: string;
  shopName?: string;
  seller_id?: string;
  uploads?: ApplicationUploadItem[];
  documents?: any[];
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
  priority?: string;
  assigned_at?: string;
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
  categories: string[];
  subcategories?: string[];
  online?: boolean;
}

export interface ServiceApplication {
  provider_id?: string;
  applicationId: string;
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
  shop_id?: string;
  shopName?: string;
  seller_id?: string;
  uploads?: ApplicationUploadItem[];
  documents?: any[];
  portfolio?: any[];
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
  booking_date?: string;
  time_slot?: string;
  assigned_at?: string;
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
  status_label: 'no_data' | 'operational';
}

export interface PaginatedResponse<T> {
  success: boolean;
  message?: string;
  data: {
    total: number;
    page: number;
    pages: number;
    agents?: T[];
    executors?: T[];
    applications?: T[];
    assignments?: T[];
    stats?: WorkforceAnalytics;
  };
}

// ─── Delivery Fleet API ───────────────────────────────────────────────────────

export interface DeliveryAgentsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  region?: string;
  token: string;
}

export interface DeliveryApplicationsParams {
  page?: number;
  limit?: number;
  city?: string;
  delivery_vehicle_type?: string;
  status?: string;
  q?: string;
  token: string;
}

export interface DeliveryAssignmentsParams {
  page?: number;
  limit?: number;
  status?: string;
  employeeId?: string;
  token: string;
}

/**
 * Fetch all delivery agents for this seller's fleet.
 */
export const fetchDeliveryAgents = async (params: DeliveryAgentsParams): Promise<PaginatedResponse<DeliveryAgent>> => {
  const { token, page, limit, q, status, region } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (region) query.set('region', region);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/agents${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single delivery agent by employee ID.
 */
export const fetchDeliveryAgent = async (employeeId: string, token: string): Promise<{ success: boolean; data?: { agent: DeliveryAgent } }> => {
  return apiRequest(`/api/seller/workforce/delivery/agents/${employeeId}`, { method: 'GET', token });
};

/**
 * Fetch delivery agent applications for this shop (filtered by status, search, vehicle).
 */
export const fetchDeliveryApplications = async (params: DeliveryApplicationsParams): Promise<PaginatedResponse<DeliveryApplication>> => {
  const { token, page, limit, city, delivery_vehicle_type, status, q } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (city) query.set('city', city);
  if (delivery_vehicle_type) query.set('delivery_vehicle_type', delivery_vehicle_type);
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/applications${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single delivery application by ID.
 */
export const fetchDeliveryApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: DeliveryApplication } }> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}`, { method: 'GET', token });
};

/**
 * Approve a delivery agent application, activating account and generating workforce credentials.
 */
export const approveDeliveryApplication = async (
  applicationId: string,
  payload: {
    temporary_password?: string;
    review_notes?: string;
    assigned_regions?: string[];
    compensation_rate?: string | number;
    verification_checklist?: Record<string, boolean>;
    trust_score?: number;
    test_unverified_override?: boolean;
    override_reason?: string;
  },
  token: string
): Promise<{
  success: boolean;
  data?: {
    application_id?: string;
    applicationId?: string;
    employee_id?: string;
    employeeId?: string;
    deliver_agent_id?: string;
    status: string;
    temporary_password?: string;
    temporaryPassword?: string;
    trust_score?: number;
  };
  message?: string;
}> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/approve`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Reject a delivery agent application with structured reason.
 */
export const rejectDeliveryApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/reject`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Request document resubmission from applicant with feedback.
 */
export const requestResubmissionDeliveryApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    resubmissionRequiredFor: string[];
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}/resubmission`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Submit a new delivery agent application.
 */
export const submitDeliveryApplication = async (
  body: Record<string, unknown>,
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string } }> => {
  return apiRequest('/api/seller/workforce/delivery/applications', { method: 'POST', body, token });
};

/**
 * Fetch delivery assignments for this shop.
 */
export const fetchDeliveryAssignments = async (params: DeliveryAssignmentsParams): Promise<PaginatedResponse<DeliveryAssignment>> => {
  const { token, page, limit, status, employeeId } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (status) query.set('status', status);
  if (employeeId) query.set('employee_id', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/assignments${qs}`, { method: 'GET', token });
};

/**
 * Create a new delivery assignment linking an order to an active delivery agent.
 */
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
  return apiRequest('/api/seller/workforce/delivery/assignments', {
    method: 'POST',
    body: payload,
    token,
  });
};

/**
 * Fetch fleet analytics for this seller.
 */
export const fetchDeliveryAnalytics = async (token: string): Promise<{ success: boolean; data?: { stats: WorkforceAnalytics } }> => {
  return apiRequest('/api/seller/workforce/delivery/analytics', { method: 'GET', token });
};

// ─── Service Workforce API ────────────────────────────────────────────────────

export interface ServiceExecutorsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  categories?: string;
  token: string;
}

export interface ServiceApplicationsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  categories?: string;
  token: string;
}

export interface ServiceAssignmentsParams {
  page?: number;
  limit?: number;
  status?: string;
  employeeId?: string;
  token: string;
}

/**
 * Fetch all service executors for this seller's workforce.
 */
export const fetchServiceExecutors = async (params: ServiceExecutorsParams): Promise<PaginatedResponse<ServiceExecutor>> => {
  const { token, page, limit, q, status, categories } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (categories) query.set('categories', categories);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/executors${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single service executor by employee ID.
 */
export const fetchServiceExecutor = async (employeeId: string, token: string): Promise<{ success: boolean; data?: { executor: ServiceExecutor } }> => {
  return apiRequest(`/api/seller/workforce/service/executors/${employeeId}`, { method: 'GET', token });
};

/**
 * Fetch service executor applications for this shop (filtered by status, search, categories).
 */
export const fetchServiceApplications = async (params: ServiceApplicationsParams): Promise<PaginatedResponse<ServiceApplication>> => {
  const { token, page, limit, q, status, categories } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (categories) query.set('categories', categories);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/applications${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single service executor application by ID.
 */
export const fetchServiceApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: ServiceApplication } }> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}`, { method: 'GET', token });
};

/**
 * Approve a service executor application, activating account and generating workforce credentials.
 */
export const approveServiceApplication = async (
  applicationId: string,
  payload: {
    temporary_password?: string;
    review_notes?: string;
    assigned_regions?: string[];
    categories?: string[];
    subcategories?: string[];
    compensation_rate?: string | number;
    verification_checklist?: Record<string, boolean>;
    trust_score?: number;
    test_unverified_override?: boolean;
    override_reason?: string;
  },
  token: string
): Promise<{
  success: boolean;
  data?: {
    application_id?: string;
    applicationId?: string;
    employee_id?: string;
    employeeId?: string;
    executor_id?: string;
    status: string;
    temporary_password?: string;
    temporaryPassword?: string;
    trust_score?: number;
  };
  message?: string;
}> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}/approve`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Reject a service executor application with structured reason.
 */
export const rejectServiceApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}/reject`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Request document resubmission from service applicant with feedback.
 */
export const requestResubmissionServiceApplication = async (
  applicationId: string,
  payload: {
    reason: string;
    resubmissionRequiredFor: string[];
    reviewNotes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string }; message?: string }> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}/resubmission`, {
    method: 'PATCH',
    body: payload,
    token,
  });
};

/**
 * Submit a new service executor application.
 */
export const submitServiceApplication = async (
  body: Record<string, unknown>,
  token: string
): Promise<{ success: boolean; data?: { applicationId: string; status: string } }> => {
  return apiRequest('/api/seller/workforce/service/applications', { method: 'POST', body, token });
};

/**
 * Fetch service assignments for this shop.
 */
export const fetchServiceAssignments = async (params: ServiceAssignmentsParams): Promise<PaginatedResponse<ServiceAssignment>> => {
  const { token, page, limit, status, employeeId } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (status) query.set('status', status);
  if (employeeId) query.set('employee_id', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/assignments${qs}`, { method: 'GET', token });
};

/**
 * Create a new service assignment linking a booking to an active service executor.
 */
export const createServiceAssignment = async (
  payload: {
    booking_id: string;
    executor_id: string;
    priority?: string;
    service_notes?: string;
  },
  token: string
): Promise<{ success: boolean; data?: ServiceAssignment; message?: string }> => {
  return apiRequest('/api/seller/workforce/service/assignments', {
    method: 'POST',
    body: payload,
    token,
  });
};

/**
 * Fetch workforce analytics for this seller's service operations.
 */
export const fetchServiceAnalytics = async (token: string): Promise<{ success: boolean; data?: { stats: WorkforceAnalytics } }> => {
  return apiRequest('/api/seller/workforce/service/analytics', { method: 'GET', token });
};

