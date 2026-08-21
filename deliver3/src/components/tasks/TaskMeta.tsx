import type { OpsTask } from "@/types/tasks";

export function TaskMeta({ task }: { task: OpsTask }) {
  return (
    <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Customer</p>
        <p className="mt-1.5 text-sm font-bold text-slate-900">{task.customerName}</p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Priority</p>
        <p className="mt-1.5 text-sm font-bold text-slate-900 uppercase">{task.priority}</p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Location</p>
        <p className="mt-1.5 text-sm font-bold text-slate-900">{task.location.label}</p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Task Type</p>
        <p className="mt-1.5 text-sm font-bold text-slate-900">{task.type}</p>
      </div>
    </div>
  );
}
