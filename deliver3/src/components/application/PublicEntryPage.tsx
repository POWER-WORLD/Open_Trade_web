"use client";

import type { ComponentType } from "react";
import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, FileSearch, Layers3, ShieldCheck, Sparkles, Truck, UserPlus, LogIn, Activity, Clock, BadgeCheck } from "lucide-react";

import ApplicationStatusCard from "@/components/application/ApplicationStatusCard";
import ApplicationSuccessScreen from "@/components/application/ApplicationSuccessScreen";
import LoginCard from "@/components/application/LoginCard";
import RoleSelectionCard from "@/components/application/RoleSelectionCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { APP_NAME, BRAND_REGION } from "@/constants/brand";
import { applicationRoleOptions } from "@/features/applications/roles";
import { submitApplication, trackApplicationStatus } from "@/services/applications";
import { uploadFileToCloudinary } from "@/services/cloudinary";
import type {
  ApplicationDocumentDraft,
  ApplicationRole,
  ApplicationStatusResult,
  ApplicationSubmissionResult,
  DeliveryApplicationDraft,
  ServiceExecutorApplicationDraft
} from "@/types/application";
import { cn } from "@/lib/utils";

const DeliveryAgentApplicationForm = dynamic(
  () => import("@/components/application/DeliveryAgentApplicationForm")
);

const ServiceExecutorApplicationForm = dynamic(
  () => import("@/components/application/ServiceExecutorApplicationForm")
);

type ViewMode = "login" | "register" | "track";

const defaultDraft: Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft> = {
  "delivery-agent": {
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
  },
  "service-executor": {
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
  }
};

const operationalHighlights = [
  { label: "Public Onboarding", value: "Instant Registration", icon: Layers3 },
  { label: "Access Security", value: "Admin Verified Only", icon: ShieldCheck },
  { label: "Workforce Fleet", value: "Logistics & Services", icon: Truck }
];

const onboardingSteps = [
  { step: "01", title: "Apply Online", description: "Select your role (Delivery Agent or Service Executor) and complete profile." },
  { step: "02", title: "Admin Review", description: "Identity and document verification by operations team." },
  { step: "03", title: "Console Access", description: "Receive active employee ID & password for instant sign in." }
];

const viewTabs: Array<{ id: ViewMode; label: string; icon: ComponentType<{ className?: string }> }> = [
  { id: "login", label: "Sign In", icon: LogIn },
  { id: "register", label: "Apply / Register", icon: UserPlus },
  { id: "track", label: "Track Application", icon: Activity }
];

export default function PublicEntryPage() {
  const [view, setView] = useState<ViewMode>("login");
  const [selectedRole, setSelectedRole] = useState<ApplicationRole>("delivery-agent");
  const [submission, setSubmission] = useState<ApplicationSubmissionResult | null>(null);
  const [statusResult, setStatusResult] = useState<ApplicationStatusResult | null>(null);
  const [trackingValue, setTrackingValue] = useState("");
  const [draft, setDraft] = useState<Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft>>(defaultDraft);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  async function handleSubmitApplication(role: ApplicationRole, form: DeliveryApplicationDraft | ServiceExecutorApplicationDraft, documents: ApplicationDocumentDraft[]) {
    setSubmitError(null);
    try {
      const uploads = await Promise.all(
        documents.flatMap((document) =>
          document.files.map(async (file) => {
            const uploaded = await uploadFileToCloudinary({
              file,
              folder: `applications/${role}/${document.type}`,
              resourceType: "auto"
            });

            return {
              type: document.type,
              label: document.label,
              fileName: file.name,
              mimeType: file.type || "application/octet-stream",
              size: file.size,
              url: uploaded.secureUrl,
              publicId: uploaded.publicId,
              resourceType: uploaded.resourceType,
              uploadedAt: new Date().toISOString()
            };
          })
        )
      );

      const result = await submitApplication(role, form, uploads);

      setSubmission(result);
      setView("track");
      setTrackingValue(result.applicationNumber);
      setStatusResult(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to submit application. Please check your inputs.";
      setSubmitError(message);
    }
  }

  async function handleTrackApplication() {
    const trimmed = trackingValue.trim();
    if (!trimmed) {
      setTrackError("Please enter an Application Number, phone number, or email address.");
      return;
    }

    setTrackError(null);
    try {
      const isAppNumber = /^(DLV-|EXE-)?APP-/i.test(trimmed);
      const result = await trackApplicationStatus({
        applicationNumber: isAppNumber ? trimmed : undefined,
        identifier: isAppNumber ? undefined : trimmed
      });
      setStatusResult(result);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Application not found or lookup failed.";
      setTrackError(message);
      setStatusResult(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      <div className="relative min-h-screen px-4 py-8 sm:px-6 lg:px-10 xl:px-14">
        <section className="relative z-10 mx-auto max-w-7xl space-y-8">
          {/* Main Hero Banner */}
          <header className="overflow-hidden rounded-3xl border border-amber-200/60 bg-gradient-to-b from-amber-50/70 via-white to-slate-50/50 shadow-sm">
            <div className="grid gap-8 px-6 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] lg:gap-10 lg:px-12 lg:py-12">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.25em] text-amber-900 shadow-2xs">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  {BRAND_REGION} • Workforce Portal
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl xl:text-6xl leading-[1.1]">
                    {APP_NAME}{" "}
                    <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                      Ops Portal
                    </span>
                  </h1>
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                    Next-generation execution platform for Delivery Agents & Service Executors. Register your profile, track approval status, or sign in to your console.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
                    <BadgeCheck className="h-4 w-4 text-slate-900" />
                    Verified Logistics Dispatch
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
                    <Clock className="h-4 w-4 text-slate-900" />
                    Real-time Application Status
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-slate-900" />
                    Encrypted Employee Login
                  </div>
                </div>
              </div>

              {/* Highlights Widget */}
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {operationalHighlights.map((highlight) => {
                  const Icon = highlight.icon;
                  return (
                    <Card key={highlight.label} className="border border-slate-200 bg-slate-50 p-4 rounded-2xl">
                      <div className="flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 border border-amber-500/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                          Active
                        </span>
                      </div>
                      <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">{highlight.label}</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{highlight.value}</p>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Stepper Footer */}
            <div className="grid border-t border-slate-200 bg-slate-50 lg:grid-cols-3">
              {onboardingSteps.map((item, index) => (
                <div
                  key={item.step}
                  className={cn(
                    "border-slate-200 px-6 py-5",
                    index < onboardingSteps.length - 1 ? "border-b lg:border-b-0 lg:border-r" : ""
                  )}
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-slate-900">{item.step}</p>
                  <h3 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </header>

          {/* Navigation Controls & Portal Card */}
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)]">
            <Card className="border border-slate-200 bg-white p-6 sm:p-8 rounded-3xl shadow-sm">
              {/* Tab Navigation Header */}
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-6">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Operations Gateway
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Switch between sign in, new worker registration, or live tracking.
                  </p>
                </div>

                <div className="flex w-full rounded-2xl border border-slate-200 bg-slate-100 p-1.5 sm:w-auto">
                  {viewTabs.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={cn(
                          "flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold transition-all duration-200 sm:flex-none cursor-pointer",
                          view === item.id
                            ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                            : "text-slate-600 hover:text-amber-950 hover:bg-amber-50/70"
                        )}
                        onClick={() => setView(item.id)}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* View 1: LOGIN */}
              {view === "login" ? (
                <div className="mt-6">
                  <div className="max-w-2xl mx-auto">
                    <LoginCard />
                  </div>
                </div>
              ) : null}

              {/* View 2: REGISTER */}
              {view === "register" ? (
                <div className="mt-6">
                  <div className="space-y-6">
                    <div className="text-center max-w-xl mx-auto space-y-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-slate-800">
                        <UserPlus className="h-3.5 w-3.5" /> New Applicant Onboarding
                      </span>
                      <h3 className="text-2xl font-bold text-slate-900">Select Application Role</h3>
                      <p className="text-xs text-slate-600">Choose your area of specialization to begin registration.</p>
                    </div>

                    {submitError ? (
                      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
                        {submitError}
                      </div>
                    ) : null}

                    <div className="grid gap-4 md:grid-cols-2">
                      {applicationRoleOptions.map((option) => (
                        <RoleSelectionCard
                          key={option.role}
                          role={option.role}
                          title={option.label}
                          description={option.description}
                          accent={option.accent}
                          selected={selectedRole === option.role}
                          onSelect={(role) => setSelectedRole(role)}
                        />
                      ))}
                    </div>

                    <div className="pt-4 border-t border-slate-200">
                      {selectedRole === "delivery-agent" ? (
                        <DeliveryAgentApplicationForm
                          onSubmit={(formDraft, documents) => handleSubmitApplication("delivery-agent", formDraft, documents)}
                          onBack={() => setView("login")}
                          initialDraft={draft["delivery-agent"] as Partial<DeliveryApplicationDraft>}
                          onDraftChange={(nextDraft) => setDraft((state) => ({ ...state, "delivery-agent": nextDraft }))}
                        />
                      ) : (
                        <ServiceExecutorApplicationForm
                          onSubmit={(formDraft, documents) => handleSubmitApplication("service-executor", formDraft, documents)}
                          onBack={() => setView("login")}
                          initialDraft={draft["service-executor"] as Partial<ServiceExecutorApplicationDraft>}
                          onDraftChange={(nextDraft) => setDraft((state) => ({ ...state, "service-executor": nextDraft }))}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* View 3: TRACK */}
              {view === "track" ? (
                <div className="mt-6">
                  <div className="space-y-6 max-w-3xl mx-auto">
                    <Card className="space-y-5 border border-slate-200 bg-slate-50 p-6 sm:p-8 rounded-3xl">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-slate-900">
                            <Activity className="h-3.5 w-3.5" /> Real-time Tracking
                          </span>
                          <h3 className="mt-2 text-xl font-bold text-slate-900">Track Application Progress</h3>
                          <p className="text-xs text-slate-600 mt-1">Enter your Application Number, registered Phone, or Email address.</p>
                        </div>
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-900">
                          <FileSearch className="h-6 w-6" />
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row">
                        <input
                          className="w-full rounded-2xl border border-slate-300 bg-white px-5 py-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
                          placeholder="e.g. APP-2026-1001 or 9876543210 or name@example.com"
                          value={trackingValue}
                          onChange={(event) => {
                            setTrackingValue(event.target.value);
                            setTrackError(null);
                          }}
                        />
                        <Button type="button" onClick={() => void handleTrackApplication()} className="sm:min-w-[160px] py-4 rounded-2xl bg-slate-900 hover:bg-black font-bold text-white">
                          Track Status
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                      {trackError ? (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
                          {trackError}
                        </div>
                      ) : null}
                    </Card>

                    <ApplicationStatusCard result={statusResult} />

                    {submission ? <ApplicationSuccessScreen result={submission} /> : null}
                  </div>
                </div>
              ) : null}
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}