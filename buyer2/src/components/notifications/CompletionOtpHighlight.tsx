"use client";

import React, { useCallback, useState } from "react";
import { AppIcon } from "@/components/ui/AppIcon";
import { formatOtpExpiryLabel } from "@/utils/notificationHelper";

export interface CompletionOtpHighlightProps {
  otpCode: string;
  otpKind: "delivery_otp" | "service_otp";
  orderNumber?: string;
  orderId?: string;
  bookingId?: string;
  serviceName?: string;
  agentName?: string;
  agentPhone?: string;
  expiresAt?: string;
  isCompleted?: boolean;
  isSuperseded?: boolean;
  isExpired?: boolean;
  compact?: boolean;
}

export const CompletionOtpHighlight = React.memo(function CompletionOtpHighlight({
  otpCode,
  otpKind,
  orderNumber,
  orderId,
  bookingId,
  serviceName,
  agentName,
  agentPhone,
  expiresAt,
  isCompleted = false,
  isSuperseded = false,
  isExpired = false,
  compact = false,
}: CompletionOtpHighlightProps) {
  const [copied, setCopied] = useState(false);

  const isDelivery = otpKind === "delivery_otp";
  const isInactive = isCompleted || isSuperseded || isExpired;
  const expiryLabel = formatOtpExpiryLabel(expiresAt);
  const referenceLabel = isDelivery
    ? orderNumber || (orderId ? `Order #${orderId.slice(0, 8).toUpperCase()}` : "Order Delivery")
    : serviceName || (bookingId ? `Booking #${bookingId.slice(0, 8).toUpperCase()}` : "Service Booking");

  const handleCopy = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        void navigator.clipboard.writeText(otpCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    },
    [otpCode],
  );

  const containerStyle = isInactive
    ? "border-slate-200 bg-slate-50/90 text-slate-600"
    : isDelivery
    ? "border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 shadow-xs"
    : "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 shadow-xs";

  const accentBadgeStyle = isInactive
    ? "bg-slate-200 text-slate-700"
    : isDelivery
    ? "bg-amber-500 text-slate-950"
    : "bg-emerald-600 text-white";

  const statusPill = isCompleted
    ? { label: "Verified & Completed", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" }
    : isSuperseded
    ? { label: "Replaced by Newer OTP", cls: "bg-slate-200 text-slate-700 border-slate-300" }
    : isExpired
    ? { label: "Expired", cls: "bg-rose-100 text-rose-700 border-rose-200" }
    : { label: "Active Verification Code", cls: isDelivery ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-emerald-100 text-emerald-900 border-emerald-300" };

  return (
    <div
      className={`rounded-xl border transition-all ${containerStyle} ${compact ? "p-3" : "p-4"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] ${accentBadgeStyle}`}
          >
            <AppIcon name={isDelivery ? "truck-fast" : "screwdriver-wrench"} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
              {isDelivery ? "Delivery Completion OTP" : "Service Completion OTP"}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">{referenceLabel}</p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusPill.cls}`}>
          <AppIcon name={isCompleted ? "circle-check" : isInactive ? "clock" : "shield-check"} className="text-[10px]" aria-hidden="true" />
          <span>{statusPill.label}</span>
        </span>
      </div>

      <div className={`mt-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border bg-white ${isInactive ? "border-slate-200 opacity-75" : isDelivery ? "border-amber-200" : "border-emerald-200"} ${compact ? "px-3 py-2" : "px-3.5 py-2.5"}`}>
        <div className="flex items-center gap-2.5">
          <AppIcon
            name="lock"
            className={`text-xs ${isInactive ? "text-slate-400" : isDelivery ? "text-amber-600" : "text-emerald-600"}`}
            aria-hidden="true"
          />
          <span
            data-testid="completion-otp-code"
            className={`font-mono font-black tracking-[0.28em] select-all ${compact ? "text-lg" : "text-2xl"} ${
              isInactive ? "line-through text-slate-400" : "text-slate-900"
            }`}
          >
            {otpCode}
          </span>
        </div>

        {!isInactive && (
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              copied
                ? "bg-emerald-600 text-white"
                : "bg-slate-900 text-white hover:bg-slate-800"
            }`}
            aria-label="Copy completion OTP"
          >
            <AppIcon name={copied ? "check" : "copy"} className="text-[11px]" aria-hidden="true" />
            <span>{copied ? "Copied!" : "Copy OTP"}</span>
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-600">
        {agentName ? (
          <span className="inline-flex items-center gap-1.5 font-medium">
            <AppIcon name="user" className="text-[10px] text-slate-400" aria-hidden="true" />
            <span>
              {isDelivery ? "Delivery Partner" : "Service Executive"}:{" "}
              <strong className="text-slate-900">{agentName}</strong>
              {agentPhone ? ` (${agentPhone})` : ""}
            </span>
          </span>
        ) : (
          <span className="text-slate-500">
            Share only with your {isDelivery ? "delivery partner" : "service executive"} upon completion.
          </span>
        )}

        {expiryLabel && !isCompleted && !isSuperseded && (
          <span className={`inline-flex items-center gap-1 font-semibold ${isExpired ? "text-rose-600" : "text-slate-500"}`}>
            <AppIcon name="clock" className="text-[10px]" aria-hidden="true" />
            <span>{expiryLabel}</span>
          </span>
        )}
      </div>
    </div>
  );
});
