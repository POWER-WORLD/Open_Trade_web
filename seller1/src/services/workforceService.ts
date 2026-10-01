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
  delivery_id: string;
  delivery_full_name: string;
  delivery_email: string;
  delivery_phone_number: string;
  city: string;
  state: string;
  delivery_vehicle_type: string;
  delivery_vehicle_number?: string;
  delivery_status: string;
  delivery_rating: number;
  completedDeliveries: number;
  failedDeliveries: number;
  deliveryCompletionRate: number;
  assignedRegions: string[];
  online?: boolean;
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
  delivery_status?: string;
  status?: string;
  draft?: Record<string, unknown>;
}

export interface DeliveryAssignment {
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
  deliveryZone?: string;
  priority?: string;
  assignedAt?: string;
  createdAt?: string;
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
  completedServices: number;
  serviceCategories: string[];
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
  address?: string;
  city: string;
  state: string;
  country?: string;
  address_pin_code?: string;
  pincode?: string;
  emergencyContact?: string;
  availability?: string;
  skills?: string;
  serviceCategories?: string[];
  experienceYears?: number;
  certifications?: string;
  preferredWorkingZones?: string;
  previousCompanyDetails?: string;
  portfolioNote?: string;
  submittedAt: string;
  status?: string;
  delivery_status?: string;
  draft?: Record<string, unknown>;
}

export interface ServiceAssignment {
  assignmentId: string;
  bookingId?: string;
  requestId?: string;
  employeeId: string;
  customerName?: string;
  customerPhone?: string;
  serviceAddress?: string;
  serviceLocation?: string;
  status: string;
  priority?: string;
  serviceFee?: number;
  isPaid?: boolean;
  scheduledAt?: string;
  assignedAt?: string;
  createdAt?: string;
}

export interface WorkforceAnalytics {
  totalWorkers: number;
  activeWorkers: number;
  suspendedWorkers: number;
  activeAssignments: number;
  completedAssignments: number;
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
 * Fetch pending delivery agent applications for this shop.
 */
export const fetchDeliveryApplications = async (params: DeliveryApplicationsParams): Promise<PaginatedResponse<DeliveryApplication>> => {
  const { token, page, limit, city, delivery_vehicle_type } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (city) query.set('city', city);
  if (delivery_vehicle_type) query.set('delivery_vehicle_type', delivery_vehicle_type);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/applications/pending${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single delivery application by ID.
 */
export const fetchDeliveryApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: DeliveryApplication } }> => {
  return apiRequest(`/api/seller/workforce/delivery/applications/${applicationId}`, { method: 'GET', token });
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
  if (employeeId) query.set('employeeId', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/delivery/assignments${qs}`, { method: 'GET', token });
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
  category?: string;
  token: string;
}

export interface ServiceApplicationsParams {
  page?: number;
  limit?: number;
  q?: string;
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
  const { token, page, limit, q, status, category } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  if (status) query.set('status', status);
  if (category) query.set('category', category);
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
 * Fetch pending service executor applications for this shop.
 */
export const fetchServiceApplications = async (params: ServiceApplicationsParams): Promise<PaginatedResponse<ServiceApplication>> => {
  const { token, page, limit, q } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (q) query.set('q', q);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/applications/pending${qs}`, { method: 'GET', token });
};

/**
 * Fetch a single service executor application by ID.
 */
export const fetchServiceApplication = async (applicationId: string, token: string): Promise<{ success: boolean; data?: { application: ServiceApplication } }> => {
  return apiRequest(`/api/seller/workforce/service/applications/${applicationId}`, { method: 'GET', token });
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
  if (employeeId) query.set('employeeId', employeeId);
  const qs = query.toString() ? `?${query.toString()}` : '';

  return apiRequest(`/api/seller/workforce/service/assignments${qs}`, { method: 'GET', token });
};

/**
 * Fetch workforce analytics for this seller's service operations.
 */
export const fetchServiceAnalytics = async (token: string): Promise<{ success: boolean; data?: { stats: WorkforceAnalytics } }> => {
  return apiRequest('/api/seller/workforce/service/analytics', { method: 'GET', token });
};

