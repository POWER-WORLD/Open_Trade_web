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
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5"
          >
            <div
              className={cn(
                "mt-0.5 rounded-full p-2 border",
                log.status === "approved" ? "bg-slate-900 text-white border-slate-900" :
                log.status === "rejected" ? "bg-black text-white border-black" :
                "bg-white text-slate-900 border-slate-300 shadow-xs"
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-900">{log.label}</p>
                <p className="text-xs font-semibold text-slate-500">{new Date(log.createdAt).toLocaleDateString()}</p>
              </div>
              {log.note ? <p className="mt-1 text-xs font-medium text-slate-600 leading-relaxed">{log.note}</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}