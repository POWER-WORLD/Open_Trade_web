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
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-slate-500">Application Status</p>
          <h3 className="mt-2 text-xl font-bold text-slate-900">
            {result
              ? isVerified
                ? "Verified account ready for login"
                : getStatusHeading(result)
              : "Track by application number, phone, or email"}
          </h3>
          {result ? <p className="mt-2 text-xs text-slate-500 font-mono">Reference: {result.applicationNumber}</p> : null}
        </div>
        {result ? <VerificationBadge status={result.status} /> : null}
      </div>

      {result ? (
        <>
          <div
            className={
              isVerified
                ? "rounded-2xl border border-slate-900 bg-slate-900 p-4 text-sm text-white font-medium"
                : result.status === "rejected"
                  ? "rounded-2xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-900 font-medium"
                  : "rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 font-medium"
            }
          >
            <p className="font-bold">{statusLabel}</p>
            <p className="mt-1 leading-relaxed">{getStatusMessage(result, isVerified)}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Applicant</p>
              <p className="mt-2 text-sm font-bold text-slate-900">{result.fullName}</p>
              <p className="mt-1 text-xs text-slate-600">{result.email}</p>
            </div>
            <div className="rounded-2xl border border-slate-900 bg-slate-900 p-4 text-white">
              <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">Target Store</p>
              <p className="mt-2 text-sm font-bold text-white line-clamp-1">{result.shopName || "Designated Store"}</p>
              <p className="mt-1 text-xs font-mono text-slate-300">{result.shopId || "Direct Application"}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Role</p>
              <p className="mt-2 text-sm font-bold text-slate-900">{roleLabel}</p>
              <p className="mt-1 text-xs text-slate-600">{result.phone}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Account</p>
              <p className="mt-2 text-sm font-bold text-slate-900">{result.employeeId ?? "Pending employee ID"}</p>
              <p className="mt-1 text-xs text-slate-600">{result.activatedAt ? new Date(result.activatedAt).toLocaleString() : "Activation pending"}</p>
            </div>
          </div>

          {isVerified || result.status === "rejected" || result.status === "resubmission_required" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">
                  {isVerified ? "Employee ID" : result.status === "rejected" ? "Rejection Reason" : "Resubmission Note"}
                </p>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {isVerified
                    ? result.employeeId
                    : result.rejectedReason ?? "Open the latest timeline note for details from admin review."}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">
                  {isVerified ? "Temporary Password" : "Guidance"}
                </p>
                <p className="mt-2 text-sm font-bold text-slate-900">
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
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Status history is not available yet. Please refresh in a moment.
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-slate-600">
          Use the tracking form to check pending, under review, approved, rejected, or resubmission-required states.
        </p>
      )}
    </Card>
  );
}