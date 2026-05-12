import type { OpsTask } from "@/types/tasks";

export function TaskTimeline({ task }: { task: OpsTask }) {
  return (
    <div className="space-y-4">
      {task.timeline.map((step) => (
        <div key={step.label} className="flex items-center gap-3">
          <div
            className={
              step.status === "done"
                ? "h-3 w-3 rounded-full bg-emerald-400"
                : step.status === "active"
                ? "h-3 w-3 rounded-full bg-[color:var(--color-brand)] animate-pulse"
                : "h-3 w-3 rounded-full bg-slate-600"
            }
          />
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-100">{step.label}</p>
            <p className="text-xs text-slate-400">{step.time}</p>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{step.status}</span>
        </div>
      ))}
    </div>
  );
}
