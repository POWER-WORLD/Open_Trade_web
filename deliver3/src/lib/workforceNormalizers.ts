import type { OtpRequestResult, OtpStatus } from "@/types/workforce";

export function normalizeOtpStatus(raw: unknown): OtpStatus | undefined {
  if (!raw || typeof raw !== "object") {
    return undefined;
  }

  const record = raw as Record<string, unknown>;
  const nested =
    record.otpStatus && typeof record.otpStatus === "object"
      ? (record.otpStatus as Record<string, unknown>)
      : record.otp_status && typeof record.otp_status === "object"
        ? (record.otp_status as Record<string, unknown>)
        : null;

  const source = nested ?? record;
  const hasOtpFields =
    Boolean(nested) ||
    "otp_dispatched" in record ||
    "otpDispatched" in record ||
    "otp_verified" in record ||
    "otpVerified" in record ||
    "otp_sent_at" in record ||
    "otp_expires_at" in record;

  if (!hasOtpFields) {
    return undefined;
  }

  const dispatched = Boolean(
    source.dispatched ??
      record.otp_dispatched ??
      record.otpDispatched
  );
  const verified = Boolean(
    source.verified ??
      record.otp_verified ??
      record.otpVerified
  );

  return {
    required: source.required !== undefined ? Boolean(source.required) : true,
    dispatched,
    sentAt:
      (source.sentAt as string | null | undefined) ??
      (source.sent_at as string | null | undefined) ??
      (record.otp_sent_at as string | null | undefined) ??
      null,
    expiresAt:
      (source.expiresAt as string | null | undefined) ??
      (source.expires_at as string | null | undefined) ??
      (record.otp_expires_at as string | null | undefined) ??
      null,
    verified,
    verifiedAt:
      (source.verifiedAt as string | null | undefined) ??
      (source.verified_at as string | null | undefined) ??
      (record.otp_verified_at as string | null | undefined) ??
      null,
  };
}

export function normalizeOtpRequestResult(raw: unknown): OtpRequestResult {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    otpDispatched: Boolean(
      record.otpDispatched ?? record.otp_dispatched ?? record.dispatched ?? true
    ),
    sentAt:
      (record.sentAt as string | null | undefined) ??
      (record.sent_at as string | null | undefined) ??
      new Date().toISOString(),
    expiresAt:
      (record.expiresAt as string | null | undefined) ??
      (record.expires_at as string | null | undefined) ??
      null,
  };
}
