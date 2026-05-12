import type { TaskStatus } from "@/types/tasks";
import { Badge } from "@/components/ui/Badge";

const STATUS_LABELS: Record<TaskStatus, string> = {
  assigned: "Assigned",
  accepted: "Accepted",
  en_route: "En route",
  arrived: "Arrived",
  in_progress: "In progress",
  completed: "Completed",
  blocked: "Blocked"
};

const STATUS_TONES: Record<TaskStatus, "default" | "success" | "warning" | "danger" | "info"> = {
  assigned: "info",
  accepted: "info",
  en_route: "info",
  arrived: "info",
  in_progress: "warning",
  completed: "success",
  blocked: "danger"
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
