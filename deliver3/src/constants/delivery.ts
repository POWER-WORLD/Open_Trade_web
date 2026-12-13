import type { DeliveryStatus, DeliveryPriority } from "@/types/delivery";
import type { WorkforceStatusAction } from "@/types/workforce";

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  assigned: "Assigned",
  accepted: "Accepted",
  picked_up: "Picked Up",
  out_for_delivery: "Out for Delivery",
  reached_location: "Arrived at Location",
  delivered: "Delivered",
  rejected: "Rejected",
  failed: "Failed",
};

export const DELIVERY_STATUS_TONES: Record<DeliveryStatus, "default" | "info" | "warning" | "success" | "danger"> = {
  placed: "default",
  confirmed: "info",
  packed: "info",
  assigned: "info",
  accepted: "info",
  picked_up: "warning",
  out_for_delivery: "warning",
  reached_location: "warning",
  delivered: "success",
  rejected: "danger",
  failed: "danger",
};

export const DELIVERY_PRIORITY_TONES: Record<DeliveryPriority, "default" | "info" | "warning" | "danger"> = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "danger",
};

export const DELIVERY_PRIMARY_STAGES: Array<{ status: DeliveryStatus; label: string }> = [
  { status: "assigned", label: "Assigned" },
  { status: "accepted", label: "Accepted" },
  { status: "picked_up", label: "Picked Up" },
  { status: "out_for_delivery", label: "Out for Delivery" },
  { status: "reached_location", label: "Arrived" },
  { status: "delivered", label: "Completed" },
];

export const DELIVERY_FLOW: DeliveryStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "assigned",
  "accepted",
  "picked_up",
  "out_for_delivery",
  "reached_location",
  "delivered",
];

export const DELIVERY_ACTIVE_STATUSES: DeliveryStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "assigned",
  "accepted",
  "picked_up",
  "out_for_delivery",
  "reached_location",
];

export const DELIVERY_CLOSED_STATUSES: DeliveryStatus[] = ["delivered", "rejected", "failed"];

export const DELIVERY_OTP_READY_STATUSES: DeliveryStatus[] = ["out_for_delivery", "reached_location"];

export function isDeliveryActiveStatus(status: DeliveryStatus) {
  return DELIVERY_ACTIVE_STATUSES.includes(status);
}

export const DELIVERY_ACTIONS: Record<DeliveryStatus, Array<WorkforceStatusAction<DeliveryStatus>>> = {
  placed: [],
  confirmed: [],
  packed: [],
  assigned: [
    { label: "Accept Delivery", status: "accepted", tone: "primary" },
    { label: "Reject Delivery", status: "rejected", tone: "outline" },
  ],
  accepted: [
    { label: "Mark Picked Up", status: "picked_up", tone: "primary" },
    { label: "Reject Delivery", status: "rejected", tone: "outline" },
  ],
  picked_up: [{ label: "Start Out for Delivery", status: "out_for_delivery", tone: "primary" }],
  out_for_delivery: [{ label: "Mark Arrived at Location", status: "reached_location", tone: "primary" }],
  reached_location: [{ label: "Report Failed Attempt", status: "failed", tone: "outline" }],
  delivered: [],
  rejected: [],
  failed: [{ label: "Reattempt Delivery", status: "out_for_delivery", tone: "primary" }],
};
