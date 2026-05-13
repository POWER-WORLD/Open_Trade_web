"use client";

import { useEffect, useState } from "react";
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
import { submitApplication, serializeApplicationFiles, trackApplicationStatus } from "@/services/applications";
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

const DRAFT_STORAGE_KEY = "opentrade-application-drafts";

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

function loadDraftFromStorage() {
  if (typeof window === "undefined") {
    return defaultDraft;
  }

  const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
  if (!saved) {
    return defaultDraft;
  }

  try {
    const parsed = JSON.parse(saved) as Partial<Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft>>;

    return {
      "delivery-agent": {
        ...defaultDraft["delivery-agent"],
        ...(parsed["delivery-agent"] ?? {})
      },
      "service-executor": {
        ...defaultDraft["service-executor"],
        ...(parsed["service-executor"] ?? {})
      }
    };
  } catch {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    return defaultDraft;
  }
}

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

export default function PublicEntryPage() {
  const [view, setView] = useState<ViewMode>("login");
  const [selectedRole, setSelectedRole] = useState<ApplicationRole>("delivery-agent");
  const [submission, setSubmission] = useState<ApplicationSubmissionResult | null>(null);
  const [statusResult, setStatusResult] = useState<ApplicationStatusResult | null>(null);
  const [trackingValue, setTrackingValue] = useState("");
  const [loginResult, setLoginResult] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft>>(() => loadDraftFromStorage());

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }, [draft]);

  async function handleSubmitApplication(role: ApplicationRole, form: DeliveryApplicationDraft | ServiceExecutorApplicationDraft, documents: ApplicationDocumentDraft[]) {
    const uploads = serializeApplicationFiles(documents);
    const result = await submitApplication(role, form, uploads);
    setSubmission(result);
    setView("login");
    setStatusResult(null);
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
      <div className="ops-grid ops-gradient min-h-screen px-5 py-8 sm:px-6 lg:px-10">
        <div className="pointer-events-none fixed inset-0 opacity-60">
          <div className="absolute left-[-8rem] top-[-10rem] h-72 w-72 rounded-full bg-[color:var(--color-brand)]/10 blur-3xl" />
          <div className="absolute bottom-[-8rem] right-[-6rem] h-80 w-80 rounded-full bg-[color:var(--color-accent)]/10 blur-3xl" />
        </div>
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-8">
          <header className="overflow-hidden rounded-[2.25rem] border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/85 shadow-[0_30px_80px_rgba(2,6,23,0.35)]">
            <div className="grid gap-8 p-6 lg:grid-cols-[1.15fr_0.85fr] lg:p-8 xl:p-10">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
                  <Sparkles className="h-4 w-4 text-[color:var(--color-brand)]" />
                  {BRAND_REGION}
                </div>
                <div className="space-y-4">
                  <h1 className="max-w-4xl text-4xl font-semibold text-slate-100 sm:text-5xl lg:text-6xl">
                    {APP_NAME} Delivery & Execution Platform
                  </h1>
                  <p className="max-w-3xl text-sm leading-7 text-slate-400 sm:text-base">
                    Apply to join the platform, track your application status, and log in only after approval and activation.
                    Delivery and field service teams share one operational experience with role-based execution surfaces.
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
                    "border-[color:var(--color-border)] px-6 py-5",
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

          <div className="grid gap-6 xl:grid-cols-[1.04fr_1.4fr]">
            <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
              <LoginCard
                onSuccess={(session) => {
                  setLoginResult(`Logged in as ${session.employeeId}`);
                }}
              />

              <Card className="space-y-4 bg-[color:var(--color-ops-900)]/70 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Track application status</p>
                    <h2 className="mt-2 text-lg font-semibold text-slate-100">Check by phone, email, or application number</h2>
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

                {loginResult ? <p className="text-xs text-emerald-300">{loginResult}</p> : null}
              </Card>

              <ApplicationStatusCard result={statusResult} />

              {submission ? <ApplicationSuccessScreen result={submission} /> : null}
            </div>

            <div className="space-y-6">
              <Card className="bg-[color:var(--color-ops-900)]/75 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Entry flow</p>
                    <h2 className="mt-2 text-xl font-semibold text-slate-100">Login, then apply for access</h2>
                  </div>
                  <div className="flex rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)] p-1 text-xs text-slate-400">
                    {(["login", "register", "track"] as ViewMode[]).map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={cn(
                          "rounded-full px-4 py-2 transition",
                          view === item ? "bg-[color:var(--color-brand)] text-slate-950" : "hover:text-slate-100"
                        )}
                        onClick={() => setView(item)}
                      >
                        {item === "login" ? "Login" : item === "register" ? "Register" : "Track"}
                      </button>
                    ))}
                  </div>
                </div>

                <Divider className="my-5" />

                <div className={view === "login" ? "block" : "hidden"}>
                  <div className="grid gap-4 md:grid-cols-3">
                    {operationalHighlights.map((highlight) => (
                      <div key={highlight.label} className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{highlight.label}</p>
                        <p className="mt-2 text-sm font-semibold text-slate-100">{highlight.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={view === "register" ? "block" : "hidden"}>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.28em] text-slate-500">New user registration</p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-100">Choose the role you want to apply for</h3>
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

                    {selectedRole === "delivery-agent" ? (
                      <DeliveryAgentApplicationForm
                        onSubmit={(draft, documents) => handleSubmitApplication("delivery-agent", draft, documents)}
                        onBack={() => setView("login")}
                        initialDraft={draft["delivery-agent"] as Partial<DeliveryApplicationDraft>}
                        onDraftChange={(nextDraft) => setDraft((state) => ({ ...state, "delivery-agent": nextDraft }))}
                      />
                    ) : (
                      <ServiceExecutorApplicationForm
                        onSubmit={(draft, documents) => handleSubmitApplication("service-executor", draft, documents)}
                        onBack={() => setView("login")}
                        initialDraft={draft["service-executor"] as Partial<ServiceExecutorApplicationDraft>}
                        onDraftChange={(nextDraft) => setDraft((state) => ({ ...state, "service-executor": nextDraft }))}
                      />
                    )}
                  </div>
                </div>

                <div className={view === "track" ? "block" : "hidden"}>
                  <ApplicationStatusCard result={statusResult} />
                </div>
              </Card>

              <Card className="grid gap-4 bg-[color:var(--color-ops-900)]/70 p-5 md:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Operational scope</p>
                  <p className="mt-2 text-sm text-slate-300">Role-specific dashboards are locked behind approved employee access.</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Workflow</p>
                  <p className="mt-2 text-sm text-slate-300">Public application, admin review, account generation, activation, then login.</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Design language</p>
                  <p className="mt-2 text-sm text-slate-300">Enterprise logistics and field service execution with responsive operation surfaces.</p>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}