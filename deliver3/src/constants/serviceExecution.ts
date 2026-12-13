import type { ServiceBookingStatus, ServicePriority } from "@/types/serviceExecution";
import type { WorkforceStatusAction } from "@/types/workforce";

export const SERVICE_STATUS_LABELS: Record<ServiceBookingStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  assigned: "Assigned",
  accepted: "Accepted",
  on_the_way: "En Route",
  reached_location: "Arrived at Site",
  service_started: "Service Started",
  in_progress: "In Progress",
  ready_for_completion: "Ready for Completion",
  paused: "Paused",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
  failed: "Failed",
  rescheduled: "Rescheduled",
};

export const SERVICE_STATUS_TONES: Record<ServiceBookingStatus, "default" | "info" | "warning" | "success" | "danger"> = {
  booked: "default",
  confirmed: "info",
  assigned: "info",
  accepted: "info",
  on_the_way: "warning",
  reached_location: "warning",
  service_started: "warning",
  in_progress: "warning",
  ready_for_completion: "info",
  paused: "default",
  completed: "success",
  cancelled: "danger",
  rejected: "danger",
  failed: "danger",
  rescheduled: "info",
};

export const SERVICE_PRIORITY_TONES: Record<ServicePriority, "default" | "info" | "warning" | "danger"> = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "danger",
};

export const SERVICE_PRIMARY_STAGES: Array<{ status: ServiceBookingStatus; label: string }> = [
  { status: "assigned", label: "Assigned" },
  { status: "accepted", label: "Accepted" },
  { status: "on_the_way", label: "En Route" },
  { status: "in_progress", label: "In Progress" },
  { status: "ready_for_completion", label: "Ready for Completion" },
  { status: "completed", label: "Completed" },
];

export const SERVICE_STATUS_FLOW: ServiceBookingStatus[] = [
  "booked",
  "confirmed",
  "assigned",
  "accepted",
  "on_the_way",
  "reached_location",
  "service_started",
  "in_progress",
  "ready_for_completion",
  "completed",
];

export const SERVICE_OTP_READY_STATUSES: ServiceBookingStatus[] = [
  "service_started",
  "in_progress",
  "ready_for_completion",
];

export const SERVICE_CLOSED_STATUSES: ServiceBookingStatus[] = [
  "completed",
  "cancelled",
  "rejected",
  "failed",
];

export const SERVICE_ACTIONS: Record<ServiceBookingStatus, Array<WorkforceStatusAction<ServiceBookingStatus>>> = {
  booked: [
    { label: "Confirm Booking", status: "confirmed", tone: "primary" },
    { label: "Reject Booking", status: "rejected", tone: "outline" },
  ],
  confirmed: [{ label: "Accept Service", status: "accepted", tone: "primary" }],
  assigned: [
    { label: "Accept Service", status: "accepted", tone: "primary" },
    { label: "Reject Service", status: "rejected", tone: "outline" },
  ],
  accepted: [
    { label: "Mark En Route", status: "on_the_way", tone: "primary" },
    { label: "Reschedule Service", status: "rescheduled", tone: "outline" },
  ],
  on_the_way: [
    { label: "Arrived at Location", status: "reached_location", tone: "primary" },
    { label: "Start Service Now", status: "in_progress", tone: "secondary" },
    { label: "Report Problem", status: "failed", tone: "outline" },
  ],
  reached_location: [
    { label: "Start Service", status: "in_progress", tone: "primary" },
    { label: "Reschedule Service", status: "rescheduled", tone: "outline" },
  ],
  service_started: [
    { label: "Mark Ready for Completion", status: "ready_for_completion", tone: "primary" },
    { label: "Pause Service", status: "paused", tone: "outline" },
  ],
  in_progress: [
    { label: "Mark Ready for Completion", status: "ready_for_completion", tone: "primary" },
    { label: "Pause Service", status: "paused", tone: "outline" },
  ],
  ready_for_completion: [
    { label: "Pause Service", status: "paused", tone: "outline" },
    { label: "Report Problem", status: "failed", tone: "outline" },
  ],
  paused: [
    { label: "Resume Service", status: "in_progress", tone: "primary" },
    { label: "Report Problem", status: "failed", tone: "outline" },
  ],
  completed: [],
  cancelled: [],
  rejected: [],
  failed: [{ label: "Reschedule Service", status: "rescheduled", tone: "primary" }],
  rescheduled: [{ label: "Accept Service", status: "accepted", tone: "primary" }],
};

export const SERVICE_PRESET_MESSAGES = [
  "I am on the way",
  "I reached your location",
  "Service started",
  "Service is ready for completion",
];

export const SERVICE_CATEGORIES_FILTERS = [
  "All Categories",
  "Electrical",
  "Plumbing",
  "HVAC",
  "Appliance Repair",
  "Beauty",
  "Mechanic",
];
