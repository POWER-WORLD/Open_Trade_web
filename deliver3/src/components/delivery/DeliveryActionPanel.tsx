"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import type { DeliveryOrderDetail, DeliveryStatus } from "@/types/delivery";
import { DELIVERY_ACTIONS } from "@/constants/delivery";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface DeliveryActionPanelProps {
  order: DeliveryOrderDetail;
  onAction: (status: DeliveryStatus, payload: { otp?: string; notes?: string; codCollectedAmount?: number }) => void;
  busy?: boolean;
  sticky?: boolean;
}

export function DeliveryActionPanel({ order, onAction, busy, sticky }: DeliveryActionPanelProps) {
  const [otp, setOtp] = useState("");
  const [notes, setNotes] = useState("");
  const [codCollectedAmount, setCodCollectedAmount] = useState("");

  const actions = DELIVERY_ACTIONS[order.status] ?? [];
  const showOtp = order.proof.otpRequired || order.status === "reached_location";
  const showCod = order.paymentType === "cod";
  const parsedCod = Number(codCollectedAmount);
  const codValue = Number.isFinite(parsedCod) ? parsedCod : undefined;

  const panel = (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
        <AlertTriangle className="h-4 w-4 text-[color:var(--color-accent)]" />
        Delivery actions
      </div>

      {showOtp ? (
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">OTP</label>
          <Input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2" />
        </div>
      ) : null}

      {showCod ? (
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">COD collected amount</label>
          <Input
            value={codCollectedAmount}
            onChange={(event) => setCodCollectedAmount(event.target.value)}
            className="mt-2"
          />
        </div>
      ) : null}

      <div>
        <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Notes</label>
        <Input value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-2" />
      </div>

      <div className="flex flex-wrap gap-2">
        {actions.length === 0 ? (
          <p className="text-xs text-slate-400">No actions available for this status.</p>
        ) : (
          actions.map((action) => (
            <Button
              key={action.status}
              size="sm"
              variant={action.status === "rejected" || action.status === "failed" ? "outline" : "primary"}
              onClick={() =>
                onAction(action.status, {
                  otp: otp || undefined,
                  notes: notes || undefined,
                  codCollectedAmount: codValue
                })
              }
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
