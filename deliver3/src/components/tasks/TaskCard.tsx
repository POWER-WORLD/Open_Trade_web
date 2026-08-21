import Link from "next/link";
import { MapPin, Timer } from "lucide-react";

import type { OpsTask } from "@/types/tasks";
import { TaskStatusBadge } from "@/components/tasks/TaskStatusBadge";
import { Card } from "@/components/ui/Card";
import { formatShortDate, formatTime } from "@/lib/utils";

interface TaskCardProps {
  task: OpsTask;
  href: string;
}

export function TaskCard({ task, href }: TaskCardProps) {
  return (
    <Card className="flex flex-col gap-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">{task.reference}</p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{task.title}</h3>
        </div>
        <TaskStatusBadge status={task.status} />
      </div>

      <div className="grid gap-2 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-900" />
          <span>{task.location.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-slate-900" />
          <span>
            Due {formatShortDate(task.dueAt)} at {formatTime(task.dueAt)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
        <span>Customer: {task.customerName}</span>
        <span className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-800 font-extrabold">
          {task.priority} priority
        </span>
      </div>

      <Link
        href={href}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-black"
      >
        View Task Details
      </Link>
    </Card>
  );
}
