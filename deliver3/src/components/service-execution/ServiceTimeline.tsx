import { SERVICE_STATUS_LABELS } from "@/constants/serviceExecution";
import type { ServiceTimelineStep } from "@/types/serviceExecution";

export function ServiceTimeline({ steps }: { steps: ServiceTimelineStep[] }) {
  return (
    <div className="space-y-4">
      {steps.map((step) => (
        <div key={step.status} className="flex items-center gap-3">
          <div
            className={
              step.completed
                ? "h-3 w-3 rounded-full bg-emerald-400"
                : "h-3 w-3 rounded-full bg-[color:var(--color-brand)] animate-pulse"
            }
          />
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-100">{SERVICE_STATUS_LABELS[step.status]}</p>
            <p className="text-xs text-slate-400">{step.timestamp ?? "Pending"}</p>
            {step.note ? <p className="mt-1 text-xs text-slate-500">{step.note}</p> : null}
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{step.completed ? "done" : "pending"}</span>
        </div>
      ))}
    </div>
  );
}
