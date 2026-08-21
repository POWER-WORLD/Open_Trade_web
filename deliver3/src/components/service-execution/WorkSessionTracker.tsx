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
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <h3 className="text-sm font-bold text-slate-900">Work Session Tracking</h3>
      <div className="grid gap-3 text-xs font-medium text-slate-600 sm:grid-cols-2">
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Start Time</p>
          <p className="mt-1 text-slate-900 font-bold">{formatTime(session.startTime)}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Pause Time</p>
          <p className="mt-1 text-slate-900 font-bold">{formatTime(session.pauseTime)}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Resume Time</p>
          <p className="mt-1 text-slate-900 font-bold">{formatTime(session.resumeTime)}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Completion Time</p>
          <p className="mt-1 text-slate-900 font-bold">{formatTime(session.completionTime)}</p>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-900">
        Total Duration: {session.totalDurationMinutes} minutes
      </div>
    </Card>
  );
}
