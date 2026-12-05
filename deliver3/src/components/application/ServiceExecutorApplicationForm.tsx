"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Store, AlertCircle } from "lucide-react";

import ApplicationReviewCard from "@/components/application/ApplicationReviewCard";
import ShopSelectionStep from "@/components/application/ShopSelectionStep";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import UploadField from "@/components/application/UploadField";
import { normalizeTaxonomyValues } from "@/lib/taxonomy";
import type { ApplicationDocumentDraft, ServiceExecutorApplicationDraft, ShopOption } from "@/types/application";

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
  shop_id: "",
  shop_name: "",
  seller_id: "",
  address_line_1: "",
  city: "",
  state: "",
  country: "",
  address_pin_code: "",
  emergencyContact: "",
  availability: "",
  skills: "",
  yearsOfExperience: "",
  certifications: "",
  categories: [],
  subcategories: [],
  preferredWorkingZones: "",
  previousCompanyDetails: "",
  portfolioNote: ""
};

const STEP_TITLES = [
  "Select Service Provider Store",
  "Personal & Contact Details",
  "Skills & Certifications",
  "Review & Submit"
];

export default function ServiceExecutorApplicationForm({
  onSubmit,
  onBack,
  initialDraft,
  onDraftChange
}: ServiceExecutorApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<ServiceExecutorApplicationDraft>({ ...serviceDefaults, ...initialDraft });
  const [categoriesInput, setCategoriesInput] = useState(() => (initialDraft?.categories ?? []).join(", "));
  const [subcategoriesInput, setSubcategoriesInput] = useState(() => (initialDraft?.subcategories ?? []).join(", "));
  const [profilePhoto, setProfilePhoto] = useState<File[]>([]);
  const [governmentId, setGovernmentId] = useState<File[]>([]);
  const [certifications, setCertifications] = useState<File[]>([]);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const progress = useMemo(() => (currentStep / 4) * 100, [currentStep]);

  function updateField(key: keyof ServiceExecutorApplicationDraft, value: string) {
    setValidationError(null);
    setForm((state) => {
      const next = { ...state, [key]: value };
      onDraftChange?.(next);
      return next;
    });
  }

  function updateTaxonomyField(key: "categories" | "subcategories", rawValue: string) {
    setValidationError(null);
    if (key === "categories") {
      setCategoriesInput(rawValue);
    } else {
      setSubcategoriesInput(rawValue);
    }

    const parsed = normalizeTaxonomyValues(rawValue);
    setForm((state) => {
      const next = { ...state, [key]: parsed };
      onDraftChange?.(next);
      return next;
    });
  }

  function handleSelectShop(shop: ShopOption) {
    setValidationError(null);
    setForm((state) => {
      const next: ServiceExecutorApplicationDraft = {
        ...state,
        shop_id: shop.shop_id,
        shop_name: shop.shop_name,
        seller_id: shop.seller_id,
      };
      onDraftChange?.(next);
      return next;
    });
  }

  function handleClearShop() {
    setForm((state) => {
      const next: ServiceExecutorApplicationDraft = {
        ...state,
        shop_id: "",
        shop_name: "",
        seller_id: "",
      };
      onDraftChange?.(next);
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);

    // Step 1 validation: Must select a shop
    if (currentStep === 1) {
      if (!form.shop_id.trim()) {
        setValidationError("Please select a service provider or hybrid store to apply to before continuing.");
        return;
      }
      setCurrentStep(2);
      return;
    }

    // Step 2 validation: Personal info
    if (currentStep === 2) {
      if (!form.fullName.trim() || !form.phone.trim() || !form.email.trim()) {
        setValidationError("Please fill in your full name, phone number, and email address.");
        return;
      }
      setCurrentStep(3);
      return;
    }

    // Step 3 validation: Skills & Experience
    if (currentStep === 3) {
      if (!form.skills.trim() || form.categories.length === 0) {
        setValidationError("Please specify your professional skills and at least one category.");
        return;
      }
      setCurrentStep(4);
      return;
    }

    // Step 4: Submission
    setBusy(true);
    try {
      await onSubmit(form, [
        { type: "profile_photo", label: "Profile photo", files: profilePhoto },
        { type: "government_id", label: "Government ID", files: governmentId },
        { type: "certification", label: "Certifications", files: certifications },
        { type: "portfolio", label: "Portfolio images", files: portfolio }
      ]);
    } catch (error) {
      console.error("[ServiceExecutorApplicationForm] Application submission failed:", error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden border border-slate-200 bg-white p-0 shadow-sm rounded-3xl">
      {/* Modern Stepper Header */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Step {currentStep} of 4
              </span>
            </div>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {STEP_TITLES[currentStep - 1]}
            </h3>
          </div>

          <div className="text-right text-xs font-semibold text-slate-500">
            {Math.round(progress)}% Completed
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="hidden sm:flex justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {STEP_TITLES.map((title, idx) => (
              <span
                key={title}
                className={idx + 1 === currentStep ? "text-slate-900 font-extrabold" : idx + 1 < currentStep ? "text-slate-600" : ""}
              >
                {idx + 1}. {title}
              </span>
            ))}
          </div>
        </div>
      </div>

      <form className="space-y-6 px-6 py-6 sm:px-8" onSubmit={handleSubmit}>
        {/* Sticky Selected Store Banner */}
        {currentStep > 1 && form.shop_id ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900 bg-slate-900 px-5 py-3 text-xs text-white shadow-sm">
            <div className="flex items-center gap-2.5">
              <Store className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="font-medium text-slate-300">Applying exclusively to:</span>
              <span className="font-bold text-white text-sm">{form.shop_name || form.shop_id}</span>
              <span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-700">
                {form.shop_id}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="text-xs font-bold text-slate-200 hover:text-white underline underline-offset-4"
            >
              Change Store
            </button>
          </div>
        ) : null}

        {/* Validation Alert */}
        {validationError ? (
          <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{validationError}</span>
          </div>
        ) : null}

        {/* STEP 1: Select Service Store & Hub */}
        {currentStep === 1 ? (
          <ShopSelectionStep
            role="service-executor"
            selectedShopId={form.shop_id}
            selectedShopName={form.shop_name}
            onSelectShop={handleSelectShop}
            onClearShop={handleClearShop}
            onContinue={() => {
              if (!form.shop_id.trim()) {
                setValidationError("Please click on a service provider card to select it before continuing.");
                return;
              }
              setValidationError(null);
              setCurrentStep(2);
            }}
          />
        ) : null}

        {/* STEP 2: Personal & Contact Details */}
        {currentStep === 2 ? (
          <section className="space-y-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Personal & Contact Details</h4>
              <p className="text-xs text-slate-500">Provide your official identity details for employee verification.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Legal Name *</label>
                <Input
                  value={form.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Priya Sharma"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Mobile Phone Number *</label>
                <Input
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. +91 9876543210"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address *</label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  className="mt-1.5"
                  placeholder="name@example.com"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Residential Address *</label>
                <Input
                  value={form.address_line_1}
                  onChange={(event) => updateField("address_line_1", event.target.value)}
                  className="mt-1.5"
                  placeholder="House / Flat No., Street, Locality"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">City *</label>
                <Input
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  className="mt-1.5"
                  placeholder="City"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">State *</label>
                <Input
                  value={form.state}
                  onChange={(event) => updateField("state", event.target.value)}
                  className="mt-1.5"
                  placeholder="State"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Country *</label>
                <Input
                  value={form.country}
                  onChange={(event) => updateField("country", event.target.value)}
                  className="mt-1.5"
                  placeholder="Country"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Pincode *</label>
                <Input
                  value={form.address_pin_code}
                  onChange={(event) => updateField("address_pin_code", event.target.value)}
                  className="mt-1.5"
                  placeholder="Pincode"
                  required
                />
              </div>
            </div>
          </section>
        ) : null}

        {/* STEP 3: Professional Skills, Experience & Documents */}
        {currentStep === 3 ? (
          <section className="space-y-6">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Technical Skills & Field Qualifications</h4>
              <p className="text-xs text-slate-500">Service domains, certifications, previous experience, and document proofs.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills / Trade Expertise *</label>
                <Input
                  value={form.skills}
                  onChange={(event) => updateField("skills", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Electrical Repair, Plumbing, HVAC Maintenance"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Years of Experience *</label>
                <Input
                  value={form.yearsOfExperience}
                  onChange={(event) => updateField("yearsOfExperience", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. 4 years"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories *</label>
                <Input
                  value={categoriesInput}
                  onChange={(event) => updateTaxonomyField("categories", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Home Appliance, Installation, Electrical"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Subcategories</label>
                <Input
                  value={subcategoriesInput}
                  onChange={(event) => updateTaxonomyField("subcategories", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. AC Servicing, Circuit Diagnostics, Wiring"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Working Zones *</label>
                <Input
                  value={form.preferredWorkingZones}
                  onChange={(event) => updateField("preferredWorkingZones", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. South Metro, Tech Park Corridor"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Emergency Contact Phone *</label>
                <Input
                  value={form.emergencyContact}
                  onChange={(event) => updateField("emergencyContact", event.target.value)}
                  className="mt-1.5"
                  placeholder="Emergency contact number"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Previous Company Details *</label>
                <Input
                  value={form.previousCompanyDetails}
                  onChange={(event) => updateField("previousCompanyDetails", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Urban Company partner / Independent"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Availability Schedule *</label>
                <Input
                  value={form.availability}
                  onChange={(event) => updateField("availability", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Monday to Saturday (8 AM - 7 PM)"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Professional Certifications</label>
                <Input
                  value={form.certifications}
                  onChange={(event) => updateField("certifications", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. ITI Electrician Certificate, Certified HVAC Tech"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h5 className="text-sm font-bold text-slate-900">Upload Verification & Trade Documents</h5>
              <div className="grid gap-4">
                <UploadField
                  label="Profile photo"
                  description="Clear front-facing portrait photo (PNG or JPG)."
                  accept="image/*"
                  files={profilePhoto}
                  onChange={setProfilePhoto}
                />
                <UploadField
                  label="Government Identity Card (Aadhaar / Voter ID / Passport)"
                  description="Upload identity proof documents."
                  accept="image/*,application/pdf"
                  files={governmentId}
                  onChange={setGovernmentId}
                />
                <UploadField
                  label="Trade Certification / License Document"
                  description="Attach qualification, trade license, or training certificates."
                  accept="image/*,application/pdf"
                  files={certifications}
                  onChange={setCertifications}
                />
                <UploadField
                  label="Portfolio / Work Evidence Images"
                  description="Share photos of previous installations or service work completed."
                  accept="image/*"
                  multiple
                  files={portfolio}
                  onChange={setPortfolio}
                />
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Portfolio / Work Experience Summary Note</label>
                  <Input
                    value={form.portfolioNote}
                    onChange={(event) => updateField("portfolioNote", event.target.value)}
                    className="mt-1.5"
                    placeholder="Short summary highlighting key service achievements or projects"
                  />
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* STEP 4: Final Self-Review & Confidential Submission */}
        {currentStep === 4 ? (
          <section className="space-y-4">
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
              description={`Confirm your trade qualifications and documents. Your application will be sent directly to ${form.shop_name || form.shop_id}.`}
            />
          </section>
        ) : null}

        {/* Navigation Buttons */}
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="outline" onClick={currentStep === 1 ? onBack : () => setCurrentStep((v) => v - 1)}>
            <ArrowLeft className="h-4 w-4" />
            {currentStep === 1 ? "Exit Onboarding" : "Previous Step"}
          </Button>

          <div className="flex gap-3">
            {currentStep < 4 ? (
              <Button type="submit">
                Continue to Step {currentStep + 1}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={busy} className="bg-slate-900 hover:bg-black text-white px-8 py-3 text-sm font-bold shadow-lg">
                {busy ? "Submitting Application..." : "Submit Confidential Application"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </Card>
  );
}