import { Card } from "@/components/ui/Card";
import type { ServiceWorkSession } from "@/types/serviceExecution";

function formatTime(value: string | null) {
  if (!value) {
    return "--";
  }
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function WorkSessionTracker({ session }: { session: ServiceWorkSession }) {
  return (
    <Card className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-100">Work session tracking</h3>
      <div className="grid gap-3 text-xs text-slate-400 sm:grid-cols-2">
        <div>
          <p className="uppercase tracking-[0.2em]">Start time</p>
          <p className="mt-1 text-slate-100">{formatTime(session.startTime)}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Pause time</p>
          <p className="mt-1 text-slate-100">{formatTime(session.pauseTime)}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Resume time</p>
          <p className="mt-1 text-slate-100">{formatTime(session.resumeTime)}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Completion time</p>
          <p className="mt-1 text-slate-100">{formatTime(session.completionTime)}</p>
        </div>
      </div>
      <div className="rounded-2xl bg-[color:var(--color-ops-800)]/70 px-4 py-3 text-sm text-slate-200">
        Total duration: {session.totalDurationMinutes} minutes
      </div>
    </Card>
  );
}
