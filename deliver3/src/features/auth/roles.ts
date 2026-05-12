import type { ApiRole, OpsRole } from "@/types/auth";

export const roleOptions: Array<{
  role: OpsRole;
  label: string;
  description: string;
  focus: string;
}> = [
  {
    role: "delivery-agent",
    label: "Delivery Agent",
    description: "Manage assigned deliveries, proof uploads, and live status updates.",
    focus: "Logistics"
  },
  {
    role: "service-executor",
    label: "Service Executor",
    description: "Execute on-site services, confirm completion, and track outcomes.",
    focus: "Field Ops"
  }
];

export const roleLabels: Record<OpsRole, string> = {
  "delivery-agent": "Delivery Operations",
  "service-executor": "Service Operations"
};

export const roleShortLabels: Record<OpsRole, string> = {
  "delivery-agent": "Delivery",
  "service-executor": "Service"
};

export function toApiRole(role: OpsRole): ApiRole {
  return role === "delivery-agent" ? "delivery_person" : "service_operator";
}

export function fromApiRole(role: ApiRole): OpsRole {
  return role === "delivery_person" ? "delivery-agent" : "service-executor";
}
