'use client';

import React, { useState } from 'react';
import { FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { CLOUDINARY_FOLDERS, uploadFileDirectToCloudinary } from '@/services/cloudinary';
import type { ApplicationUploadItem, DeliveryApplication, ServiceApplication } from '@/services/workforceService';

/**
 * Resolves a single authoritative trust score so queue cards and dossier headers never diverge.
 */
export function resolveAuthoritativeTrustScore(
  application: DeliveryApplication | ServiceApplication,
  role: 'delivery-agent' | 'service-executor'
): number {
  const serverScore = application.trust_score ?? application.trustScore;
  if (typeof serverScore === 'number' && Number.isFinite(serverScore)) {
    return Math.max(0, Math.min(100, Math.round(serverScore)));
  }

  const draft = (application.draft as Record<string, unknown>) || {};
  const phone = application.phone || application.delivery_phone_number || (application as ServiceApplication).provider_phone_number || '';
  const email = application.email || application.delivery_email || (application as ServiceApplication).provider_email || '';
  const uploads = Array.isArray(application.uploads) ? application.uploads : [];

  let score = 30;
  if (phone.trim().length >= 10) score += 15;
  if (email.includes('@')) score += 10;
  if (uploads.length >= 2) score += 20;
  else if (uploads.length === 1) score += 10;

  if (role === 'delivery-agent') {
    const dApp = application as DeliveryApplication;
    if (dApp.delivery_vehicle_number || dApp.vehicleNumber || draft.delivery_vehicle_number) score += 15;
  } else {
    const sApp = application as ServiceApplication;
    if (sApp.skills || draft.skills || (Array.isArray(sApp.categories) && sApp.categories.length > 0)) score += 15;
  }

  if (application.city && (application.address_pin_code || application.pincode)) score += 10;
  return Math.min(score, 100);
}

export interface DocumentSlotConfig {
  type: ApplicationUploadItem['type'];
  label: string;
  required?: boolean;
  accept?: string;
}

interface WorkforceDocumentUploadsFieldProps {
  slots: DocumentSlotConfig[];
  uploads: ApplicationUploadItem[];
  onChange: (nextUploads: ApplicationUploadItem[]) => void;
  disabled?: boolean;
}

/**
 * Reusable Cloudinary document uploader for Seller1 manual worker onboarding modals.
 */
export const WorkforceDocumentUploadsField: React.FC<WorkforceDocumentUploadsFieldProps> = ({
  slots,
  uploads,
  onChange,
  disabled = false,
}) => {
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  const handleFileSelect = async (slot: DocumentSlotConfig, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingSlot(slot.type);
    try {
      const uploaded = await uploadFileDirectToCloudinary({
        file,
        folder: CLOUDINARY_FOLDERS.DELIVERY_DOCUMENTS,
        resourceType: 'auto',
      });

      const nextItem: ApplicationUploadItem = {
        type: slot.type,
        label: slot.label,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        url: uploaded.secure_url || uploaded.secureUrl,
        publicId: uploaded.public_id || uploaded.publicId || null,
        uploadedAt: new Date().toISOString(),
      };

      const filtered = uploads.filter((u) => u.type !== slot.type);
      onChange([...filtered, nextItem]);
      toast.success(`${slot.label} uploaded`);
    } catch (err: any) {
      toast.error(err?.message || `Failed to upload ${slot.label}`);
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleRemove = (slotType: ApplicationUploadItem['type']) => {
    onChange(uploads.filter((u) => u.type !== slotType));
  };

  return (
    <div className="space-y-2.5 pt-2 border-t border-border">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground">
          Supporting Verification Documents (Cloudinary)
        </span>
        <span className="text-[11px] text-muted-foreground">
          {uploads.length}/{slots.length} uploaded
        </span>
      </div>
      <div className="grid gap-2">
        {slots.map((slot) => {
          const existing = uploads.find((u) => u.type === slot.type);
          const isBusy = uploadingSlot === slot.type;
          return (
            <div
              key={slot.type}
              className="flex items-center justify-between gap-3 rounded-xl border border-input bg-muted/20 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {slot.label} {slot.required ? '*' : ''}
                  </p>
                  {existing ? (
                    <p className="text-[11px] text-emerald-700 truncate">{existing.fileName}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">PNG, JPG, or PDF</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {existing && (
                  <button
                    type="button"
                    disabled={disabled || isBusy}
                    onClick={() => handleRemove(slot.type)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    aria-label={`Remove ${slot.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-input bg-background hover:bg-muted cursor-pointer font-semibold text-foreground">
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{isBusy ? 'Uploading...' : existing ? 'Replace' : 'Upload'}</span>
                  <input
                    type="file"
                    accept={slot.accept || 'image/*,application/pdf'}
                    disabled={disabled || Boolean(uploadingSlot)}
                    onChange={(e) => void handleFileSelect(slot, e)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

