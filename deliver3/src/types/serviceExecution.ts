import type { OpsRole } from "@/types/auth";

export type ServiceBookingStatus =
  | "booked"
  | "confirmed"
  | "assigned"
  | "accepted"
  | "on_the_way"
  | "reached_location"
  | "service_started"
  | "in_progress"
  | "paused"
  | "completed"
  | "cancelled"
  | "rejected"
  | "failed"
  | "rescheduled";

export type ServicePriority = "low" | "medium" | "high" | "urgent";
export type ServicePaymentType = "prepaid" | "cod" | "onsite" | "contract";

export interface ServiceLocation {
  label: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export interface ServiceCategoryInfo {
  name: string;
  subCategory?: string;
}

export interface ServiceTimelineStep {
  status: ServiceBookingStatus;
  label: string;
  timestamp: string | null;
  completed: boolean;
  note?: string | null;
}

export interface ServiceWorkSession {
  startTime: string | null;
  pauseTime: string | null;
  resumeTime: string | null;
  completionTime: string | null;
  totalDurationMinutes: number;
  isActive: boolean;
}

export interface ServiceCompletionProof {
  beforeImages: string[];
  afterImages: string[];
  otpRequired: boolean;
  otpConfirmed: boolean;
  signature_name?: string | null;
  signatureName?: string | null;
  note?: string | null;
}

export interface ServiceBookingSummary {
  // Canonical fields
  booking_id?: string;
  service_id?: string;
  provider_id?: string;
  buyer_id?: string;
  buyer_full_name?: string;
  service_name?: string;
  bookingId: string;
  customerName: string;
  serviceName: string;
  category: ServiceCategoryInfo;
  appointmentTime: string;
  customerAddress: string;
  status: ServiceBookingStatus;
  estimatedDurationMinutes: number;
  paymentType: ServicePaymentType;
  priority: ServicePriority;
  createdAt: string;
  updatedAt: string;
  rating?: number | null;
}

export interface ServiceBookingDetail extends ServiceBookingSummary {
  customerPhone?: string | null;
  customerEmail?: string | null;
  providerName?: string | null;
  providerPhone?: string | null;
  providerCompany?: string | null;
  serviceAddress: ServiceLocation;
  serviceNotes?: string | null;
  internalNotes?: string | null;
  customerMessage?: string | null;
  appointmentWindow: {
    start: string;
    end: string;
  };
  liveTracking: {
    etaMinutes: number | null;
    distanceKm: number | null;
    routeStatus: string;
  };
  timeline: ServiceTimelineStep[];
  workSession: ServiceWorkSession;
  completionProof: ServiceCompletionProof;
}

export interface ServiceDashboardStats {
  todayBookings: number;
  pendingBookings: number;
  activeServices: number;
  completedServices: number;
  earningsToday: number;
  customerRating: number;
  completionRate: number;
  averageCompletionMinutes: number;
}

export interface ServicePerformanceStats {
  completedServices: number;
  averageCompletionMinutes: number;
  totalEarnings: number;
  customerRating: number;
  successRate: number;
  failedServices: number;
}

export interface ServiceNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  severity: "info" | "warning" | "urgent";
  createdAt: string;
  isRead: boolean;
  role: OpsRole;
}

export interface ServicePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ServiceCompletionPayload {
  beforeImages: string[];
  afterImages: string[];
  otp?: string;
  signature_name?: string;
  signatureName?: string;
  note?: string;
}
