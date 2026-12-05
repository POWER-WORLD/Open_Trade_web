import type {
  ServiceBookingDetail,
  ServiceBookingSummary,
  ServiceDashboardStats,
  ServiceNotification,
  ServicePerformanceStats
} from "@/types/serviceExecution";

export const serviceBookings: ServiceBookingDetail[] = [
  {
    bookingId: "BKG-51081",
    customerName: "Cobalt Towers",
    customerPhone: "+1 555-0142",
    customerEmail: "facility@cobalt.example",
    serviceName: "HVAC maintenance visit",
    categories: ["HVAC"],
    subcategories: ["Maintenance"],
    appointmentTime: "Today, 13:30",
    appointmentWindow: { start: "13:00", end: "14:30" },
    customerAddress: "Tower A, Central Business District",
    serviceAddress: { label: "Tower A", address: "Central Business District, Tower A, Floor 18" },
    status: "on_the_way",
    estimatedDurationMinutes: 90,
    paymentType: "contract",
    priority: "high",
    createdAt: "2026-05-12T07:20:00Z",
    updatedAt: "2026-05-12T08:35:00Z",
    rating: 4.8,
    providerName: "openedtrade Field Services",
    providerPhone: "Maskable line",
    providerCompany: "openedtrade Service Hub",
    serviceNotes: "Access card available at reception. Check refrigerant pressure and airflow logs.",
    internalNotes: "Escalate if compressor noise persists after inspection.",
    customerMessage: "Please call reception before entering the tower.",
    liveTracking: { etaMinutes: 14, distanceKm: 6.4, routeStatus: "Navigation active" },
    timeline: [
      { status: "booked", label: "Booked", timestamp: "08:00", completed: true },
      { status: "confirmed", label: "Confirmed", timestamp: "08:05", completed: true },
      { status: "assigned", label: "Assigned", timestamp: "08:20", completed: true },
      { status: "accepted", label: "Accepted", timestamp: "08:28", completed: true },
      { status: "on_the_way", label: "On The Way", timestamp: "08:35", completed: true },
      { status: "reached_location", label: "Reached Location", timestamp: null, completed: false },
      { status: "service_started", label: "Service Started", timestamp: null, completed: false },
      { status: "in_progress", label: "In Progress", timestamp: null, completed: false },
      { status: "completed", label: "Completed", timestamp: null, completed: false }
    ],
    workSession: { startTime: "2026-05-12T08:28:00Z", pauseTime: null, resumeTime: null, completionTime: null, totalDurationMinutes: 22, isActive: true },
    completionProof: { beforeImages: [], afterImages: [], otpRequired: true, otpConfirmed: false, signatureName: null, note: null }
  },
  {
    bookingId: "BKG-50976",
    customerName: "openedtrade HQ",
    customerPhone: "+1 555-0109",
    customerEmail: "ops@openedtrade.example",
    serviceName: "IT infrastructure audit",
    categories: ["IT"],
    subcategories: ["Infrastructure"],
    appointmentTime: "Today, 10:00",
    appointmentWindow: { start: "09:30", end: "11:30" },
    customerAddress: "Tech Park, Building 3",
    serviceAddress: { label: "Operations Center", address: "Tech Park, Building 3, Level 5" },
    status: "in_progress",
    estimatedDurationMinutes: 120,
    paymentType: "contract",
    priority: "urgent",
    createdAt: "2026-05-12T06:15:00Z",
    updatedAt: "2026-05-12T09:58:00Z",
    rating: 5,
    providerName: "openedtrade Field Services",
    providerPhone: "Maskable line",
    providerCompany: "openedtrade Service Hub",
    serviceNotes: "Complete server room checklist and rack audit.",
    internalNotes: "Report any cooling issues before wrap-up.",
    customerMessage: "Use the south elevator and check in at reception.",
    liveTracking: { etaMinutes: 0, distanceKm: 0, routeStatus: "On site" },
    timeline: [
      { status: "booked", label: "Booked", timestamp: "07:00", completed: true },
      { status: "confirmed", label: "Confirmed", timestamp: "07:10", completed: true },
      { status: "assigned", label: "Assigned", timestamp: "07:30", completed: true },
      { status: "accepted", label: "Accepted", timestamp: "07:45", completed: true },
      { status: "on_the_way", label: "On The Way", timestamp: "08:55", completed: true },
      { status: "reached_location", label: "Reached Location", timestamp: "09:40", completed: true },
      { status: "service_started", label: "Service Started", timestamp: "09:58", completed: true },
      { status: "in_progress", label: "In Progress", timestamp: "10:10", completed: true },
      { status: "completed", label: "Completed", timestamp: null, completed: false }
    ],
    workSession: { startTime: "2026-05-12T09:58:00Z", pauseTime: null, resumeTime: null, completionTime: null, totalDurationMinutes: 42, isActive: true },
    completionProof: { beforeImages: [], afterImages: [], otpRequired: true, otpConfirmed: true, signatureName: null, note: null }
  },
  {
    bookingId: "BKG-50710",
    customerName: "Marketplace Studio",
    customerPhone: "+1 555-0118",
    customerEmail: "studio@marketplace.example",
    serviceName: "Retail display setup",
    categories: ["Retail"],
    subcategories: ["Merchandising"],
    appointmentTime: "Tomorrow, 09:00",
    appointmentWindow: { start: "08:30", end: "10:30" },
    customerAddress: "Phase 5, Dock 3",
    serviceAddress: { label: "South Terminal", address: "Phase 5, Dock 3, Retail Zone" },
    status: "assigned",
    estimatedDurationMinutes: 75,
    paymentType: "prepaid",
    priority: "medium",
    createdAt: "2026-05-11T18:20:00Z",
    updatedAt: "2026-05-12T05:15:00Z",
    rating: 4.4,
    providerName: "openedtrade Field Services",
    providerPhone: "Maskable line",
    providerCompany: "openedtrade Service Hub",
    serviceNotes: "Carry display fixtures and branded panels.",
    internalNotes: "Confirm shelf layout before installation.",
    customerMessage: "Security will escort you to the retail bay.",
    liveTracking: { etaMinutes: 22, distanceKm: 12.1, routeStatus: "Awaiting dispatch" },
    timeline: [
      { status: "booked", label: "Booked", timestamp: "Yesterday, 16:40", completed: true },
      { status: "confirmed", label: "Confirmed", timestamp: "Yesterday, 16:50", completed: true },
      { status: "assigned", label: "Assigned", timestamp: "05:15", completed: true },
      { status: "accepted", label: "Accepted", timestamp: null, completed: false },
      { status: "on_the_way", label: "On The Way", timestamp: null, completed: false },
      { status: "reached_location", label: "Reached Location", timestamp: null, completed: false },
      { status: "service_started", label: "Service Started", timestamp: null, completed: false },
      { status: "in_progress", label: "In Progress", timestamp: null, completed: false },
      { status: "completed", label: "Completed", timestamp: null, completed: false }
    ],
    workSession: { startTime: null, pauseTime: null, resumeTime: null, completionTime: null, totalDurationMinutes: 0, isActive: false },
    completionProof: { beforeImages: [], afterImages: [], otpRequired: true, otpConfirmed: false, signatureName: null, note: null }
  }
];

export const serviceDashboardStats: ServiceDashboardStats = {
  todayBookings: 7,
  pendingBookings: 2,
  activeServices: 2,
  completedServices: 18,
  earningsToday: 245.5,
  customerRating: 4.9,
  completionRate: 96,
  averageCompletionMinutes: 54
};

export const servicePerformanceStats: ServicePerformanceStats = {
  completedServices: 126,
  averageCompletionMinutes: 49,
  totalEarnings: 3410,
  customerRating: 4.9,
  successRate: 97,
  failedServices: 3
};

export const serviceNotifications: ServiceNotification[] = [
  { id: "notif-service-1", role: "service-executor", categories: ["New booking"], subcategories: [], title: "BKG-51081 assigned for HVAC maintenance", body: "Please review access instructions before leaving for site.", severity: "urgent", createdAt: "2026-05-12T08:18:00Z", isRead: false },
  { id: "notif-service-2", role: "service-executor", categories: ["Customer note"], subcategories: [], title: "Reception has your access badge ready", body: "Use the south entrance when you arrive.", severity: "info", createdAt: "2026-05-12T08:28:00Z", isRead: false },
  { id: "notif-service-3", role: "service-executor", categories: ["Service reminder"], subcategories: [], title: "BKG-50710 can be rescheduled if travel is delayed", body: "Use the reschedule action and leave an internal note.", severity: "warning", createdAt: "2026-05-12T08:45:00Z", isRead: true }
];

export function getServiceBookingById(bookingId: string) {
  return serviceBookings.find((booking) => booking.bookingId === bookingId) ?? null;
}

export function getServiceBookingSummaries(): ServiceBookingSummary[] {
  return serviceBookings.map((booking) => ({
    booking_id: booking.booking_id,
    service_id: booking.service_id,
    provider_id: booking.provider_id,
    buyer_id: booking.buyer_id,
    buyer_full_name: booking.buyer_full_name,
    service_name: booking.service_name,
    bookingId: booking.bookingId,
    customerName: booking.customerName,
    serviceName: booking.serviceName,
    categories: [...booking.categories],
    subcategories: [...booking.subcategories],
    appointmentTime: booking.appointmentTime,
    customerAddress: booking.customerAddress,
    status: booking.status,
    estimatedDurationMinutes: booking.estimatedDurationMinutes,
    paymentType: booking.paymentType,
    priority: booking.priority,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    rating: booking.rating,
  }));
}
import type { OpsTask } from "@/types/tasks";

export const serviceTasks: OpsTask[] = [
  {
    id: "SRV-8421",
    type: "service",
    title: "HVAC maintenance visit",
    reference: "BKG-51081",
    status: "accepted",
    priority: "medium",
    dueAt: "2026-05-12T14:00:00Z",
    customerName: "Cobalt Towers",
    role: "service-executor",
    location: {
      label: "Tower A",
      address: "Central Business District"
    },
    timeline: [
      { label: "Assigned", time: "08:20", status: "done" },
      { label: "On-site", time: "13:30", status: "active" },
      { label: "Wrap-up", time: "15:00", status: "pending" }
    ]
  },
  {
    id: "SRV-8379",
    type: "service",
    title: "IT infrastructure audit",
    reference: "BKG-50976",
    status: "in_progress",
    priority: "high",
    dueAt: "2026-05-12T17:30:00Z",
    customerName: "openedtrade HQ",
    role: "service-executor",
    location: {
      label: "Operations Center",
      address: "Tech Park, Building 3"
    },
    timeline: [
      { label: "Assigned", time: "07:30", status: "done" },
      { label: "On-site", time: "10:00", status: "done" },
      { label: "Wrap-up", time: "17:30", status: "active" }
    ]
  },
  {
    id: "SRV-8304",
    type: "service",
    title: "Retail display setup",
    reference: "BKG-50710",
    status: "assigned",
    priority: "low",
    dueAt: "2026-05-13T09:00:00Z",
    customerName: "Marketplace Studio",
    role: "service-executor",
    location: {
      label: "South Terminal",
      address: "Phase 5, Dock 3"
    },
    timeline: [
      { label: "Assigned", time: "12:10", status: "done" },
      { label: "On-site", time: "08:30", status: "pending" },
      { label: "Wrap-up", time: "11:30", status: "pending" }
    ]
  }
];
