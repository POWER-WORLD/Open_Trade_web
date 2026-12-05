import { FileText, ShieldCheck, Store } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { formatTaxonomyList } from "@/lib/taxonomy";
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
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-slate-500">{label}</p>
      <p className="mt-1.5 text-sm font-bold text-slate-900">{formatValue(value)}</p>
    </div>
  );
}

export default function ApplicationReviewCard({ role, draft, documents, title, description }: ApplicationReviewCardProps) {
  const uploadedCount = documents.reduce((count, document) => count + document.files.length, 0);

  return (
    <Card className="space-y-5 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-slate-500">Final Self-Review</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{title}</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">{description}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-900">
          <ShieldCheck className="h-5 w-5" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Role</p>
          <p className="mt-2 text-sm font-bold text-slate-900">{role === "delivery-agent" ? "Delivery Agent" : "Service Executor"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Uploaded Files</p>
          <p className="mt-2 text-sm font-bold text-slate-900">{uploadedCount} file{uploadedCount === 1 ? "" : "s"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Submission State</p>
          <p className="mt-2 text-sm font-bold text-slate-900">Ready to send for admin review</p>
        </div>
      </div>

      {/* Target Merchant Partner Section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.28em] text-slate-500">
          <Store className="h-4 w-4 text-slate-900" />
          Target Merchant Partner (Confidential Application Routing)
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-900 bg-slate-900 p-4 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-slate-300">Selected Store Name</p>
            <p className="mt-1.5 text-base font-black text-white">{draft.shop_name || "Store Selected"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-slate-500">Store / Shop ID</p>
            <p className="mt-1.5 text-sm font-mono font-bold text-slate-900">{draft.shop_id || "Not specified"}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 italic">
          * Notice: Your application will strictly be visible only to the management of {draft.shop_name || draft.shop_id}.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-slate-500">Personal Details</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {renderField("Full name", draft.fullName)}
            {renderField("Phone", draft.phone)}
            {renderField("Email", draft.email)}
            {renderField("Emergency contact", draft.emergencyContact)}
          </div>
        </section>

        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-slate-500">Location and Availability</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {renderField("Address", draft.address_line_1)}
            {renderField("City", draft.city)}
            {renderField("State", draft.state)}
            {renderField("Country", draft.country)}
            {renderField("Pincode", draft.address_pin_code)}
            {renderField("Availability", draft.availability)}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-slate-500">Role-Specific Details</p>
        {role === "delivery-agent" ? (
          <div className="grid gap-3 md:grid-cols-2">
            {renderField("Vehicle type", (draft as DeliveryApplicationDraft).delivery_vehicle_type)}
            {renderField("Vehicle number", (draft as DeliveryApplicationDraft).delivery_vehicle_number)}
            {renderField("Previous delivery experience", (draft as DeliveryApplicationDraft).previousDeliveryExperience)}
            {renderField("Preferred delivery zones", (draft as DeliveryApplicationDraft).preferredDeliveryZones)}
            {renderField("Language preferences", (draft as DeliveryApplicationDraft).languagePreferences)}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {renderField("Skills / services", (draft as ServiceExecutorApplicationDraft).skills)}
            {renderField("Years of experience", (draft as ServiceExecutorApplicationDraft).yearsOfExperience)}
            {renderField("Certifications", (draft as ServiceExecutorApplicationDraft).certifications)}
            {renderField("Categories", formatTaxonomyList((draft as ServiceExecutorApplicationDraft).categories, "Not provided"))}
            {renderField("Subcategories", formatTaxonomyList((draft as ServiceExecutorApplicationDraft).subcategories, "None"))}
            {renderField("Preferred working zones", (draft as ServiceExecutorApplicationDraft).preferredWorkingZones)}
            {renderField("Previous company details", (draft as ServiceExecutorApplicationDraft).previousCompanyDetails)}
            <div className="md:col-span-2">{renderField("Portfolio note", (draft as ServiceExecutorApplicationDraft).portfolioNote)}</div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.28em] text-slate-500">
          <FileText className="h-4 w-4 text-slate-900" />
          Documents
        </div>
        <div className="grid gap-3">
          {documents.map((document) => (
            <div key={document.type} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{document.label}</p>
                  <p className="mt-1 text-xs font-medium text-slate-600">{document.files.length} file{document.files.length === 1 ? "" : "s"} selected</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]",
                    document.files.length > 0 ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-700"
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
                      className="rounded-full border border-slate-900 bg-slate-900 px-3 py-1 text-xs font-bold text-white"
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

      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-800">
        <div className="flex items-center gap-2 text-slate-900 font-bold">
          <ShieldCheck className="h-4 w-4 text-slate-900" />
          Review Before Submit
        </div>
        <p className="mt-2 text-slate-600 font-medium leading-relaxed">
          After you submit this form, the application will be stored as pending and sent to the admin review workflow for approval.
        </p>
      </div>
    </Card>
  );
}