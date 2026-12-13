"use client";

import { useState } from "react";
import { Camera } from "lucide-react";

import type { DeliveryProof } from "@/types/delivery";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useCloudinaryBatchUpload } from "@/hooks/useCloudinaryBatchUpload";

interface DeliveryProofUploaderProps {
  proof: DeliveryProof;
  onSubmit: (payload: {
    delivery_proof_image_url?: string;
    photoUrl?: string;
    signature_name?: string;
    signatureName?: string;
    note?: string;
  }) => void;
  busy?: boolean;
}

export function DeliveryProofUploader({ proof, onSubmit, busy }: DeliveryProofUploaderProps) {
  const [photoUrl, setPhotoUrl] = useState(proof.delivery_proof_image_url ?? proof.photoUrl ?? "");
  const [fileName, setFileName] = useState("");
  const [signatureName, setSignatureName] = useState(proof.signatureName ?? "");
  const [note, setNote] = useState("");
  const { uploading, uploadError, uploadFiles } = useCloudinaryBatchUpload();

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Proof of delivery</p>
          <p className="mt-2 text-sm font-bold text-slate-900">Upload delivery evidence</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-900">
          <Camera className="h-4 w-4" />
        </div>
      </div>

      {uploadError ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {uploadError}
        </p>
      ) : null}

      <div className="space-y-3">
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Upload photo</label>
          <input
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setFileName(file.name);
              const urls = await uploadFiles([file]);
              if (urls[0]) {
                setPhotoUrl(urls[0]);
              }
            }}
            className="mt-2 w-full text-xs text-slate-700"
          />
          {fileName ? <p className="mt-2 text-xs text-slate-600">Selected: {fileName}</p> : null}
          {uploading ? <p className="mt-2 text-xs text-slate-600">Uploading to Cloudinary…</p> : null}
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Photo URL</label>
          <Input
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
            placeholder="https://cdn.openedtrade/proof.jpg"
            className="mt-2"
          />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Signature name</label>
          <Input
            value={signatureName}
            onChange={(event) => setSignatureName(event.target.value)}
            placeholder="Recipient name"
            className="mt-2"
          />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Notes</label>
          <Input value={note} onChange={(event) => setNote(event.target.value)} className="mt-2" />
        </div>
      </div>

      <Button
        size="sm"
        onClick={() =>
          onSubmit({
            delivery_proof_image_url: photoUrl || undefined,
            photoUrl: photoUrl || undefined,
            signature_name: signatureName || undefined,
            signatureName: signatureName || undefined,
            note: note || undefined,
          })
        }
        disabled={busy || uploading}
      >
        {busy || uploading ? "Uploading..." : "Submit proof"}
      </Button>
    </Card>
  );
}
