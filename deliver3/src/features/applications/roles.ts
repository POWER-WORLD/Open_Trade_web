import type { ApplicationRole } from "@/types/application";

export const applicationRoleOptions: Array<{
  role: ApplicationRole;
  label: string;
  description: string;
  accent: string;
}> = [
  {
    role: "delivery-agent",
    label: "Delivery Agent",
    description: "Join the logistics network for route execution, proof capture, and COD handling.",
    accent: "Logistics"
  },
  {
    role: "service-executor",
    label: "Service Executor",
    description: "Join the field service network for on-site work, completion proof, and support operations.",
    accent: "Field Service"
  }
];

export const applicationStatusLabels: Record<string, string> = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  resubmission_required: "Resubmission required"
};

export const applicationStatusSteps = [
  "pending",
  "under_review",
  "approved",
  "active"
] as const;