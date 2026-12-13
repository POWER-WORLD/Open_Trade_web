import type { OpsRole } from "@/types/auth";

export type WorkforceRole = OpsRole;

export interface OtpStatus {
  required: boolean;
  dispatched: boolean;
  sentAt: string | null;
  expiresAt: string | null;
  verified: boolean;
  verifiedAt: string | null;
}

export interface WorkforceStageStep {
  key: string;
  label: string;
  description?: string;
  completed: boolean;
  active: boolean;
  timestamp: string | null;
  note?: string | null;
}

export interface WorkforceStatusAction<TStatus extends string = string> {
  label: string;
  status: TStatus;
  tone?: "primary" | "secondary" | "outline" | "danger";
}

export interface OtpRequestResult {
  otpDispatched: boolean;
  sentAt: string | null;
  expiresAt: string | null;
}
