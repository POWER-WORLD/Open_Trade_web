import { CheckCircle2, Clock3, CircleDashed, ShieldAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ApplicationStatusLog } from "@/types/application";

interface StatusTimelineProps {
  logs: ApplicationStatusLog[];
}

const iconMap = {
  pending: Clock3,
  under_review: CircleDashed,
  approved: CheckCircle2,
  rejected: ShieldAlert,
  resubmission_required: ShieldAlert
} as const;

export default function StatusTimeline({ logs }: StatusTimelineProps) {
  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const Icon = iconMap[log.status] ?? Clock3;
        return (
          <div
            key={`${log.status}-${log.createdAt}`}
            className="flex items-start gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/60 px-4 py-3"
          >
            <div
              className={cn(
                "mt-0.5 rounded-full p-2",
                log.status === "approved" ? "bg-emerald-500/15 text-emerald-300" :
                log.status === "rejected" ? "bg-rose-500/15 text-rose-300" :
                "bg-sky-500/15 text-sky-300"
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-100">{log.label}</p>
                <p className="text-xs text-slate-500">{new Date(log.createdAt).toLocaleDateString()}</p>
              </div>
              {log.note ? <p className="mt-1 text-xs text-slate-400">{log.note}</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}