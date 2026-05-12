import type { DeliveryTimelineStep } from "@/types/delivery";
import { DELIVERY_STATUS_LABELS } from "@/constants/delivery";

export function DeliveryTimeline({ steps }: { steps: DeliveryTimelineStep[] }) {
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
            <p className="text-sm font-semibold text-slate-100">{DELIVERY_STATUS_LABELS[step.status]}</p>
            <p className="text-xs text-slate-400">{step.timestamp ?? "Pending"}</p>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
            {step.completed ? "done" : "pending"}
          </span>
        </div>
      ))}
    </div>
  );
}
