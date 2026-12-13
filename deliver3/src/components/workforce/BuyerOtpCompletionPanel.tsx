"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { OtpStatus, WorkforceRole } from "@/types/workforce";

interface BuyerOtpCompletionPanelProps {
  role: WorkforceRole;
  otpEligible: boolean;
  isCompleted: boolean;
  otpStatus?: OtpStatus;
  busy?: boolean;
  error?: string | null;
  showCodField?: boolean;
  codAmountDue?: number;
  onRequestOtp: () => Promise<unknown>;
  onCompleteWithOtp: (payload: {
    otp: string;
    notes?: string;
    codCollectedAmount?: number;
    signatureName?: string;
  }) => Promise<void>;
}

export function BuyerOtpCompletionPanel({
  role,
  otpEligible,
  isCompleted,
  otpStatus,
  busy = false,
  error = null,
  showCodField = false,
  codAmountDue = 0,
  onRequestOtp,
  onCompleteWithOtp,
}: BuyerOtpCompletionPanelProps) {
  const [otp, setOtp] = useState("");
  const [signatureName, setSignatureName] = useState("");
  const [notes, setNotes] = useState("");
  const [codCollectedAmount, setCodCollectedAmount] = useState(
    codAmountDue > 0 ? String(codAmountDue) : ""
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  const isDelivery = role === "delivery-agent";
  const entityLabel = isDelivery ? "Delivery" : "Service";
  const unlockStageHint = isDelivery
    ? "Mark order as Arrived at Location to send or verify the Buyer Completion OTP."
    : "Mark service as Ready for Completion (or In Progress) to send or verify the Buyer Completion OTP.";

  async function handleRequestOtpClick() {
    setLocalError(null);
    setDispatchNotice(null);
    try {
      await onRequestOtp();
      setDispatchNotice("6-digit Completion OTP has been sent to the buyer's notifications.");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to dispatch completion OTP.");
    }
  }

  async function handleCompleteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedOtp = otp.replace(/\s+/g, "").trim();
    if (cleanedOtp.length < 4) {
      setLocalError("Enter the 6-digit Buyer Completion OTP provided by the customer.");
      return;
    }

    setLocalError(null);
    setDispatchNotice(null);

    const parsedCod = Number(codCollectedAmount);
    const codValue =
      showCodField && codCollectedAmount.trim() !== "" && Number.isFinite(parsedCod)
        ? parsedCod
        : undefined;

    try {
      await onCompleteWithOtp({
        otp: cleanedOtp,
        notes: notes.trim() || undefined,
        codCollectedAmount: codValue,
        signatureName: signatureName.trim() || undefined,
      });
      setOtp("");
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "Invalid or expired OTP. Please verify the code with the buyer."
      );
    }
  }

  if (isCompleted) {
    return (
      <Card className="space-y-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <span>{entityLabel} Verified & Completed</span>
          </div>
          <Badge tone="success">OTP Verified</Badge>
        </div>
        <p className="text-xs text-emerald-900">
          Completion was confirmed via Buyer Completion OTP
          {otpStatus?.verifiedAt
            ? ` on ${new Date(otpStatus.verifiedAt).toLocaleString()}.`
            : "."}
        </p>
      </Card>
    );
  }

  const displayedError = localError || error;

  return (
    <Card className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <KeyRound className="h-4 w-4 text-amber-600" />
          <span>Buyer Completion OTP Verification</span>
        </div>
        <Badge tone={otpStatus?.dispatched ? "success" : "warning"}>
          {otpStatus?.dispatched ? "OTP Dispatched" : "Awaiting OTP Dispatch"}
        </Badge>
      </div>

      {!otpEligible ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed">
          {unlockStageHint}
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950 space-y-2">
            <p className="leading-relaxed">
              {otpStatus?.dispatched
                ? "A 6-digit completion OTP is active in the buyer's notifications. Ask the buyer for the code and verify below to complete."
                : "Trigger a 6-digit completion OTP to the buyer's notifications, then enter the code they share with you."}
            </p>
            {otpStatus?.expiresAt ? (
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5" />
                <span>Expires: {new Date(otpStatus.expiresAt).toLocaleTimeString()}</span>
              </p>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant={otpStatus?.dispatched ? "outline" : "secondary"}
              disabled={busy}
              onClick={() => void handleRequestOtpClick()}
              className="w-full rounded-xl"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {otpStatus?.dispatched
                  ? "Resend Completion OTP to Buyer"
                  : "Send Completion OTP to Buyer"}
              </span>
            </Button>
          </div>

          {dispatchNotice ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{dispatchNotice}</span>
            </div>
          ) : null}

          {displayedError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{displayedError}</span>
            </div>
          ) : null}

          <form onSubmit={handleCompleteSubmit} className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
                Buyer Completion OTP
              </label>
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/[^0-9]/g, ""));
                  setLocalError(null);
                }}
                placeholder="Enter 6-digit OTP"
                className="mt-1.5 font-mono text-center text-base font-bold tracking-[0.35em]"
                required
              />
            </div>

            {showCodField ? (
              <div>
                <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
                  COD Collected Amount (₹)
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={codCollectedAmount}
                  onChange={(event) => setCodCollectedAmount(event.target.value)}
                  className="mt-1.5"
                  placeholder={codAmountDue.toFixed(2)}
                />
              </div>
            ) : null}

            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
                Customer Signature / Receiver Name (Optional)
              </label>
              <Input
                value={signatureName}
                onChange={(event) => setSignatureName(event.target.value)}
                className="mt-1.5"
                placeholder="Name of person confirming completion"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
                Completion Note (Optional)
              </label>
              <Input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="mt-1.5"
                placeholder={`Final ${entityLabel.toLowerCase()} note...`}
              />
            </div>

            <Button
              type="submit"
              disabled={busy || otp.trim().length < 4}
              className="w-full rounded-2xl py-3 text-xs font-bold"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying OTP & Completing...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify OTP & Complete {entityLabel}</span>
                </>
              )}
            </Button>
          </form>
        </>
      )}
    </Card>
  );
}
