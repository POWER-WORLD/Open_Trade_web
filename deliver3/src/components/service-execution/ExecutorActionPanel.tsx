"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { SERVICE_ACTIONS, SERVICE_PRESET_MESSAGES } from "@/constants/serviceExecution";
import type { ServiceBookingDetail, ServiceBookingStatus } from "@/types/serviceExecution";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface ExecutorActionPanelProps {
  booking: ServiceBookingDetail;
  onAction: (status: ServiceBookingStatus, payload: { otp?: string; note?: string; internalNote?: string }) => void;
  busy?: boolean;
  sticky?: boolean;
}

export function ExecutorActionPanel({ booking, onAction, busy, sticky }: ExecutorActionPanelProps) {
  const [otp, setOtp] = useState("");
  const [note, setNote] = useState("");
  const [internalNote, setInternalNote] = useState(booking.internalNotes ?? "");

  const actions = SERVICE_ACTIONS[booking.status] ?? [];

  const panel = (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <AlertTriangle className="h-4 w-4 text-slate-900" />
        Service actions
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Operational message</label>
        <Input value={note} onChange={(event) => setNote(event.target.value)} className="mt-2" placeholder={SERVICE_PRESET_MESSAGES[0]} />
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Internal executor notes</label>
        <Input value={internalNote} onChange={(event) => setInternalNote(event.target.value)} className="mt-2" placeholder="Work note" />
      </div>

      {booking.completionProof?.otpRequired ? (
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Customer OTP</label>
          <Input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2" placeholder="Enter OTP" />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {actions.length === 0 ? (
          <p className="text-xs text-slate-600">No actions available for this status.</p>
        ) : (
          actions.map((action) => (
            <Button
              key={action.status}
              size="sm"
              variant={action.tone === "outline" ? "outline" : action.tone === "secondary" ? "secondary" : "primary"}
              onClick={() => onAction(action.status, { otp: otp || undefined, note: note || undefined, internalNote: internalNote || undefined })}
              disabled={busy}
            >
              {action.label}
            </Button>
          ))
        )}
      </div>
    </Card>
  );

  if (!sticky) {
    return panel;
  }

  return <div className="sticky bottom-4 z-20">{panel}</div>;
}
