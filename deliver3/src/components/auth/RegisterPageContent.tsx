"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Truck, Wrench, CheckCircle2, ArrowRight, UserPlus } from "lucide-react";

import ApplicationSuccessScreen from "@/components/application/ApplicationSuccessScreen";
import { submitApplication } from "@/services/applications";
import { uploadFileToCloudinary } from "@/services/cloudinary";
import type {
  ApplicationDocumentDraft,
  ApplicationRole,
  ApplicationSubmissionResult,
  DeliveryApplicationDraft,
  ServiceExecutorApplicationDraft
} from "@/types/application";
import { cn } from "@/lib/utils";

const DeliveryAgentApplicationForm = dynamic(
  () => import("@/components/application/DeliveryAgentApplicationForm"),
  {
    loading: () => (
      <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white p-8" />
    ),
  }
);

const ServiceExecutorApplicationForm = dynamic(
  () => import("@/components/application/ServiceExecutorApplicationForm"),
  {
    loading: () => (
      <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white p-8" />
    ),
  }
);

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

export default function RegisterPageContent({
  initialRole = "delivery-agent",
}: {
  initialRole?: ApplicationRole;
}) {
  const [selectedRole, setSelectedRole] = useState<ApplicationRole>(initialRole);
  const [submission, setSubmission] = useState<ApplicationSubmissionResult | null>(null);
  const [draft, setDraft] = useState<Record<ApplicationRole, DeliveryApplicationDraft | ServiceExecutorApplicationDraft>>(defaultDraft);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  async function handleFormSubmit(
    role: ApplicationRole,
    form: DeliveryApplicationDraft | ServiceExecutorApplicationDraft,
    documents: ApplicationDocumentDraft[]
  ) {
    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      // Upload documents to Cloudinary concurrently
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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to submit application. Please check your inputs.";
      setSubmissionError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // If application was submitted successfully, display success confirmation
  if (submission) {
    return (
      <div className="mx-auto w-full max-w-4xl py-6 sm:py-10">
        <div className="space-y-6">
          <ApplicationSuccessScreen result={submission} />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href={`/track?ref=${encodeURIComponent(submission.applicationNumber)}`}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-sm hover:brightness-105 transition-all"
            >
              <span>Track Application Status</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/login"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl py-4 sm:py-8 space-y-8">
      {/* Top Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 shadow-xs">
          <UserPlus className="h-3.5 w-3.5 text-amber-600" />
          <span>Workforce Registration</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Apply to Join the Fleet
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Select your area of specialization and complete the application to be reviewed by merchant store administrators.
        </p>
      </div>

      {/* Role Selector Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setSelectedRole("delivery-agent")}
          className={cn(
            "relative text-left rounded-3xl border p-6 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 group cursor-pointer",
            isSubmitting && "pointer-events-none opacity-60",
            selectedRole === "delivery-agent"
              ? "border-amber-500/80 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 text-slate-900 shadow-md ring-1 ring-amber-400/50"
              : "border-slate-200 bg-white text-slate-800 hover:border-amber-300 hover:bg-amber-50/40"
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors",
                  selectedRole === "delivery-agent"
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                    : "bg-slate-100 text-slate-700 group-hover:bg-amber-100 group-hover:text-amber-700"
                )}
              >
                <Truck className="h-6 w-6" />
              </div>
              <div>
                <span className={cn(
                  "text-[10px] font-extrabold uppercase tracking-widest",
                  selectedRole === "delivery-agent" ? "text-amber-700" : "text-slate-500"
                )}>
                  Logistics & Dispatch
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  Delivery Agent
                </h3>
              </div>
            </div>
            {selectedRole === "delivery-agent" && (
              <CheckCircle2 className="h-5 w-5 text-amber-600 shrink-0" />
            )}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Dedicated parcel transportation, route fulfillment, cash collection, and digital proof-of-delivery.
          </p>
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setSelectedRole("service-executor")}
          className={cn(
            "relative text-left rounded-3xl border p-6 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 group cursor-pointer",
            isSubmitting && "pointer-events-none opacity-60",
            selectedRole === "service-executor"
              ? "border-amber-500/80 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 text-slate-900 shadow-md ring-1 ring-amber-400/50"
              : "border-slate-200 bg-white text-slate-800 hover:border-amber-300 hover:bg-amber-50/40"
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors",
                  selectedRole === "service-executor"
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                    : "bg-slate-100 text-slate-700 group-hover:bg-amber-100 group-hover:text-amber-700"
                )}
              >
                <Wrench className="h-6 w-6" />
              </div>
              <div>
                <span className={cn(
                  "text-[10px] font-extrabold uppercase tracking-widest",
                  selectedRole === "service-executor" ? "text-amber-700" : "text-slate-500"
                )}>
                  Field Services & Repairs
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  Service Executor
                </h3>
              </div>
            </div>
            {selectedRole === "service-executor" && (
              <CheckCircle2 className="h-5 w-5 text-amber-600 shrink-0" />
            )}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            On-demand technical services, installations, repair appointments, and verified completion documentation.
          </p>
        </button>
      </div>

      {/* Submission Error Banner */}
      {submissionError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
          {submissionError}
        </div>
      )}

      {/* Application Wizard */}
      <div className="transition-all">
        {selectedRole === "delivery-agent" ? (
          <DeliveryAgentApplicationForm
            key="delivery-agent-form"
            onSubmit={(formDraft, docs) => handleFormSubmit("delivery-agent", formDraft, docs)}
            onBack={() => {}}
            initialDraft={draft["delivery-agent"] as Partial<DeliveryApplicationDraft>}
            onDraftChange={(nextDraft) =>
              setDraft((state) => ({ ...state, "delivery-agent": nextDraft }))
            }
          />
        ) : (
          <ServiceExecutorApplicationForm
            key="service-executor-form"
            onSubmit={(formDraft, docs) => handleFormSubmit("service-executor", formDraft, docs)}
            onBack={() => {}}
            initialDraft={draft["service-executor"] as Partial<ServiceExecutorApplicationDraft>}
            onDraftChange={(nextDraft) =>
              setDraft((state) => ({ ...state, "service-executor": nextDraft }))
            }
          />
        )}
      </div>

      {/* Bottom Assistance Link */}
      <div className="text-center text-xs text-slate-500 pt-2">
        <span>Already have an active workforce account? </span>
        <Link href="/login" className="font-bold text-amber-600 underline underline-offset-4 hover:text-amber-700">
          Sign In to Console &rarr;
        </Link>
      </div>
    </div>
  );
}
