import type { OpsTask } from "@/types/tasks";

export function TaskMeta({ task }: { task: OpsTask }) {
  return (
    <div className="grid gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-card)] p-5 sm:grid-cols-2">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Customer</p>
        <p className="mt-2 text-sm font-semibold text-slate-100">{task.customerName}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Priority</p>
        <p className="mt-2 text-sm font-semibold text-slate-100">{task.priority}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Location</p>
        <p className="mt-2 text-sm font-semibold text-slate-100">{task.location.label}</p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Task Type</p>
        <p className="mt-2 text-sm font-semibold text-slate-100">{task.type}</p>
      </div>
    </div>
  );
}
