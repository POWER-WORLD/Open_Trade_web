import { Card } from "@/components/ui/Card";
import VerificationBadge from "@/components/application/VerificationBadge";
import StatusTimeline from "@/components/application/StatusTimeline";
import type { ApplicationStatusResult } from "@/types/application";

interface ApplicationStatusCardProps {
  result: ApplicationStatusResult | null;
}

export default function ApplicationStatusCard({ result }: ApplicationStatusCardProps) {
  return (
    <Card className="space-y-4 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/72 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Application status</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-100">
            {result ? result.applicationNumber : "Track by application number, phone, or email"}
          </h3>
        </div>
        {result ? <VerificationBadge status={result.status} /> : null}
      </div>

      {result ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Applicant</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{result.fullName}</p>
              <p className="mt-1 text-xs text-slate-400">{result.email}</p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Account</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{result.employeeId ?? "Pending employee ID"}</p>
              <p className="mt-1 text-xs text-slate-400">{result.phone}</p>
            </div>
          </div>

          <StatusTimeline logs={result.logs} />
        </>
      ) : (
        <p className="text-sm text-slate-400">
          Use the tracking form to check pending, under review, approved, rejected, or resubmission-required states.
        </p>
      )}
    </Card>
  );
}