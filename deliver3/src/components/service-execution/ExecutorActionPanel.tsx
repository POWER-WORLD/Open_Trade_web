"use client";

import {
  SERVICE_ACTIONS,
  SERVICE_OTP_READY_STATUSES,
  SERVICE_PRESET_MESSAGES,
} from "@/constants/serviceExecution";
import type { ServiceBookingDetail, ServiceBookingStatus } from "@/types/serviceExecution";
import { BuyerOtpCompletionPanel } from "@/components/workforce/BuyerOtpCompletionPanel";
import { TaskLifecycleActionPanel } from "@/components/workforce/TaskLifecycleActionPanel";

interface ExecutorActionPanelProps {
  booking: ServiceBookingDetail;
  onAction: (status: ServiceBookingStatus, payload: { note?: string; internalNote?: string }) => void;
  onRequestOtp: () => Promise<unknown>;
  onCompleteWithOtp: (payload: {
    otp: string;
    notes?: string;
    signatureName?: string;
  }) => Promise<void>;
  actionBusy?: boolean;
  otpBusy?: boolean;
  otpError?: string | null;
  sticky?: boolean;
}

export function ExecutorActionPanel({
  booking,
  onAction,
  onRequestOtp,
  onCompleteWithOtp,
  actionBusy = false,
  otpBusy = false,
  otpError = null,
  sticky = false,
}: ExecutorActionPanelProps) {
  const actions = SERVICE_ACTIONS[booking.status] ?? [];
  const otpEligible = SERVICE_OTP_READY_STATUSES.includes(booking.status);
  const isCompleted = booking.status === "completed";

  const content = (
    <div className="space-y-4">
      <TaskLifecycleActionPanel
        title="Service Stage Actions"
        actions={actions}
        notesLabel="Operational Message"
        notesPlaceholder={SERVICE_PRESET_MESSAGES[0]}
        internalNoteValue={booking.internalNotes ?? ""}
        showInternalNote
        busy={actionBusy}
        onAction={(nextStatus, payload) =>
          onAction(nextStatus, { note: payload.note, internalNote: payload.internalNote })
        }
      />

      <BuyerOtpCompletionPanel
        role="service-executor"
        otpEligible={otpEligible}
        isCompleted={isCompleted}
        otpStatus={booking.otpStatus}
        busy={otpBusy}
        error={otpError}
        onRequestOtp={onRequestOtp}
        onCompleteWithOtp={onCompleteWithOtp}
      />
    </div>
  );

  if (!sticky) {
    return content;
  }

  return <div className="sticky top-24 z-20">{content}</div>;
}
