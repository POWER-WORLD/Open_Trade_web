"use client";

import { useState } from "react";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ServiceCompletionProof, ServiceCompletionPayload } from "@/types/serviceExecution";

interface ServiceCompletionUploaderProps {
  proof: ServiceCompletionProof;
  busy?: boolean;
  onSubmit: (payload: ServiceCompletionPayload) => void;
}

export function ServiceCompletionUploader({ proof, busy, onSubmit }: ServiceCompletionUploaderProps) {
  const [beforeImages, setBeforeImages] = useState(proof.beforeImages.join(", "));
  const [afterImages, setAfterImages] = useState(proof.afterImages.join(", "));
  const [otp, setOtp] = useState("");
  const [signatureName, setSignatureName] = useState(proof.signatureName ?? "");
  const [note, setNote] = useState(proof.note ?? "");

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-100">Completion proof</h3>
        <p className="mt-1 text-xs text-slate-400">Upload evidence, confirm OTP, and prepare a digital signature placeholder.</p>
      </div>

      <div className="grid gap-3">
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Before images</label>
          <Input value={beforeImages} onChange={(event) => setBeforeImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">After images</label>
          <Input value={afterImages} onChange={(event) => setAfterImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
        </div>
        {proof.otpRequired ? (
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Customer OTP</label>
            <Input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2" placeholder="Enter OTP" />
          </div>
        ) : null}
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Signature placeholder</label>
          <Input value={signatureName} onChange={(event) => setSignatureName(event.target.value)} className="mt-2" placeholder="Customer name for signature" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Service note</label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} className="mt-2" placeholder="Summary of completion" />
        </div>
      </div>

      <Button
        className="w-full"
        disabled={busy}
        onClick={() =>
          onSubmit({
            beforeImages: beforeImages.split(",").map((item) => item.trim()).filter(Boolean),
            afterImages: afterImages.split(",").map((item) => item.trim()).filter(Boolean),
            otp: otp || undefined,
            signatureName: signatureName || undefined,
            note: note || undefined
          })
        }
      >
        {busy ? "Saving proof..." : "Submit completion proof"}
      </Button>
    </Card>
  );
}
