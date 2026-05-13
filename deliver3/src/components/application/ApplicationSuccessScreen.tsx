import { CheckCircle2, Clock3, Mail, ShieldCheck } from "lucide-react";

import { Card } from "@/components/ui/Card";
import VerificationBadge from "@/components/application/VerificationBadge";
import type { ApplicationSubmissionResult } from "@/types/application";

interface ApplicationSuccessScreenProps {
  result: ApplicationSubmissionResult;
}

export default function ApplicationSuccessScreen({ result }: ApplicationSuccessScreenProps) {
  return (
    <Card className="space-y-5 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/75 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Submission received</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-100">Application submitted successfully.</h3>
        </div>
        <VerificationBadge status={result.status} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-300" />
          <p className="mt-3 text-sm font-semibold text-slate-100">Application number</p>
          <p className="mt-1 text-xs text-slate-400">{result.applicationNumber}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <Clock3 className="h-5 w-5 text-amber-300" />
          <p className="mt-3 text-sm font-semibold text-slate-100">Review window</p>
          <p className="mt-1 text-xs text-slate-400">{result.reviewEta}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <Mail className="h-5 w-5 text-sky-300" />
          <p className="mt-3 text-sm font-semibold text-slate-100">Next step</p>
          <p className="mt-1 text-xs text-slate-400">Approval and activation notifications will be sent to your email.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldCheck className="h-4 w-4 text-[color:var(--color-brand)]" />
          Login instructions
        </div>
        <p className="mt-2 text-sm text-slate-400">
          After approval, an employee ID and password will be issued through the admin workflow. You can then log in to the operational console.
        </p>
      </div>
    </Card>
  );
}