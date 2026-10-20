"use client";

import { useState } from "react";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ServiceCompletionProof, ServiceCompletionPayload } from "@/types/serviceExecution";
import { uploadImageToCloudinary } from "@/services/cloudinary";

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
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-100">Completion proof</h3>
        <p className="mt-1 text-xs text-slate-400">Upload evidence, confirm OTP, and prepare a digital signature placeholder.</p>
      </div>

      <div className="grid gap-3">
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Before images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={async (event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length === 0) return;
              setUploadingBefore(true);
              try {
                const urls = [] as string[];
                for (const f of files) {
                  try {
                    const url = await uploadImageToCloudinary(f);
                    urls.push(url);
                  } catch (err) {
                    console.error('[ServiceCompletionUploader] Before image upload failed:', err);
                  }
                }
                const existing = beforeImages.split(",").map((s) => s.trim()).filter(Boolean);
                setBeforeImages([...existing, ...urls].join(", "));
              } finally {
                setUploadingBefore(false);
              }
            }}
            className="mt-2 w-full text-xs text-slate-300"
          />
          <Input value={beforeImages} onChange={(event) => setBeforeImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploadingBefore ? <p className="mt-2 text-xs text-slate-400">Uploading before images…</p> : null}
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-slate-400">After images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={async (event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length === 0) return;
              setUploadingAfter(true);
              try {
                const urls = [] as string[];
                for (const f of files) {
                  try {
                    const url = await uploadImageToCloudinary(f);
                    urls.push(url);
                  } catch (err) {
                    console.error('[ServiceCompletionUploader] After image upload failed:', err);
                  }
                }
                const existing = afterImages.split(",").map((s) => s.trim()).filter(Boolean);
                setAfterImages([...existing, ...urls].join(", "));
              } finally {
                setUploadingAfter(false);
              }
            }}
            className="mt-2 w-full text-xs text-slate-300"
          />
          <Input value={afterImages} onChange={(event) => setAfterImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploadingAfter ? <p className="mt-2 text-xs text-slate-400">Uploading after images…</p> : null}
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
            signature_name: signatureName || undefined,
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
