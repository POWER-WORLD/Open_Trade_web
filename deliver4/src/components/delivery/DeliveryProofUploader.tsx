"use client";

import { useState } from "react";
import { Camera } from "lucide-react";

import type { DeliveryProof } from "@/types/delivery";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface DeliveryProofUploaderProps {
  proof: DeliveryProof;
  onSubmit: (payload: { photoUrl?: string; otp?: string; signatureName?: string; note?: string }) => void;
  busy?: boolean;
}

export function DeliveryProofUploader({ proof, onSubmit, busy }: DeliveryProofUploaderProps) {
  const [photoUrl, setPhotoUrl] = useState(proof.photoUrl ?? "");
  const [fileName, setFileName] = useState("");
  const [otp, setOtp] = useState("");
  const [signatureName, setSignatureName] = useState(proof.signatureName ?? "");
  const [note, setNote] = useState("");

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Proof of delivery</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">Upload delivery evidence</p>
        </div>
        <div className="rounded-2xl bg-[color:var(--color-ops-800)] p-2 text-slate-200">
          <Camera className="h-4 w-4" />
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Upload photo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
            className="mt-2 w-full text-xs text-slate-300"
          />
          {fileName ? <p className="mt-2 text-xs text-slate-400">Selected: {fileName}</p> : null}
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Photo URL</label>
          <Input
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
            placeholder="https://cdn.opentrade/proof.jpg"
            className="mt-2"
          />
        </div>
        {proof.otpRequired ? (
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-slate-400">OTP</label>
            <Input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2" />
          </div>
        ) : null}
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Signature name</label>
          <Input
            value={signatureName}
            onChange={(event) => setSignatureName(event.target.value)}
            placeholder="Recipient name"
            className="mt-2"
          />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Notes</label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} className="mt-2" />
        </div>
      </div>

      <Button
        size="sm"
        onClick={() => onSubmit({ photoUrl, otp: otp || undefined, signatureName, note })}
        disabled={busy}
      >
        {busy ? "Uploading..." : "Submit proof"}
      </Button>
    </Card>
  );
}
