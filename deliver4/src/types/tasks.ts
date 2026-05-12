import type { OpsRole } from "@/types/auth";

export type TaskStatus =
  | "assigned"
  | "accepted"
  | "en_route"
  | "arrived"
  | "in_progress"
  | "completed"
  | "blocked";

export interface TaskLocation {
  label: string;
  address: string;
}

export interface TaskTimelineStep {
  label: string;
  time: string;
  status: "done" | "active" | "pending";
}

export interface OpsTask {
  id: string;
  type: "delivery" | "service";
  title: string;
  reference: string;
  status: TaskStatus;
  priority: "low" | "medium" | "high";
  dueAt: string;
  location: TaskLocation;
  customerName: string;
  role: OpsRole;
  timeline: TaskTimelineStep[];
}
