import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Copy, Check, Eye, EyeOff, KeyRound, ShieldAlert, ArrowRight, ShieldCheck } from "lucide-react";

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
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<"id" | "pwd" | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isVerified = result?.status === "approved" && Boolean(result.employeeId);
  const roleLabel = result ? applicationRoleOptions.find((option) => option.role === result.role)?.label ?? result.role : null;
  const statusLabel = result ? applicationStatusLabels[result.status] ?? result.status : null;

  const handleCopy = (text: string, field: "id" | "pwd") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => setCopiedField(null), 2000);
  };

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
              <p className="mt-2 text-sm font-bold text-white line-clamp-1">{result.shop_name || "Designated Store"}</p>
              <p className="mt-1 text-xs font-mono text-slate-300">{result.shop_id || "Direct Application"}</p>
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

          {isVerified ? (
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-50/50 p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Your Workforce Credentials</h4>
                    <p className="text-xs text-slate-500">Authorized access for Deliver3 Operations Portal</p>
                  </div>
                </div>
                {result.temporaryPassword ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 w-fit">
                    <ShieldAlert className="h-3 w-3 text-amber-600" />
                    One-Time Temporary Password
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 w-fit">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Permanent Password Active
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {/* Employee ID Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 relative group">
                  <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-slate-500">Employee ID / Login ID</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-base font-mono font-bold text-slate-900">{result.employeeId}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.employeeId ?? '', 'id')}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                      title="Copy Employee ID"
                    >
                      {copiedField === 'id' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Use this identifier as your username.</p>
                </div>

                {/* Password Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 relative group">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-slate-500">
                      {result.temporaryPassword ? "Temporary Login Password" : "Password Status"}
                    </p>
                    {result.temporaryPassword ? (
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 font-semibold"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{showPassword ? "Hide" : "Show"}</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    {result.temporaryPassword ? (
                      <span className="text-base font-mono font-bold text-slate-900">
                        {showPassword ? result.temporaryPassword : "••••••••••••"}
                      </span>
                    ) : (
                      <span className="text-sm font-semibold text-emerald-700 flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-emerald-600" />
                        Updated & Secured
                      </span>
                    )}
                    {result.temporaryPassword ? (
                      <button
                        type="button"
                        onClick={() => handleCopy(result.temporaryPassword ?? '', 'pwd')}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                        title="Copy Temporary Password"
                      >
                        {copiedField === 'pwd' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {result.temporaryPassword
                      ? "One-time sign in only. You must update this password upon login."
                      : "Your personal password is required for all future logins."}
                  </p>
                </div>
              </div>

              {/* Action Banner to Proceed to Login */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-900 text-white rounded-2xl p-4">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-sm">Ready to begin operations?</p>
                  <p className="text-slate-300">
                    {result.temporaryPassword
                      ? "Sign in with your temporary credentials to create your permanent password."
                      : "Sign in with your Employee ID and permanent password."}
                  </p>
                </div>
                <Link
                  href={`/login?employeeId=${encodeURIComponent(result.employeeId ?? '')}&role=${encodeURIComponent(result.role)}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition-colors shadow-sm shrink-0"
                >
                  <span>Sign In Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : result.status === "rejected" || result.status === "resubmission_required" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">
                  {result.status === "rejected" ? "Rejection Reason" : "Resubmission Note"}
                </p>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {result.rejectedReason ?? "Open the latest timeline note for details from admin review."}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Guidance</p>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {result.status === "rejected"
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