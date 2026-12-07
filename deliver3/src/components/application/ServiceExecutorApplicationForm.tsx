"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const onDraftChangeRef = useRef(onDraftChange);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    onDraftChangeRef.current = onDraftChange;
  }, [onDraftChange]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    onDraftChangeRef.current?.(form);
  }, [form]);

  const progress = useMemo(() => (currentStep / 4) * 100, [currentStep]);

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function updateField(key: keyof ServiceExecutorApplicationDraft, value: string) {
    setValidationError(null);
    clearFieldError(key);
    setForm((state) => ({ ...state, [key]: value }));
  }

  function updateTaxonomyField(key: "categories" | "subcategories", rawValue: string) {
    setValidationError(null);
    clearFieldError(key);
    if (key === "categories") {
      setCategoriesInput(rawValue);
    } else {
      setSubcategoriesInput(rawValue);
    }

    const parsed = normalizeTaxonomyValues(rawValue);
    setForm((state) => ({ ...state, [key]: parsed }));
  }

  function handleSelectShop(shop: ShopOption) {
    setValidationError(null);
    setForm((state) => ({
      ...state,
      shop_id: shop.shop_id,
      shop_name: shop.shop_name,
      seller_id: shop.seller_id,
    }));
  }

  function handleClearShop() {
    setForm((state) => ({
      ...state,
      shop_id: "",
      shop_name: "",
      seller_id: "",
    }));
  }

  function focusFirstInvalidField(errors: Record<string, string>) {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey || typeof document === "undefined") return;
    const el = document.getElementById(`executor-field-${firstKey}`);
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setFieldErrors({});

    // Step 1 validation: Must select a shop
    if (currentStep === 1) {
      if (!form.shop_id.trim()) {
        setValidationError("Please select a service provider or hybrid store to apply to before continuing.");
        return;
      }
      setCurrentStep(2);
      return;
    }

    // Step 2 validation: Personal & Contact Details
    if (currentStep === 2) {
      const errors: Record<string, string> = {};
      if (!form.fullName.trim()) errors.fullName = "Full legal name is required.";
      if (!form.phone.trim()) errors.phone = "Mobile phone number is required.";
      if (!form.email.trim()) {
        errors.email = "Email address is required.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        errors.email = "Enter a valid email address.";
      }
      if (!form.address_line_1.trim()) errors.address_line_1 = "Residential address is required.";
      if (!form.city.trim()) errors.city = "City is required.";
      if (!form.state.trim()) errors.state = "State is required.";
      if (!form.country.trim()) errors.country = "Country is required.";
      if (!form.address_pin_code.trim()) errors.address_pin_code = "Pincode is required.";

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setValidationError(`Please complete required personal details: ${Object.values(errors)[0]}`);
        focusFirstInvalidField(errors);
        return;
      }
      setCurrentStep(3);
      return;
    }

    // Step 3 validation: Skills & Experience
    if (currentStep === 3) {
      const errors: Record<string, string> = {};
      if (!form.skills.trim()) errors.skills = "Primary trade skills are required.";
      if (!form.yearsOfExperience.trim()) errors.yearsOfExperience = "Years of experience is required.";
      if (form.categories.length === 0) errors.categories = "At least one service category is required.";
      if (!form.preferredWorkingZones.trim()) errors.preferredWorkingZones = "Preferred working zones are required.";
      if (!form.emergencyContact.trim()) errors.emergencyContact = "Emergency contact phone is required.";
      if (!form.previousCompanyDetails.trim()) errors.previousCompanyDetails = "Previous company details are required.";
      if (!form.availability.trim()) errors.availability = "Availability schedule is required.";

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setValidationError(`Please complete required skill & qualification fields: ${Object.values(errors)[0]}`);
        focusFirstInvalidField(errors);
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

      <form className="space-y-6 px-6 py-6 sm:px-8" onSubmit={handleSubmit} noValidate>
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
          <div role="alert" aria-live="assertive" className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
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
                <label htmlFor="executor-field-fullName" className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Legal Name *</label>
                <Input
                  id="executor-field-fullName"
                  value={form.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  className={fieldErrors.fullName ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Priya Sharma"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? "executor-err-fullName" : undefined}
                  required
                />
                {fieldErrors.fullName && (
                  <p id="executor-err-fullName" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.fullName}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-phone" className="text-xs font-bold uppercase tracking-wider text-slate-500">Mobile Phone Number *</label>
                <Input
                  id="executor-field-phone"
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  className={fieldErrors.phone ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. +91 9876543210"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "executor-err-phone" : undefined}
                  required
                />
                {fieldErrors.phone && (
                  <p id="executor-err-phone" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.phone}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-email" className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address *</label>
                <Input
                  id="executor-field-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  className={fieldErrors.email ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="name@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "executor-err-email" : undefined}
                  required
                />
                {fieldErrors.email && (
                  <p id="executor-err-email" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.email}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="executor-field-address_line_1" className="text-xs font-bold uppercase tracking-wider text-slate-500">Residential Address *</label>
                <Input
                  id="executor-field-address_line_1"
                  value={form.address_line_1}
                  onChange={(event) => updateField("address_line_1", event.target.value)}
                  className={fieldErrors.address_line_1 ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="House / Flat No., Street, Locality"
                  aria-invalid={Boolean(fieldErrors.address_line_1)}
                  aria-describedby={fieldErrors.address_line_1 ? "executor-err-address_line_1" : undefined}
                  required
                />
                {fieldErrors.address_line_1 && (
                  <p id="executor-err-address_line_1" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.address_line_1}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-city" className="text-xs font-bold uppercase tracking-wider text-slate-500">City *</label>
                <Input
                  id="executor-field-city"
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  className={fieldErrors.city ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="City"
                  aria-invalid={Boolean(fieldErrors.city)}
                  aria-describedby={fieldErrors.city ? "executor-err-city" : undefined}
                  required
                />
                {fieldErrors.city && (
                  <p id="executor-err-city" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.city}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-state" className="text-xs font-bold uppercase tracking-wider text-slate-500">State *</label>
                <Input
                  id="executor-field-state"
                  value={form.state}
                  onChange={(event) => updateField("state", event.target.value)}
                  className={fieldErrors.state ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="State"
                  aria-invalid={Boolean(fieldErrors.state)}
                  aria-describedby={fieldErrors.state ? "executor-err-state" : undefined}
                  required
                />
                {fieldErrors.state && (
                  <p id="executor-err-state" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.state}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-country" className="text-xs font-bold uppercase tracking-wider text-slate-500">Country *</label>
                <Input
                  id="executor-field-country"
                  value={form.country}
                  onChange={(event) => updateField("country", event.target.value)}
                  className={fieldErrors.country ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Country"
                  aria-invalid={Boolean(fieldErrors.country)}
                  aria-describedby={fieldErrors.country ? "executor-err-country" : undefined}
                  required
                />
                {fieldErrors.country && (
                  <p id="executor-err-country" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.country}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-address_pin_code" className="text-xs font-bold uppercase tracking-wider text-slate-500">Pincode *</label>
                <Input
                  id="executor-field-address_pin_code"
                  value={form.address_pin_code}
                  onChange={(event) => updateField("address_pin_code", event.target.value)}
                  className={fieldErrors.address_pin_code ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Pincode"
                  aria-invalid={Boolean(fieldErrors.address_pin_code)}
                  aria-describedby={fieldErrors.address_pin_code ? "executor-err-address_pin_code" : undefined}
                  required
                />
                {fieldErrors.address_pin_code && (
                  <p id="executor-err-address_pin_code" role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.address_pin_code}</p>
                )}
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
                <label htmlFor="executor-field-skills" className="text-xs font-bold uppercase tracking-wider text-slate-500">Skills / Trade Expertise *</label>
                <Input
                  id="executor-field-skills"
                  value={form.skills}
                  onChange={(event) => updateField("skills", event.target.value)}
                  className={fieldErrors.skills ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Electrical Repair, Plumbing, HVAC Maintenance"
                  aria-invalid={Boolean(fieldErrors.skills)}
                  required
                />
                {fieldErrors.skills && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.skills}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-yearsOfExperience" className="text-xs font-bold uppercase tracking-wider text-slate-500">Years of Experience *</label>
                <Input
                  id="executor-field-yearsOfExperience"
                  value={form.yearsOfExperience}
                  onChange={(event) => updateField("yearsOfExperience", event.target.value)}
                  className={fieldErrors.yearsOfExperience ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. 4 years"
                  aria-invalid={Boolean(fieldErrors.yearsOfExperience)}
                  required
                />
                {fieldErrors.yearsOfExperience && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.yearsOfExperience}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-categories" className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories *</label>
                <Input
                  id="executor-field-categories"
                  value={categoriesInput}
                  onChange={(event) => updateTaxonomyField("categories", event.target.value)}
                  className={fieldErrors.categories ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Home Appliance, Installation, Electrical"
                  aria-invalid={Boolean(fieldErrors.categories)}
                  required
                />
                {fieldErrors.categories && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.categories}</p>
                )}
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
                <label htmlFor="executor-field-preferredWorkingZones" className="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Working Zones *</label>
                <Input
                  id="executor-field-preferredWorkingZones"
                  value={form.preferredWorkingZones}
                  onChange={(event) => updateField("preferredWorkingZones", event.target.value)}
                  className={fieldErrors.preferredWorkingZones ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. South Metro, Tech Park Corridor"
                  aria-invalid={Boolean(fieldErrors.preferredWorkingZones)}
                  required
                />
                {fieldErrors.preferredWorkingZones && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.preferredWorkingZones}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-emergencyContact" className="text-xs font-bold uppercase tracking-wider text-slate-500">Emergency Contact Phone *</label>
                <Input
                  id="executor-field-emergencyContact"
                  value={form.emergencyContact}
                  onChange={(event) => updateField("emergencyContact", event.target.value)}
                  className={fieldErrors.emergencyContact ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Emergency contact number"
                  aria-invalid={Boolean(fieldErrors.emergencyContact)}
                  required
                />
                {fieldErrors.emergencyContact && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.emergencyContact}</p>
                )}
              </div>
              <div>
                <label htmlFor="executor-field-previousCompanyDetails" className="text-xs font-bold uppercase tracking-wider text-slate-500">Previous Company Details *</label>
                <Input
                  id="executor-field-previousCompanyDetails"
                  value={form.previousCompanyDetails}
                  onChange={(event) => updateField("previousCompanyDetails", event.target.value)}
                  className={fieldErrors.previousCompanyDetails ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Urban Company partner / Independent"
                  aria-invalid={Boolean(fieldErrors.previousCompanyDetails)}
                  required
                />
                {fieldErrors.previousCompanyDetails && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.previousCompanyDetails}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="executor-field-availability" className="text-xs font-bold uppercase tracking-wider text-slate-500">Availability Schedule *</label>
                <Input
                  id="executor-field-availability"
                  value={form.availability}
                  onChange={(event) => updateField("availability", event.target.value)}
                  className={fieldErrors.availability ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Monday to Saturday (8 AM - 7 PM)"
                  aria-invalid={Boolean(fieldErrors.availability)}
                  required
                />
                {fieldErrors.availability && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.availability}</p>
                )}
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