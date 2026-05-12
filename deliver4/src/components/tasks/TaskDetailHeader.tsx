import { MapPin } from "lucide-react";

import type { OpsTask } from "@/types/tasks";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { formatShortDate, formatTime } from "@/lib/utils";

export function TaskDetailHeader({ task }: { task: OpsTask }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{task.reference}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-100">{task.title}</h2>
        </div>
        <TaskStatusBadge status={task.status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          <span>{task.location.address}</span>
        </div>
        <span>
          Due {formatShortDate(task.dueAt)} at {formatTime(task.dueAt)}
        </span>
      </div>
    </div>
  );
}
