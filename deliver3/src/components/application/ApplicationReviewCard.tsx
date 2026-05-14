import { FileText, ShieldCheck } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { ApplicationDocumentDraft, ApplicationRole, DeliveryApplicationDraft, ServiceExecutorApplicationDraft } from "@/types/application";

interface ApplicationReviewCardProps {
  role: ApplicationRole;
  draft: DeliveryApplicationDraft | ServiceExecutorApplicationDraft;
  documents: ApplicationDocumentDraft[];
  title: string;
  description: string;
}

function formatValue(value: string | undefined | null) {
  return value && value.trim() ? value : "Not provided";
}

function renderField(label: string, value: string | undefined | null) {
  return (
    <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/45 p-4">
      <p className="text-[11px] uppercase tracking-[0.26em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-medium text-slate-100">{formatValue(value)}</p>
    </div>
  );
}

export default function ApplicationReviewCard({ role, draft, documents, title, description }: ApplicationReviewCardProps) {
  const uploadedCount = documents.reduce((count, document) => count + document.files.length, 0);

  return (
    <Card className="space-y-5 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/75 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.34em] text-slate-500">Final self-review</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-100">{title}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{description}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 p-3 text-[color:var(--color-brand)]">
          <ShieldCheck className="h-5 w-5" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Role</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">{role === "delivery-agent" ? "Delivery Agent" : "Service Executor"}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Uploaded files</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">{uploadedCount} file{uploadedCount === 1 ? "" : "s"}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Submission state</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">Ready to send for admin review</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="space-y-3">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Personal details</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {renderField("Full name", draft.fullName)}
            {renderField("Phone", draft.phone)}
            {renderField("Email", draft.email)}
            {renderField("Emergency contact", draft.emergencyContact)}
          </div>
        </section>

        <section className="space-y-3">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Location and availability</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {renderField("Address", draft.address)}
            {renderField("City", draft.city)}
            {renderField("State", draft.state)}
            {renderField("Country", draft.country)}
            {renderField("Pincode", draft.pincode)}
            {renderField("Availability", draft.availability)}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Role-specific details</p>
        {role === "delivery-agent" ? (
          <div className="grid gap-3 md:grid-cols-2">
            {renderField("Vehicle type", (draft as DeliveryApplicationDraft).vehicleType)}
            {renderField("Vehicle number", (draft as DeliveryApplicationDraft).vehicleNumber)}
            {renderField("Previous delivery experience", (draft as DeliveryApplicationDraft).previousDeliveryExperience)}
            {renderField("Preferred delivery zones", (draft as DeliveryApplicationDraft).preferredDeliveryZones)}
            {renderField("Language preferences", (draft as DeliveryApplicationDraft).languagePreferences)}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {renderField("Skills / services", (draft as ServiceExecutorApplicationDraft).skills)}
            {renderField("Years of experience", (draft as ServiceExecutorApplicationDraft).yearsOfExperience)}
            {renderField("Certifications", (draft as ServiceExecutorApplicationDraft).certifications)}
            {renderField("Service categories", (draft as ServiceExecutorApplicationDraft).serviceCategories)}
            {renderField("Preferred working zones", (draft as ServiceExecutorApplicationDraft).preferredWorkingZones)}
            {renderField("Previous company details", (draft as ServiceExecutorApplicationDraft).previousCompanyDetails)}
            <div className="md:col-span-2">{renderField("Portfolio note", (draft as ServiceExecutorApplicationDraft).portfolioNote)}</div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
          <FileText className="h-4 w-4 text-[color:var(--color-brand)]" />
          Documents
        </div>
        <div className="grid gap-3">
          {documents.map((document) => (
            <div key={document.type} className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/45 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-100">{document.label}</p>
                  <p className="mt-1 text-xs text-slate-400">{document.files.length} file{document.files.length === 1 ? "" : "s"} selected</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]",
                    document.files.length > 0 ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-300"
                  )}
                >
                  {document.files.length > 0 ? "Ready" : "Missing"}
                </span>
              </div>
              {document.files.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {document.files.map((file) => (
                    <span
                      key={`${document.type}-${file.name}-${file.size}`}
                      className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] px-3 py-1 text-xs text-slate-300"
                    >
                      {file.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No file selected yet.</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/50 p-5 text-sm text-slate-300">
        <div className="flex items-center gap-2 text-slate-100">
          <ShieldCheck className="h-4 w-4 text-[color:var(--color-brand)]" />
          Review before submit
        </div>
        <p className="mt-2 text-slate-400">
          After you submit this form, the application will be stored as pending and sent to the admin review workflow for approval.
        </p>
      </div>
    </Card>
  );
}