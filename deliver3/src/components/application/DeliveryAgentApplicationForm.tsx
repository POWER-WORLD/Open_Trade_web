"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Truck, Store, AlertCircle } from "lucide-react";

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
  shopId: "",
  shopName: "",
  sellerId: "",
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

  const progress = useMemo(() => (currentStep / 4) * 100, [currentStep]);

  function updateField(key: keyof DeliveryApplicationDraft, value: string) {
    setValidationError(null);
    setForm((state) => {
      const next: DeliveryApplicationDraft = { ...state, [key]: value };
      if (key === "delivery_vehicle_type") next.vehicleType = value;
      if (key === "delivery_vehicle_number") next.vehicleNumber = value;
      if (key === "vehicleType") next.delivery_vehicle_type = value;
      if (key === "vehicleNumber") next.delivery_vehicle_number = value;
      if (key === "address_pin_code") next.pincode = value;
      if (key === "pincode") next.address_pin_code = value;
      if (key === "address_line_1") next.address = value;
      if (key === "address") next.address_line_1 = value;
      onDraftChange?.(next);
      return next;
    });
  }

  function handleSelectShop(shop: ShopOption) {
    setValidationError(null);
    setForm((state) => {
      const next: DeliveryApplicationDraft = {
        ...state,
        shopId: shop.shopId,
        shopName: shop.shopName,
        sellerId: shop.sellerId || ""
      };
      onDraftChange?.(next);
      return next;
    });
  }

  function handleClearShop() {
    setForm((state) => {
      const next: DeliveryApplicationDraft = {
        ...state,
        shopId: "",
        shopName: "",
        sellerId: ""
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
      if (!form.shopId.trim()) {
        setValidationError("Please select a merchant store to apply to before proceeding.");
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

    // Step 3 validation: Vehicle details
    if (currentStep === 3) {
      const vehicleType = form.delivery_vehicle_type || form.vehicleType;
      const vehicleNumber = form.delivery_vehicle_number || form.vehicleNumber;
      if (!vehicleType?.trim() || !vehicleNumber?.trim()) {
        setValidationError("Please provide your delivery vehicle type and registration number.");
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
      {/* Header Banner */}
      <div className="border-b border-slate-200 bg-slate-50 px-6 py-6 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-800">
              <Truck className="h-3.5 w-3.5 text-slate-900" />
              Delivery Fleet Onboarding
            </div>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Delivery Agent Application
            </h3>
            <p className="mt-1.5 max-w-2xl text-xs text-slate-600 sm:text-sm">
              Register for dedicated logistics delivery. Select your target employer store, provide credentials, and submit for verification.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Step {currentStep} of 4: {STEP_TITLES[currentStep - 1]}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 space-y-2">
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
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
        {/* Sticky Selected Store Banner in subsequent steps */}
        {currentStep > 1 && form.shopId ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900 bg-slate-900 px-5 py-3 text-xs text-white shadow-sm">
            <div className="flex items-center gap-2.5">
              <Store className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="font-medium text-slate-300">Applying exclusively to:</span>
              <span className="font-bold text-white text-sm">{form.shopName || form.shopId}</span>
              <span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-700">
                {form.shopId}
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

        {/* STEP 1: Select Store & Employer */}
        {currentStep === 1 ? (
          <ShopSelectionStep
            role="delivery-agent"
            selectedShopId={form.shopId}
            selectedShopName={form.shopName}
            onSelectShop={handleSelectShop}
            onClearShop={handleClearShop}
            onContinue={() => {
              if (!form.shopId.trim()) {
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
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Legal Name *</label>
                <Input
                  value={form.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Ramesh Kumar"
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
                  value={form.address}
                  onChange={(event) => updateField("address", event.target.value)}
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
                  value={form.pincode}
                  onChange={(event) => updateField("pincode", event.target.value)}
                  className="mt-1.5"
                  placeholder="Pincode"
                  required
                />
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
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehicle Type *</label>
                <Input
                  value={form.delivery_vehicle_type || form.vehicleType || ""}
                  onChange={(event) => updateField("delivery_vehicle_type", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Motorcycle, Scooter, Electric Van, Bicycle"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehicle Registration Number *</label>
                <Input
                  value={form.delivery_vehicle_number || form.vehicleNumber || ""}
                  onChange={(event) => updateField("delivery_vehicle_number", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. MH-12-AB-1234"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Emergency Contact Number *</label>
                <Input
                  value={form.emergencyContact}
                  onChange={(event) => updateField("emergencyContact", event.target.value)}
                  className="mt-1.5"
                  placeholder="Family or guardian phone number"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Previous Delivery Experience *</label>
                <Input
                  value={form.previousDeliveryExperience}
                  onChange={(event) => updateField("previousDeliveryExperience", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. 2 years with local logistics / Swiggy / Zomato"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Preferred Delivery Zones *</label>
                <Input
                  value={form.preferredDeliveryZones}
                  onChange={(event) => updateField("preferredDeliveryZones", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Central Zone, Sector 4, Indiranagar"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Language Preferences *</label>
                <Input
                  value={form.languagePreferences}
                  onChange={(event) => updateField("languagePreferences", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. English, Hindi, Regional"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Availability Timing *</label>
                <Input
                  value={form.availability}
                  onChange={(event) => updateField("availability", event.target.value)}
                  className="mt-1.5"
                  placeholder="e.g. Full-time (9 AM - 6 PM) or Evening Shift"
                  required
                />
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
              description={`Verify all details before submitting. Your application will be sent directly to ${form.shopName || form.shopId}.`}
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