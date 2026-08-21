import { MapPin } from "lucide-react";

import type { OpsTask } from "@/types/tasks";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { formatShortDate, formatTime } from "@/lib/utils";

export function TaskDetailHeader({ task }: { task: OpsTask }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">{task.reference}</p>
          <h2 className="mt-1.5 text-2xl font-bold text-slate-900">{task.title}</h2>
        </div>
        <TaskStatusBadge status={task.status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600 pt-3 border-t border-slate-200">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-900" />
          <span>{task.location.address}</span>
        </div>
        <span>
          Due {formatShortDate(task.dueAt)} at {formatTime(task.dueAt)}
        </span>
      </div>
    </div>
  );
}
