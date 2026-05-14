"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Wrench } from "lucide-react";

import ApplicationReviewCard from "@/components/application/ApplicationReviewCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import UploadField from "@/components/application/UploadField";
import type { ApplicationDocumentDraft, ServiceExecutorApplicationDraft } from "@/types/application";

interface ServiceExecutorApplicationFormProps {
  onSubmit: (draft: ServiceExecutorApplicationDraft, documents: ApplicationDocumentDraft[]) => Promise<void>;
  onBack: () => void;
  initialDraft?: Partial<ServiceExecutorApplicationDraft>;
  onDraftChange?: (draft: ServiceExecutorApplicationDraft) => void;
}

const serviceDefaults: ServiceExecutorApplicationDraft = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  country: "",
  pincode: "",
  emergencyContact: "",
  availability: "",
  skills: "",
  yearsOfExperience: "",
  certifications: "",
  serviceCategories: "",
  preferredWorkingZones: "",
  previousCompanyDetails: "",
  portfolioNote: ""
};

export default function ServiceExecutorApplicationForm({ onSubmit, onBack, initialDraft, onDraftChange }: ServiceExecutorApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<ServiceExecutorApplicationDraft>({ ...serviceDefaults, ...initialDraft });
  const [profilePhoto, setProfilePhoto] = useState<File[]>([]);
  const [governmentId, setGovernmentId] = useState<File[]>([]);
  const [certifications, setCertifications] = useState<File[]>([]);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const progress = useMemo(() => (currentStep / 3) * 100, [currentStep]);

  function updateField(key: keyof ServiceExecutorApplicationDraft, value: string) {
    setForm((state) => {
      const next = { ...state, [key]: value };
      onDraftChange?.(next);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (currentStep < 3) {
      setCurrentStep((value) => value + 1);
      return;
    }

    setBusy(true);
    try {
      await onSubmit(form, [
        { type: "profile_photo", label: "Profile photo", files: profilePhoto },
        { type: "government_id", label: "Government ID", files: governmentId },
        { type: "certification", label: "Certifications", files: certifications },
        { type: "portfolio", label: "Portfolio images", files: portfolio }
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/72 p-0 shadow-[0_24px_60px_rgba(2,6,23,0.28)]">
      <div className="border-b border-[color:var(--color-border)] bg-[linear-gradient(135deg,rgba(245,158,11,0.08),rgba(15,23,42,0.1))] px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Service executor application</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-100">Apply for field service operations</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Complete your profile, upload the required documents, and submit for admin review.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs text-slate-400">
            <Wrench className="h-4 w-4 text-[color:var(--color-brand)]" />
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
            <Input value={form.phone} onChange={(event) => updateField("phone", event.target.value)} placeholder="Phone number" required />
            <Input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} placeholder="Email" required />
            <div className="md:col-span-2">
              <Input value={form.address} onChange={(event) => updateField("address", event.target.value)} placeholder="Address" required />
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
              <Input value={form.skills} onChange={(event) => updateField("skills", event.target.value)} placeholder="Skills / services" required />
              <Input value={form.yearsOfExperience} onChange={(event) => updateField("yearsOfExperience", event.target.value)} placeholder="Years of experience" required />
              <Input value={form.serviceCategories} onChange={(event) => updateField("serviceCategories", event.target.value)} placeholder="Service categories" required />
              <Input value={form.preferredWorkingZones} onChange={(event) => updateField("preferredWorkingZones", event.target.value)} placeholder="Preferred working zones" required />
              <Input value={form.emergencyContact} onChange={(event) => updateField("emergencyContact", event.target.value)} placeholder="Emergency contact" required />
              <Input value={form.previousCompanyDetails} onChange={(event) => updateField("previousCompanyDetails", event.target.value)} placeholder="Previous company / work details" required />
              <div className="md:col-span-2">
                <Input value={form.availability} onChange={(event) => updateField("availability", event.target.value)} placeholder="Availability schedule" required />
              </div>
            </div>

            <div className="grid gap-4">
              <UploadField label="Profile photo" description="PNG or JPG, portrait preferred." accept="image/*" files={profilePhoto} onChange={setProfilePhoto} />
              <UploadField label="Government ID" description="Upload a clear identity document." accept="image/*,application/pdf" files={governmentId} onChange={setGovernmentId} />
              <UploadField label="Certifications" description="Attach qualification and compliance certificates." accept="image/*,application/pdf" files={certifications} onChange={setCertifications} />
            </div>
          </section>
        ) : null}

        {currentStep === 3 ? (
          <section className="space-y-4">
            <div className="grid gap-4">
              <UploadField label="Portfolio / work images" description="Share examples of previous work or service outcomes." accept="image/*" multiple files={portfolio} onChange={setPortfolio} />
              <div>
                <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Portfolio note</label>
                <Input
                  value={form.portfolioNote}
                  onChange={(event) => updateField("portfolioNote", event.target.value)}
                  className="mt-2"
                  placeholder="Short note about your portfolio or case studies"
                  required
                />
              </div>
              <ApplicationReviewCard
                role="service-executor"
                draft={form}
                documents={[
                  { type: "profile_photo", label: "Profile photo", files: profilePhoto },
                  { type: "government_id", label: "Government ID", files: governmentId },
                  { type: "certification", label: "Certifications", files: certifications },
                  { type: "portfolio", label: "Portfolio images", files: portfolio }
                ]}
                title="Review your service executor application"
                description="Confirm your profile, work history, and portfolio before the application is sent for admin review."
              />
            </div>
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