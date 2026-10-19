import { CheckCircle2, Clock3, Mail, ShieldCheck, Store } from "lucide-react";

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
    <Card className="space-y-5 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-slate-500">Submission Received</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{getSubmissionHeadline(result.status)}</h3>
        </div>
        <VerificationBadge status={result.status} />
      </div>

      {result.shop_name || result.shop_id ? (
        <div className="rounded-2xl border border-slate-900 bg-slate-900 p-5 text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Store className="h-4 w-4 text-emerald-400" />
            Target Merchant & Storefront
          </div>
          <p className="mt-2 text-lg font-bold text-white">{result.shop_name || "Selected Store"}</p>
          <p className="mt-0.5 text-xs font-mono text-slate-300">Shop ID: {result.shop_id}</p>
          <p className="mt-2 text-xs text-slate-400">
            Your application is locked to this merchant&apos;s operations desk and is hidden from all other sellers.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <CheckCircle2 className="h-5 w-5 text-slate-900" />
          <p className="mt-3 text-sm font-bold text-slate-900">Application Number</p>
          <p className="mt-1 text-xs text-slate-600 font-mono">{result.applicationNumber}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <Clock3 className="h-5 w-5 text-slate-900" />
          <p className="mt-3 text-sm font-bold text-slate-900">Review Window</p>
          <p className="mt-1 text-xs text-slate-600">{result.reviewEta}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <Mail className="h-5 w-5 text-slate-900" />
          <p className="mt-3 text-sm font-bold text-slate-900">Status</p>
          <p className="mt-1 text-xs text-slate-600">{statusLabel}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Role</p>
          <p className="mt-2 text-sm font-bold text-slate-900">{roleLabel}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Submitted At</p>
          <p className="mt-2 text-sm font-bold text-slate-900">{new Date(result.submittedAt).toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-slate-900" />
          Next Step
        </div>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed font-medium">
          {getNextStep(result.status)}
        </p>
      </div>
    </Card>
  );
}