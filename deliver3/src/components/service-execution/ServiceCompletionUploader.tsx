"use client";

import { useState } from "react";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ServiceCompletionProof, ServiceCompletionPayload } from "@/types/serviceExecution";
import { useCloudinaryBatchUpload } from "@/hooks/useCloudinaryBatchUpload";

interface ServiceCompletionUploaderProps {
  proof: ServiceCompletionProof;
  busy?: boolean;
  onSubmit: (payload: ServiceCompletionPayload) => void;
}

export function ServiceCompletionUploader({ proof, busy, onSubmit }: ServiceCompletionUploaderProps) {
  const [beforeImages, setBeforeImages] = useState(proof.beforeImages.join(", "));
  const [afterImages, setAfterImages] = useState(proof.afterImages.join(", "));
  const [signatureName, setSignatureName] = useState(proof.signatureName ?? "");
  const [note, setNote] = useState(proof.note ?? "");
  const [uploadingTarget, setUploadingTarget] = useState<"before" | "after" | null>(null);
  const { uploading, uploadError, uploadFiles } = useCloudinaryBatchUpload();

  async function handleBatchUpload(
    files: File[],
    target: "before" | "after",
    appendUrls: (urls: string[]) => void
  ) {
    if (files.length === 0) return;
    setUploadingTarget(target);
    try {
      const urls = await uploadFiles(files);
      if (urls.length > 0) {
        appendUrls(urls);
      }
    } finally {
      setUploadingTarget(null);
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Completion proof</h3>
        <p className="mt-1 text-xs text-slate-600">Upload before & after service evidence and customer signature.</p>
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
              void handleBatchUpload(files, "before", (urls) => {
                setBeforeImages((prev) => {
                  const existing = prev.split(",").map((s) => s.trim()).filter(Boolean);
                  return [...existing, ...urls].join(", ");
                });
              });
            }}
            className="mt-2 w-full text-xs text-slate-700"
          />
          <Input value={beforeImages} onChange={(event) => setBeforeImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploading && uploadingTarget === "before" ? <p className="mt-2 text-xs text-slate-500">Uploading before images…</p> : null}
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">After images</label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              void handleBatchUpload(files, "after", (urls) => {
                setAfterImages((prev) => {
                  const existing = prev.split(",").map((s) => s.trim()).filter(Boolean);
                  return [...existing, ...urls].join(", ");
                });
              });
            }}
            className="mt-2 w-full text-xs text-slate-700"
          />
          <Input value={afterImages} onChange={(event) => setAfterImages(event.target.value)} className="mt-2" placeholder="image url, image url" />
          {uploading && uploadingTarget === "after" ? <p className="mt-2 text-xs text-slate-500">Uploading after images…</p> : null}
        </div>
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
        disabled={busy || uploading}
        onClick={() =>
          onSubmit({
            beforeImages: beforeImages.split(",").map((item) => item.trim()).filter(Boolean),
            afterImages: afterImages.split(",").map((item) => item.trim()).filter(Boolean),
            signature_name: signatureName || undefined,
            signatureName: signatureName || undefined,
            note: note || undefined
          })
        }
      >
        {busy ? "Saving proof..." : uploading ? "Uploading images..." : "Submit completion proof"}
      </Button>
    </Card>
  );
}
