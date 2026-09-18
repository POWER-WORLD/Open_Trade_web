"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Truck } from "lucide-react";

import ApplicationReviewCard from "@/components/application/ApplicationReviewCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import UploadField from "@/components/application/UploadField";
import type { ApplicationDocumentDraft, DeliveryApplicationDraft } from "@/types/application";

interface DeliveryAgentApplicationFormProps {
  onSubmit: (draft: DeliveryApplicationDraft, documents: ApplicationDocumentDraft[]) => Promise<void>;
  onBack: () => void;
  initialDraft?: Partial<DeliveryApplicationDraft>;
  onDraftChange?: (draft: DeliveryApplicationDraft) => void;
}

const deliveryDefaults: DeliveryApplicationDraft = {
  fullName: "",
  phone: "",
  email: "",
  address_line_1: "",
  address: "",
  city: "",
  state: "",
  country: "",
  address_pin_code: "",
  pincode: "",
  emergencyContact: "",
  availability: "",
  previousDeliveryExperience: "",
  preferredDeliveryZones: "",
  languagePreferences: "",
  delivery_vehicle_type: "",
  delivery_vehicle_number: "",
};

export default function DeliveryAgentApplicationForm({ onSubmit, onBack, initialDraft, onDraftChange }: DeliveryAgentApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<DeliveryApplicationDraft>({ ...deliveryDefaults, ...initialDraft });
  const [profilePhoto, setProfilePhoto] = useState<File[]>([]);
  const [governmentId, setGovernmentId] = useState<File[]>([]);
  const [drivingLicense, setDrivingLicense] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const progress = useMemo(() => (currentStep / 3) * 100, [currentStep]);

  function updateField(key: keyof DeliveryApplicationDraft, value: string) {
    setForm((state) => {
      const next: DeliveryApplicationDraft = { ...state, [key]: value };
      if (key === 'delivery_vehicle_type') next.vehicleType = value;
      if (key === 'delivery_vehicle_number') next.vehicleNumber = value;
      if (key === 'vehicleType') next.delivery_vehicle_type = value;
      if (key === 'vehicleNumber') next.delivery_vehicle_number = value;
      if (key === 'address_pin_code') next.pincode = value;
      if (key === 'pincode') next.address_pin_code = value;
      if (key === 'address_line_1') next.address = value;
      if (key === 'address') next.address_line_1 = value;
      onDraftChange?.(next);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    console.log('[DeliveryAgentApplicationForm] handleSubmit called, currentStep:', currentStep);
    
    if (currentStep < 3) {
      console.log('[DeliveryAgentApplicationForm] Moving to next step');
      setCurrentStep((value) => value + 1);
      return;
    }

    console.log('[DeliveryAgentApplicationForm] Submitting application');
    setBusy(true);
    try {
      const documents = [
        { type: "profile_photo" as const, label: "Profile photo", files: profilePhoto },
        { type: "government_id" as const, label: "Government ID", files: governmentId },
        { type: "driving_license" as const, label: "Driving license", files: drivingLicense }
      ];
      console.log('[DeliveryAgentApplicationForm] Documents to upload:', documents.map(d => ({ ...d, files: d.files.length + ' files' })));
      await onSubmit(form, documents);
      console.log('[DeliveryAgentApplicationForm] onSubmit completed successfully');
    } catch (error) {
      console.error('[DeliveryAgentApplicationForm] onSubmit error:', error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/72 p-0 shadow-[0_24px_60px_rgba(2,6,23,0.28)]">
      <div className="border-b border-[color:var(--color-border)] bg-[linear-gradient(135deg,rgba(33,212,195,0.08),rgba(15,23,42,0.1))] px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Delivery agent application</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-100">Apply for logistics operations</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Complete your profile, upload the required documents, and submit for admin review.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs text-slate-400">
            <Truck className="h-4 w-4 text-[color:var(--color-brand)]" />
            3-step application
          </div>
        </div>
      </div>

      <div className="space-y-2 px-5 pt-5">
        <div className="h-2 overflow-hidden rounded-full bg-[color:var(--color-ops-800)]">
          <div className="h-full rounded-full bg-[color:var(--color-brand)] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Step {currentStep} of 3</p>
      </div>

      <form className="space-y-6 px-5 pb-5 pt-5" onSubmit={handleSubmit}>
        {currentStep === 1 ? (
          <section className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Full name</label>
              <Input value={form.fullName} onChange={(event) => updateField("fullName", event.target.value)} className="mt-2" required />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Phone number</label>
              <Input value={form.phone} onChange={(event) => updateField("phone", event.target.value)} className="mt-2" required />
            </div>
            <div>
              <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Email</label>
              <Input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} className="mt-2" required />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Address</label>
              <Input value={form.address} onChange={(event) => updateField("address", event.target.value)} className="mt-2" required />
            </div>
            <Input value={form.city} onChange={(event) => updateField("city", event.target.value)} placeholder="City" required />
            <Input value={form.state} onChange={(event) => updateField("state", event.target.value)} placeholder="State" required />
            <Input value={form.country} onChange={(event) => updateField("country", event.target.value)} placeholder="Country" required />
            <Input value={form.pincode} onChange={(event) => updateField("pincode", event.target.value)} placeholder="Pincode" required />
          </section>
        ) : null}

        {currentStep === 2 ? (
          <section className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Input value={form.delivery_vehicle_type || form.vehicleType || ""} onChange={(event) => updateField("delivery_vehicle_type", event.target.value)} placeholder="Vehicle type" required />
              <Input value={form.delivery_vehicle_number || form.vehicleNumber || ""} onChange={(event) => updateField("delivery_vehicle_number", event.target.value)} placeholder="Vehicle number" required />
              <Input value={form.emergencyContact} onChange={(event) => updateField("emergencyContact", event.target.value)} placeholder="Emergency contact" required />
              <Input value={form.previousDeliveryExperience} onChange={(event) => updateField("previousDeliveryExperience", event.target.value)} placeholder="Previous delivery experience" required />
              <Input value={form.preferredDeliveryZones} onChange={(event) => updateField("preferredDeliveryZones", event.target.value)} placeholder="Preferred delivery zones" required />
              <Input value={form.languagePreferences} onChange={(event) => updateField("languagePreferences", event.target.value)} placeholder="Language preferences" required />
              <div className="md:col-span-2">
                <Input value={form.availability} onChange={(event) => updateField("availability", event.target.value)} placeholder="Availability timing" required />
              </div>
            </div>

            <div className="grid gap-4">
              <UploadField label="Profile photo" description="PNG or JPG, portrait preferred." accept="image/*" files={profilePhoto} onChange={setProfilePhoto} />
              <UploadField label="Government ID" description="Upload a clear identity document." accept="image/*,application/pdf" files={governmentId} onChange={setGovernmentId} />
              <UploadField label="Driving license" description="Required for vehicle-based delivery roles." accept="image/*,application/pdf" files={drivingLicense} onChange={setDrivingLicense} />
            </div>
          </section>
        ) : null}

        {currentStep === 3 ? (
          <section className="space-y-4">
            <ApplicationReviewCard
              role="delivery-agent"
              draft={form}
              documents={[
                { type: "profile_photo" as const, label: "Profile photo", files: profilePhoto },
                { type: "government_id" as const, label: "Government ID", files: governmentId },
                { type: "driving_license" as const, label: "Driving license", files: drivingLicense }
              ]}
              title="Review your delivery agent application"
              description="Double-check the details below before you send the application for admin review."
            />
          </section>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-[color:var(--color-border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="flex gap-3">
            {currentStep > 1 ? (
              <Button type="button" variant="secondary" onClick={() => setCurrentStep((value) => value - 1)}>
                Previous
              </Button>
            ) : null}
            <Button type="submit" disabled={busy}>
              {currentStep === 3 ? "Submit application" : "Continue"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}