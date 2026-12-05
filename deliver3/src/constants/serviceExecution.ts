import type { ServiceBookingStatus, ServicePriority } from "@/types/serviceExecution";

export const SERVICE_STATUS_LABELS: Record<ServiceBookingStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  assigned: "Assigned",
  accepted: "Accepted",
  on_the_way: "On The Way",
  reached_location: "Reached Location",
  service_started: "Service Started",
  in_progress: "In Progress",
  paused: "Paused",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
  failed: "Failed",
  rescheduled: "Rescheduled"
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
  paused: "default",
  completed: "success",
  cancelled: "danger",
  rejected: "danger",
  failed: "danger",
  rescheduled: "info"
};

export const SERVICE_PRIORITY_TONES: Record<ServicePriority, "default" | "info" | "warning" | "danger"> = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "danger"
};

export const SERVICE_STATUS_FLOW: ServiceBookingStatus[] = [
  "booked",
  "confirmed",
  "assigned",
  "accepted",
  "on_the_way",
  "reached_location",
  "service_started",
  "in_progress",
  "completed"
];

export const SERVICE_ACTIONS: Record<
  ServiceBookingStatus,
  Array<{ label: string; status: ServiceBookingStatus; tone?: "primary" | "secondary" | "outline" }>
> = {
  booked: [
    { label: "Confirm Booking", status: "confirmed" },
    { label: "Reject Booking", status: "rejected", tone: "outline" }
  ],
  confirmed: [{ label: "Accept Booking", status: "accepted" }],
  assigned: [
    { label: "Accept Booking", status: "accepted" },
    { label: "Reject Booking", status: "rejected", tone: "outline" }
  ],
  accepted: [
    { label: "Start Navigation", status: "on_the_way" },
    { label: "Reschedule Service", status: "rescheduled", tone: "outline" }
  ],
  on_the_way: [
    { label: "Reached Customer", status: "reached_location" },
    { label: "Report Problem", status: "failed", tone: "outline" }
  ],
  reached_location: [
    { label: "Start Service", status: "service_started" },
    { label: "Reschedule Service", status: "rescheduled", tone: "outline" }
  ],
  service_started: [
    { label: "Pause Service", status: "paused", tone: "outline" },
    { label: "Complete Service", status: "completed" }
  ],
  in_progress: [
    { label: "Pause Service", status: "paused", tone: "outline" },
    { label: "Complete Service", status: "completed" }
  ],
  paused: [
    { label: "Resume Service", status: "in_progress" },
    { label: "Report Problem", status: "failed", tone: "outline" }
  ],
  completed: [],
  cancelled: [],
  rejected: [],
  failed: [
    { label: "Reschedule Service", status: "rescheduled" },
    { label: "Report Problem", status: "failed", tone: "outline" }
  ],
  rescheduled: [{ label: "Accept Booking", status: "accepted" }]
};

export const SERVICE_PRESET_MESSAGES = [
  "I am on the way",
  "I reached your location",
  "Service started",
  "Service completed"
];

export const SERVICE_CATEGORIES_FILTERS = [
  "All Categories",
  "Electrical",
  "Plumbing",
  "HVAC",
  "Appliance Repair",
  "Beauty",
  "Mechanic"
];
