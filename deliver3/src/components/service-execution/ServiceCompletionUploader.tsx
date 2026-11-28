"use client";

import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ServiceCompletionProof, ServiceCompletionPayload } from "@/types/serviceExecution";
import { uploadFileToCloudinary } from "@/services/cloudinary";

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
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      uploadControllerRef.current?.abort();
    };
  }, []);

  async function handleBatchUpload(
    files: File[],
    setBusyFlag: (val: boolean) => void,
    appendUrls: (urls: string[]) => void
  ) {
    if (files.length === 0) return;
    setUploadError(null);
    setBusyFlag(true);

    const controller = new AbortController();
    uploadControllerRef.current = controller;

    try {
      const results = await Promise.allSettled(
        files.map((file) =>
          uploadFileToCloudinary({
            file,
            resourceType: "image",
            signal: controller.signal,
          })
        )
      );

      if (controller.signal.aborted) return;

      const uploadedUrls: string[] = [];
      let failedCount = 0;

      for (const result of results) {
        if (result.status === "fulfilled") {
          uploadedUrls.push(result.value.secure_url);
        } else {
          failedCount += 1;
        }
      }

      if (uploadedUrls.length > 0) {
        appendUrls(uploadedUrls);
      }
      if (failedCount > 0) {
        setUploadError(`${failedCount} image upload(s) failed. Please retry.`);
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusyFlag(false);
      }
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Completion proof</h3>
        <p className="mt-1 text-xs text-slate-600">Upload evidence, confirm OTP, and prepare a digital signature placeholder.</p>
      </div>

      {uploadError ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {uploadError}
        </p>
      ) : null}

      <div className="grid gap-3">
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Before images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              void handleBatchUpload(files, setUploadingBefore, (urls) => {
                setBeforeImages((prev) => {
                  const existing = prev.split(",").map((s) => s.trim()).filter(Boolean);
                  return [...existing, ...urls].join(", ");
                });
              });
            }}
            className="mt-2 w-full text-xs text-slate-700"
          />
          <Input value={beforeImages} onChange={(event) => setBeforeImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploadingBefore ? <p className="mt-2 text-xs text-slate-500">Uploading before images…</p> : null}
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">After images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              void handleBatchUpload(files, setUploadingAfter, (urls) => {
                setAfterImages((prev) => {
                  const existing = prev.split(",").map((s) => s.trim()).filter(Boolean);
                  return [...existing, ...urls].join(", ");
                });
              });
            }}
            className="mt-2 w-full text-xs text-slate-700"
          />
          <Input value={afterImages} onChange={(event) => setAfterImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploadingAfter ? <p className="mt-2 text-xs text-slate-500">Uploading after images…</p> : null}
        </div>
        {proof.otpRequired ? (
          <div>
            <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Customer OTP</label>
            <Input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2" placeholder="Enter OTP" />
          </div>
        ) : null}
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Signature placeholder</label>
          <Input value={signatureName} onChange={(event) => setSignatureName(event.target.value)} className="mt-2" placeholder="Customer name for signature" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Service note</label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} className="mt-2" placeholder="Summary of completion" />
        </div>
      </div>

      <Button
        className="w-full"
        disabled={busy || uploadingBefore || uploadingAfter}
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
        {busy ? "Saving proof..." : uploadingBefore || uploadingAfter ? "Uploading images..." : "Submit completion proof"}
      </Button>
    </Card>
  );
}
