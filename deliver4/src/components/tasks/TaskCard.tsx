import Link from "next/link";
import { MapPin, Timer } from "lucide-react";

import type { OpsTask } from "@/types/tasks";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { Card } from "@/components/ui/Card";
import { formatShortDate, formatTime } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: OpsTask;
  href: string;
}

export function TaskCard({ task, href }: TaskCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{task.reference}</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-100">{task.title}</h3>
        </div>
        <TaskStatusBadge status={task.status} />
      </div>

      <div className="grid gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          <span>{task.location.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4" />
          <span>
            Due {formatShortDate(task.dueAt)} at {formatTime(task.dueAt)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Customer: {task.customerName}</span>
        <span className="rounded-full bg-[color:var(--color-ops-800)] px-3 py-1 text-[10px] uppercase tracking-[0.2em]">
          {task.priority} priority
        </span>
      </div>

      <Link
        href={href}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-border)] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[color:var(--color-ops-800)]"
        )}
      >
        View task details
      </Link>
    </Card>
  );
}
