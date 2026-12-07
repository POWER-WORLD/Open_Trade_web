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
import type { ApplicationDocumentDraft, DeliveryApplicationDraft, ShopOption } from "@/types/application";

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
  previousDeliveryExperience: "",
  preferredDeliveryZones: "",
  languagePreferences: "",
  delivery_vehicle_type: "",
  delivery_vehicle_number: ""
};

const STEP_TITLES = [
  "Select Merchant Store",
  "Personal & Contact Details",
  "Vehicle & Qualifications",
  "Review & Submit"
];

export default function DeliveryAgentApplicationForm({
  onSubmit,
  onBack,
  initialDraft,
  onDraftChange
}: DeliveryAgentApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState<DeliveryApplicationDraft>({ ...deliveryDefaults, ...initialDraft });
  const [profilePhoto, setProfilePhoto] = useState<File[]>([]);
  const [governmentId, setGovernmentId] = useState<File[]>([]);
  const [drivingLicense, setDrivingLicense] = useState<File[]>([]);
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

  function updateField(key: keyof DeliveryApplicationDraft, value: string) {
    setValidationError(null);
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setForm((state) => ({ ...state, [key]: value }));
  }

  function handleSelectShop(shop: ShopOption) {
    setValidationError(null);
    setForm((state) => ({
      ...state,
      shop_id: shop.shop_id || "",
      shop_name: shop.shop_name || "",
      seller_id: shop.seller_id || "",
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
    const el = document.getElementById(`delivery-field-${firstKey}`);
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
        setValidationError("Please select a merchant store to apply to before proceeding.");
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

    // Step 3 validation: Vehicle & Qualifications
    if (currentStep === 3) {
      const errors: Record<string, string> = {};
      if (!form.delivery_vehicle_type?.trim()) errors.delivery_vehicle_type = "Vehicle type is required.";
      if (!form.delivery_vehicle_number?.trim()) errors.delivery_vehicle_number = "Vehicle registration number is required.";
      if (!form.emergencyContact.trim()) errors.emergencyContact = "Emergency contact number is required.";
      if (!form.previousDeliveryExperience.trim()) errors.previousDeliveryExperience = "Previous delivery experience is required.";
      if (!form.preferredDeliveryZones.trim()) errors.preferredDeliveryZones = "Preferred delivery zones are required.";
      if (!form.languagePreferences.trim()) errors.languagePreferences = "Language preferences are required.";
      if (!form.availability.trim()) errors.availability = "Availability timing is required.";

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setValidationError(`Please complete required vehicle & qualification fields: ${Object.values(errors)[0]}`);
        focusFirstInvalidField(errors);
        return;
      }
      setCurrentStep(4);
      return;
    }

    // Step 4: Final submission
    setBusy(true);
    try {
      const documents = [
        { type: "profile_photo" as const, label: "Profile photo", files: profilePhoto },
        { type: "government_id" as const, label: "Government ID", files: governmentId },
        { type: "driving_license" as const, label: "Driving license", files: drivingLicense }
      ];
      await onSubmit(form, documents);
    } catch (error) {
      console.error("[DeliveryAgentApplicationForm] Application submission failed:", error);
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
        {/* Sticky Selected Store Banner in subsequent steps */}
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

        {/* STEP 1: Select Store & Employer */}
        {currentStep === 1 ? (
          <ShopSelectionStep
            role="delivery-agent"
            selectedShopId={form.shop_id}
            selectedShopName={form.shop_name}
            onSelectShop={handleSelectShop}
            onClearShop={handleClearShop}
            onContinue={() => {
              if (!form.shop_id.trim()) {
                setValidationError("Please click on a store card to select it before continuing.");
                return;
              }
              setValidationError(null);
              setCurrentStep(2);
            }}
          />
        ) : null}

        {/* STEP 2: Personal & Contact Information */}
        {currentStep === 2 ? (
          <section className="space-y-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Personal & Contact Details</h4>
              <p className="text-xs text-slate-500">Provide your official identity details for employee registration.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="delivery-field-fullName" className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Legal Name *</label>
                <Input
                  id="delivery-field-fullName"
                  value={form.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  className={fieldErrors.fullName ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Ramesh Kumar"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? "delivery-err-fullName" : undefined}
                  required
                />
                {fieldErrors.fullName && (
                  <p id="delivery-err-fullName" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-phone" className="text-xs font-bold uppercase tracking-wider text-slate-500">Mobile Phone Number *</label>
                <Input
                  id="delivery-field-phone"
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  className={fieldErrors.phone ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. +91 9876543210"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? "delivery-err-phone" : undefined}
                  required
                />
                {fieldErrors.phone && (
                  <p id="delivery-err-phone" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.phone}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-email" className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address *</label>
                <Input
                  id="delivery-field-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  className={fieldErrors.email ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="name@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "delivery-err-email" : undefined}
                  required
                />
                {fieldErrors.email && (
                  <p id="delivery-err-email" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="delivery-field-address_line_1" className="text-xs font-bold uppercase tracking-wider text-slate-500">Residential Address *</label>
                <Input
                  id="delivery-field-address_line_1"
                  value={form.address_line_1}
                  onChange={(event) => updateField("address_line_1", event.target.value)}
                  className={fieldErrors.address_line_1 ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="House / Flat No., Street, Locality"
                  aria-invalid={Boolean(fieldErrors.address_line_1)}
                  aria-describedby={fieldErrors.address_line_1 ? "delivery-err-address_line_1" : undefined}
                  required
                />
                {fieldErrors.address_line_1 && (
                  <p id="delivery-err-address_line_1" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.address_line_1}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-city" className="text-xs font-bold uppercase tracking-wider text-slate-500">City *</label>
                <Input
                  id="delivery-field-city"
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  className={fieldErrors.city ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="City"
                  aria-invalid={Boolean(fieldErrors.city)}
                  aria-describedby={fieldErrors.city ? "delivery-err-city" : undefined}
                  required
                />
                {fieldErrors.city && (
                  <p id="delivery-err-city" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.city}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-state" className="text-xs font-bold uppercase tracking-wider text-slate-500">State *</label>
                <Input
                  id="delivery-field-state"
                  value={form.state}
                  onChange={(event) => updateField("state", event.target.value)}
                  className={fieldErrors.state ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="State"
                  aria-invalid={Boolean(fieldErrors.state)}
                  aria-describedby={fieldErrors.state ? "delivery-err-state" : undefined}
                  required
                />
                {fieldErrors.state && (
                  <p id="delivery-err-state" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.state}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-country" className="text-xs font-bold uppercase tracking-wider text-slate-500">Country *</label>
                <Input
                  id="delivery-field-country"
                  value={form.country}
                  onChange={(event) => updateField("country", event.target.value)}
                  className={fieldErrors.country ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Country"
                  aria-invalid={Boolean(fieldErrors.country)}
                  aria-describedby={fieldErrors.country ? "delivery-err-country" : undefined}
                  required
                />
                {fieldErrors.country && (
                  <p id="delivery-err-country" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.country}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-address_pin_code" className="text-xs font-bold uppercase tracking-wider text-slate-500">Pincode *</label>
                <Input
                  id="delivery-field-address_pin_code"
                  value={form.address_pin_code}
                  onChange={(event) => updateField("address_pin_code", event.target.value)}
                  className={fieldErrors.address_pin_code ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Pincode"
                  aria-invalid={Boolean(fieldErrors.address_pin_code)}
                  aria-describedby={fieldErrors.address_pin_code ? "delivery-err-address_pin_code" : undefined}
                  required
                />
                {fieldErrors.address_pin_code && (
                  <p id="delivery-err-address_pin_code" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.address_pin_code}
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : null}

        {/* STEP 3: Vehicle, Logistics Experience & Verification Documents */}
        {currentStep === 3 ? (
          <section className="space-y-6">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Vehicle & Operational Qualifications</h4>
              <p className="text-xs text-slate-500">Vehicle credentials, working zones, and required document uploads.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="delivery-field-delivery_vehicle_type" className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehicle Type *</label>
                <Input
                  id="delivery-field-delivery_vehicle_type"
                  value={form.delivery_vehicle_type || ""}
                  onChange={(event) => updateField("delivery_vehicle_type", event.target.value)}
                  className={fieldErrors.delivery_vehicle_type ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Motorcycle, Scooter, Electric Van, Bicycle"
                  aria-invalid={Boolean(fieldErrors.delivery_vehicle_type)}
                  required
                />
                {fieldErrors.delivery_vehicle_type && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.delivery_vehicle_type}</p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-delivery_vehicle_number" className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehicle Registration Number *</label>
                <Input
                  id="delivery-field-delivery_vehicle_number"
                  value={form.delivery_vehicle_number || ""}
                  onChange={(event) => updateField("delivery_vehicle_number", event.target.value)}
                  className={fieldErrors.delivery_vehicle_number ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. MH-12-AB-1234"
                  aria-invalid={Boolean(fieldErrors.delivery_vehicle_number)}
                  required
                />
                {fieldErrors.delivery_vehicle_number && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.delivery_vehicle_number}</p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-emergencyContact" className="text-xs font-bold uppercase tracking-wider text-slate-500">Emergency Contact Number *</label>
                <Input
                  id="delivery-field-emergencyContact"
                  value={form.emergencyContact}
                  onChange={(event) => updateField("emergencyContact", event.target.value)}
                  className={fieldErrors.emergencyContact ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="Family or guardian phone number"
                  aria-invalid={Boolean(fieldErrors.emergencyContact)}
                  required
                />
                {fieldErrors.emergencyContact && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.emergencyContact}</p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-previousDeliveryExperience" className="text-xs font-bold uppercase tracking-wider text-slate-500">Previous Delivery Experience *</label>
                <Input
                  id="delivery-field-previousDeliveryExperience"
                  value={form.previousDeliveryExperience}
                  onChange={(event) => updateField("previousDeliveryExperience", event.target.value)}
                  className={fieldErrors.previousDeliveryExperience ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. 2 years with local logistics / Swiggy / Zomato"
                  aria-invalid={Boolean(fieldErrors.previousDeliveryExperience)}
                  required
                />
                {fieldErrors.previousDeliveryExperience && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.previousDeliveryExperience}</p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-preferredDeliveryZones" className="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Delivery Zones *</label>
                <Input
                  id="delivery-field-preferredDeliveryZones"
                  value={form.preferredDeliveryZones}
                  onChange={(event) => updateField("preferredDeliveryZones", event.target.value)}
                  className={fieldErrors.preferredDeliveryZones ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Central Zone, Sector 4, Indiranagar"
                  aria-invalid={Boolean(fieldErrors.preferredDeliveryZones)}
                  required
                />
                {fieldErrors.preferredDeliveryZones && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.preferredDeliveryZones}</p>
                )}
              </div>
              <div>
                <label htmlFor="delivery-field-languagePreferences" className="text-xs font-bold uppercase tracking-wider text-slate-500">Language Preferences *</label>
                <Input
                  id="delivery-field-languagePreferences"
                  value={form.languagePreferences}
                  onChange={(event) => updateField("languagePreferences", event.target.value)}
                  className={fieldErrors.languagePreferences ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. English, Hindi, Regional"
                  aria-invalid={Boolean(fieldErrors.languagePreferences)}
                  required
                />
                {fieldErrors.languagePreferences && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.languagePreferences}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <label htmlFor="delivery-field-availability" className="text-xs font-bold uppercase tracking-wider text-slate-500">Availability Timing *</label>
                <Input
                  id="delivery-field-availability"
                  value={form.availability}
                  onChange={(event) => updateField("availability", event.target.value)}
                  className={fieldErrors.availability ? "mt-1.5 border-rose-500 focus:ring-rose-500" : "mt-1.5"}
                  placeholder="e.g. Full-time (9 AM - 6 PM) or Evening Shift"
                  aria-invalid={Boolean(fieldErrors.availability)}
                  required
                />
                {fieldErrors.availability && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.availability}</p>
                )}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <h5 className="text-sm font-bold text-slate-900">Upload Verification Documents</h5>
              <div className="grid gap-4">
                <UploadField
                  label="Profile photo"
                  description="Clear front-facing passport style photo (PNG or JPG)."
                  accept="image/*"
                  files={profilePhoto}
                  onChange={setProfilePhoto}
                />
                <UploadField
                  label="Government Identity Card (Aadhaar / Passport / Voter ID)"
                  description="Upload front and back scans."
                  accept="image/*,application/pdf"
                  files={governmentId}
                  onChange={setGovernmentId}
                />
                <UploadField
                  label="Driving License"
                  description="Valid driving license required for motor vehicle operators."
                  accept="image/*,application/pdf"
                  files={drivingLicense}
                  onChange={setDrivingLicense}
                />
              </div>
            </div>
          </section>
        ) : null}

        {/* STEP 4: Review and Submit */}
        {currentStep === 4 ? (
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
              description={`Verify all details before submitting. Your application will be sent directly to ${form.shop_name || form.shop_id}.`}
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