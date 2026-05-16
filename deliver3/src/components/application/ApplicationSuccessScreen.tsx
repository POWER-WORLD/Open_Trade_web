import { CheckCircle2, Clock3, Mail, ShieldCheck } from "lucide-react";

import { Card } from "@/components/ui/Card";
import VerificationBadge from "@/components/application/VerificationBadge";
import { applicationRoleOptions, applicationStatusLabels } from "@/features/applications/roles";
import type { ApplicationSubmissionResult } from "@/types/application";

interface ApplicationSuccessScreenProps {
  result: ApplicationSubmissionResult;
}

function getSubmissionHeadline(status: ApplicationSubmissionResult["status"]) {
  if (status === "approved") {
    return "Application approved.";
  }

  if (status === "under_review") {
    return "Application under review.";
  }

  if (status === "resubmission_required") {
    return "Resubmission required.";
  }

  if (status === "rejected") {
    return "Application update available.";
  }

  return "Application submitted successfully.";
}

function getNextStep(status: ApplicationSubmissionResult["status"]) {
  if (status === "approved") {
    return "Your account setup is being finalized. Track status to receive employee credentials and activation updates.";
  }

  if (status === "under_review") {
    return "Your documents are currently being verified by the admin team. Track status for progress updates.";
  }

  if (status === "resubmission_required") {
    return "Some details require correction. Open track status to view notes and resubmit the requested information.";
  }

  if (status === "rejected") {
    return "This submission cannot proceed in its current form. Use track status to review notes before submitting again.";
  }

  return "Approval and activation notifications will be sent to your email.";
}

export default function ApplicationSuccessScreen({ result }: ApplicationSuccessScreenProps) {
  const roleLabel = applicationRoleOptions.find((option) => option.role === result.role)?.label ?? result.role;
  const statusLabel = applicationStatusLabels[result.status] ?? result.status;

  return (
    <Card className="space-y-5 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/75 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Submission received</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-100">{getSubmissionHeadline(result.status)}</h3>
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
          <p className="mt-3 text-sm font-semibold text-slate-100">Status</p>
          <p className="mt-1 text-xs text-slate-400">{statusLabel}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Role</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">{roleLabel}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Submitted at</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">{new Date(result.submittedAt).toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldCheck className="h-4 w-4 text-[color:var(--color-brand)]" />
          Next step
        </div>
        <p className="mt-2 text-sm text-slate-400">
          {getNextStep(result.status)}
        </p>
      </div>
    </Card>
  );
}