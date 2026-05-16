"use client";

import { useState } from "react";
import { ArrowRight, FileSearch, Layers3, ShieldCheck, Sparkles, Truck } from "lucide-react";

import ApplicationStatusCard from "@/components/application/ApplicationStatusCard";
import ApplicationSuccessScreen from "@/components/application/ApplicationSuccessScreen";
import DeliveryAgentApplicationForm from "@/components/application/DeliveryAgentApplicationForm";
import LoginCard from "@/components/application/LoginCard";
import RoleSelectionCard from "@/components/application/RoleSelectionCard";
import ServiceExecutorApplicationForm from "@/components/application/ServiceExecutorApplicationForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Divider } from "@/components/ui/Divider";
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

type ViewMode = "login" | "register" | "track";

const defaultDraft: Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft> = {
  "delivery-agent": {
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
    previousDeliveryExperience: "",
    preferredDeliveryZones: "",
    languagePreferences: "",
    vehicleType: "",
    vehicleNumber: ""
  },
  "service-executor": {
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
  }
};

const operationalHighlights = [
  { label: "Public onboarding", value: "Applications first", icon: Layers3 },
  { label: "Operational access", value: "Approved employees only", icon: ShieldCheck },
  { label: "Execution focus", value: "Delivery + service workflows", icon: Truck }
];

const onboardingSteps = [
  { step: "01", title: "Register", description: "Select a role and complete the application." },
  { step: "02", title: "Review", description: "Track status while admin verifies documents." },
  { step: "03", title: "Activate", description: "Receive employee credentials after approval." }
];

const viewTabs: Array<{ id: ViewMode; label: string }> = [
  { id: "login", label: "Login" },
  { id: "register", label: "Register" },
  { id: "track", label: "Track" }
];

export default function PublicEntryPage() {
  const [view, setView] = useState<ViewMode>("login");
  const [selectedRole, setSelectedRole] = useState<ApplicationRole>("delivery-agent");
  const [submission, setSubmission] = useState<ApplicationSubmissionResult | null>(null);
  const [statusResult, setStatusResult] = useState<ApplicationStatusResult | null>(null);
  const [trackingValue, setTrackingValue] = useState("");
  const [loginResult, setLoginResult] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft>>(defaultDraft);

  async function handleSubmitApplication(role: ApplicationRole, form: DeliveryApplicationDraft | ServiceExecutorApplicationDraft, documents: ApplicationDocumentDraft[]) {
    console.log('[handleSubmitApplication] Starting submission for role:', role);
    console.log('[handleSubmitApplication] Documents to process:', documents.length);

    try {
      const uploads = await Promise.all(
        documents.flatMap((document) =>
          document.files.map(async (file) => {
            console.log('[handleSubmitApplication] Uploading file:', file.name);
            const uploaded = await uploadFileToCloudinary({
              file,
              folder: `applications/${role}/${document.type}`,
              resourceType: "auto"
            });
            console.log('[handleSubmitApplication] File uploaded:', file.name, 'URL:', uploaded.secureUrl);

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

      console.log('[handleSubmitApplication] All files uploaded. Calling submitApplication with', uploads.length, 'uploads');
      const result = await submitApplication(role, form, uploads);
      console.log('[handleSubmitApplication] Application submitted. Result:', result);

      setSubmission(result);
      setView("login");
      setStatusResult(null);
    } catch (err: any) {
      console.error('[handleSubmitApplication] Submission error:', err);
      // Show a readable message to the user and preserve current view so they can fix input
      const message = err?.message || 'Failed to submit application. Please check your inputs.';
      // Use alert for now; UI toast can be added where available
      alert(`Submission failed: ${message}`);
    }
  }

  async function handleTrackApplication() {
    if (!trackingValue.trim()) {
      return;
    }

    const result = await trackApplicationStatus({
      applicationNumber: trackingValue.includes("-") ? trackingValue : undefined,
      identifier: trackingValue.includes("-") ? undefined : trackingValue
    });
    setStatusResult(result);
  }

  return (
    <main className="min-h-screen bg-[color:var(--color-ops-950)]">
      <div className="ops-grid ops-gradient min-h-screen px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <div className="pointer-events-none fixed inset-0 opacity-60">
          <div className="absolute left-[-8rem] top-[-10rem] h-72 w-72 rounded-full bg-[color:var(--color-brand)]/10 blur-3xl" />
          <div className="absolute bottom-[-8rem] right-[-6rem] h-80 w-80 rounded-full bg-[color:var(--color-accent)]/10 blur-3xl" />
        </div>
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 lg:gap-8">
          <header className="overflow-hidden rounded-[2.25rem] border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/85 shadow-[0_30px_80px_rgba(2,6,23,0.35)]">
            <div className="grid gap-6 px-5 py-6 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:gap-8 lg:px-8 lg:py-8 xl:px-10 xl:py-10">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                  <Sparkles className="h-4 w-4 text-[color:var(--color-brand)]" />
                  {BRAND_REGION}
                </div>
                <div className="space-y-4">
                  <h1 className="max-w-4xl text-3xl font-semibold leading-tight text-slate-100 sm:text-4xl lg:text-5xl xl:text-6xl">
                    {APP_NAME} Delivery & Execution Platform
                  </h1>
                  <p className="max-w-3xl text-sm leading-7 text-slate-400 sm:text-base">
                    Apply, track your application, and sign in only after approval and activation. The flow is designed for
                    both delivery and field service teams with a single responsive entry point.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs font-medium text-slate-300">
                    Logistics-grade onboarding
                  </span>
                  <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs font-medium text-slate-300">
                    Approval-gated access
                  </span>
                  <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs font-medium text-slate-300">
                    Mobile-friendly application flow
                  </span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {operationalHighlights.map((highlight) => {
                  const Icon = highlight.icon;
                  return (
                    <Card key={highlight.label} className="border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/60 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <Icon className="h-5 w-5 text-[color:var(--color-brand)]" />
                        <span className="rounded-full bg-[color:var(--color-brand)]/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--color-brand)]">
                          Live
                        </span>
                      </div>
                      <p className="mt-3 text-xs uppercase tracking-[0.26em] text-slate-500">{highlight.label}</p>
                      <p className="mt-2 text-sm font-semibold text-slate-100">{highlight.value}</p>
                    </Card>
                  );
                })}
              </div>
            </div>

            <div className="grid border-t border-[color:var(--color-border)] lg:grid-cols-3">
              {onboardingSteps.map((item, index) => (
                <div
                  key={item.step}
                  className={cn(
                    "border-[color:var(--color-border)] px-5 py-5 sm:px-6",
                    index < onboardingSteps.length - 1 ? "border-b lg:border-b-0 lg:border-r" : ""
                  )}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.36em] text-[color:var(--color-brand)]">{item.step}</p>
                  <h2 className="mt-3 text-sm font-semibold text-slate-100">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                </div>
              ))}
            </div>
          </header>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
            <Card className="bg-[color:var(--color-ops-900)]/75 p-4 sm:p-6 lg:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Entry flow</p>
                  <h2 className="text-xl font-semibold text-slate-100 sm:text-2xl">Login, register, or track from one place</h2>
                  <p className="max-w-2xl text-sm leading-6 text-slate-400">
                    The panel below adapts to your task without changing the rest of the page. On small screens, the layout stacks
                    vertically so the primary action always stays in view.
                  </p>
                </div>

                <div className="flex w-full rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)] p-1 text-xs text-slate-400 sm:w-auto">
                  {viewTabs.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={cn(
                        "flex-1 rounded-xl px-4 py-2.5 font-medium transition sm:flex-none",
                        view === item.id ? "bg-[color:var(--color-brand)] text-slate-950" : "hover:text-slate-100"
                      )}
                      onClick={() => setView(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <Divider className="my-5" />

              <div className={view === "login" ? "block" : "hidden"}>
                <div className="space-y-5">
                  <LoginCard
                    onSuccess={(session) => {
                      setLoginResult(`Logged in as ${session.employeeId}`);
                    }}
                  />

                  {loginResult ? (
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                      {loginResult}
                    </div>
                  ) : null}

                  <div className="grid gap-4 md:grid-cols-3">
                    {operationalHighlights.map((highlight) => (
                      <div key={highlight.label} className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{highlight.label}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-100">{highlight.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={view === "register" ? "block" : "hidden"}>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-500">New user registration</p>
                    <h3 className="text-lg font-semibold text-slate-100 sm:text-xl">Choose the role you want to apply for</h3>
                  </div>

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

                  <div className="">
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

              <div className={view === "track" ? "block" : "hidden"}>
                <div className="space-y-5">
                  <Card className="space-y-4 bg-[color:var(--color-ops-900)]/70 p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Track application status</p>
                        <h2 className="mt-2 text-lg font-semibold text-slate-100 sm:text-xl">Check by phone, email, or application number</h2>
                      </div>
                      <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 p-3 text-[color:var(--color-brand)]">
                        <FileSearch className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input
                        className="w-full rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[color:var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-brand)]/15"
                        placeholder="Application number or phone/email"
                        value={trackingValue}
                        onChange={(event) => setTrackingValue(event.target.value)}
                      />
                      <Button type="button" onClick={() => void handleTrackApplication()} className="sm:min-w-[140px]">
                        Track
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>

                  <ApplicationStatusCard result={statusResult} />

                  {submission ? <ApplicationSuccessScreen result={submission} /> : null}
                </div>
              </div>
            </Card>

            <aside className="space-y-6">
              <Card className="bg-[color:var(--color-ops-900)]/70 p-5 sm:p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Operational scope</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">Role-specific dashboards are locked behind approved employee access.</p>
              </Card>

              <Card className="bg-[color:var(--color-ops-900)]/70 p-5 sm:p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Workflow</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">Public application, admin review, account generation, activation, then login.</p>
              </Card>

              <Card className="bg-[color:var(--color-ops-900)]/70 p-5 sm:p-6">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Design language</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">Enterprise logistics and field service execution with responsive operation surfaces.</p>
              </Card>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}