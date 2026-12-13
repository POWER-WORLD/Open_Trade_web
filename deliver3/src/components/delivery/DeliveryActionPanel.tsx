"use client";

import type { DeliveryOrderDetail, DeliveryStatus } from "@/types/delivery";
import { DELIVERY_ACTIONS, DELIVERY_OTP_READY_STATUSES } from "@/constants/delivery";
import { BuyerOtpCompletionPanel } from "@/components/workforce/BuyerOtpCompletionPanel";
import { TaskLifecycleActionPanel } from "@/components/workforce/TaskLifecycleActionPanel";

interface DeliveryActionPanelProps {
  order: DeliveryOrderDetail;
  onAction: (status: DeliveryStatus, payload: { notes?: string }) => void;
  onRequestOtp: () => Promise<unknown>;
  onCompleteWithOtp: (payload: {
    otp: string;
    notes?: string;
    codCollectedAmount?: number;
    signatureName?: string;
  }) => Promise<void>;
  actionBusy?: boolean;
  otpBusy?: boolean;
  otpError?: string | null;
  sticky?: boolean;
}

export function DeliveryActionPanel({
  order,
  onAction,
  onRequestOtp,
  onCompleteWithOtp,
  actionBusy = false,
  otpBusy = false,
  otpError = null,
  sticky = false,
}: DeliveryActionPanelProps) {
  const actions = DELIVERY_ACTIONS[order.status] ?? [];
  const otpEligible = DELIVERY_OTP_READY_STATUSES.includes(order.status);
  const isCompleted = order.status === "delivered";

  const content = (
    <div className="space-y-4">
      <TaskLifecycleActionPanel
        title="Delivery Stage Actions"
        actions={actions}
        notesLabel="Delivery Update Note"
        notesPlaceholder="Add delivery stage note..."
        busy={actionBusy}
        onAction={(nextStatus, payload) => onAction(nextStatus, { notes: payload.notes })}
      />

      <BuyerOtpCompletionPanel
        role="delivery-agent"
        otpEligible={otpEligible}
        isCompleted={isCompleted}
        otpStatus={order.otpStatus}
        busy={otpBusy}
        error={otpError}
        showCodField={order.paymentType === "cod"}
        codAmountDue={order.codAmount}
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
