import type { DeliveryStatus, DeliveryPriority } from "@/types/delivery";

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  assigned: "Assigned",
  accepted: "Accepted",
  picked_up: "Picked Up",
  out_for_delivery: "Out for delivery",
  reached_location: "Reached location",
  delivered: "Delivered",
  rejected: "Rejected",
  failed: "Failed"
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
  failed: "danger"
};

export const DELIVERY_PRIORITY_TONES: Record<DeliveryPriority, "default" | "info" | "warning" | "danger"> = {
  low: "default",
  medium: "info",
  high: "warning",
  urgent: "danger"
};

export const DELIVERY_FLOW: DeliveryStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "assigned",
  "accepted",
  "picked_up",
  "out_for_delivery",
  "reached_location",
  "delivered"
];

export const DELIVERY_ACTIVE_STATUSES: DeliveryStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "assigned",
  "accepted",
  "picked_up",
  "out_for_delivery",
  "reached_location"
];

export const DELIVERY_CLOSED_STATUSES: DeliveryStatus[] = ["delivered", "rejected", "failed"];

export function isDeliveryActiveStatus(status: DeliveryStatus) {
  return DELIVERY_ACTIVE_STATUSES.includes(status);
}

export const DELIVERY_ACTIONS: Record<DeliveryStatus, Array<{ label: string; status: DeliveryStatus }>> = {
  placed: [],
  confirmed: [],
  packed: [],
  assigned: [
    { label: "Accept Delivery", status: "accepted" },
    { label: "Reject Delivery", status: "rejected" }
  ],
  accepted: [
    { label: "Picked Up", status: "picked_up" },
    { label: "Reject Delivery", status: "rejected" }
  ],
  picked_up: [{ label: "Start Delivery", status: "out_for_delivery" }],
  out_for_delivery: [{ label: "Reached Location", status: "reached_location" }],
  reached_location: [
    { label: "Mark Delivered", status: "delivered" },
    { label: "Failed Attempt", status: "failed" }
  ],
  delivered: [],
  rejected: [],
  failed: [{ label: "Reattempt Delivery", status: "out_for_delivery" }]
};
