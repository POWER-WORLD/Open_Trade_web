import { Card } from "@/components/ui/Card";
import VerificationBadge from "@/components/application/VerificationBadge";
import StatusTimeline from "@/components/application/StatusTimeline";
import { applicationRoleOptions, applicationStatusLabels } from "@/features/applications/roles";
import type { ApplicationStatusResult } from "@/types/application";

interface ApplicationStatusCardProps {
  result: ApplicationStatusResult | null;
}

function getStatusHeading(result: ApplicationStatusResult) {
  const status = result.status;

  if (status === "approved" && result.employeeId) {
    return "Verified account ready for login";
  }

  if (status === "approved") {
    return "Approved and awaiting account activation";
  }

  if (status === "under_review") {
    return "Application is under admin review";
  }

  if (status === "resubmission_required") {
    return "Resubmission is required";
  }

  if (status === "rejected") {
    return "Application update required";
  }

  return "Application received and queued";
}

function getStatusMessage(result: ApplicationStatusResult, isVerified: boolean) {
  if (isVerified) {
    return "Use the employee ID and temporary password below to sign in to Deliver3.";
  }

  if (result.status === "approved") {
    return "Your application is approved. Employee credentials will be visible here after activation.";
  }

  if (result.status === "under_review") {
    return "Your documents are being reviewed by the admin team. Check the timeline below for updates.";
  }

  if (result.status === "resubmission_required") {
    return "Please review the admin notes and submit the requested corrections to continue processing.";
  }

  if (result.status === "rejected") {
    return "The current application cannot proceed. Review the reason and submit a fresh application if needed.";
  }

  return "Your application has been received and is waiting to enter review.";
}

export default function ApplicationStatusCard({ result }: ApplicationStatusCardProps) {
  const isVerified = result?.status === "approved" && Boolean(result.employeeId);
  const roleLabel = result ? applicationRoleOptions.find((option) => option.role === result.role)?.label ?? result.role : null;
  const statusLabel = result ? applicationStatusLabels[result.status] ?? result.status : null;

  return (
    <Card className="space-y-4 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/72 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Application status</p>
          <h3 className="mt-2 text-xl font-semibold text-slate-100">
            {result
              ? isVerified
                ? "Verified account ready for login"
                : getStatusHeading(result)
              : "Track by application number, phone, or email"}
          </h3>
          {result ? <p className="mt-2 text-xs text-slate-400">Reference {result.applicationNumber}</p> : null}
        </div>
        {result ? <VerificationBadge status={result.status} /> : null}
      </div>

      {result ? (
        <>
          <div
            className={
              isVerified
                ? "rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100"
                : result.status === "rejected"
                  ? "rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100"
                  : result.status === "resubmission_required"
                    ? "rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100"
                    : "rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm text-sky-100"
            }
          >
            <p className="font-semibold">{statusLabel}</p>
            <p className="mt-1">{getStatusMessage(result, isVerified)}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Applicant</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{result.fullName}</p>
              <p className="mt-1 text-xs text-slate-400">{result.email}</p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Role</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{roleLabel}</p>
              <p className="mt-1 text-xs text-slate-400">{result.phone}</p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Account</p>
              <p className="mt-2 text-sm font-semibold text-slate-100">{result.employeeId ?? "Pending employee ID"}</p>
              <p className="mt-1 text-xs text-slate-400">{result.activatedAt ? new Date(result.activatedAt).toLocaleString() : "Activation pending"}</p>
            </div>
          </div>

          {isVerified || result.status === "rejected" || result.status === "resubmission_required" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                  {isVerified ? "Employee ID" : result.status === "rejected" ? "Rejection reason" : "Resubmission note"}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-100">
                  {isVerified
                    ? result.employeeId
                    : result.rejectedReason ?? "Open the latest timeline note for details from admin review."}
                </p>
              </div>
              <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                  {isVerified ? "Temporary password" : "Guidance"}
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-100">
                  {isVerified
                    ? result.temporaryPassword ?? "Unavailable"
                    : result.status === "rejected"
                      ? "Submit a new application after addressing admin feedback."
                      : "Correct the highlighted details and submit the updated application."}
                </p>
              </div>
            </div>
          ) : null}

          {result.logs.length > 0 ? (
            <StatusTimeline logs={result.logs} />
          ) : (
            <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4 text-sm text-slate-400">
              Status history is not available yet. Please refresh in a moment.
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-slate-400">
          Use the tracking form to check pending, under review, approved, rejected, or resubmission-required states.
        </p>
      )}
    </Card>
  );
}