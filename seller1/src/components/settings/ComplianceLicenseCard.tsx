'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { FormInput } from '@/components/ui/form-input';
import { CalendarSelect } from '@/components/ui/calendar-select';
import { FileUploadField } from '@/components/ui/file-upload-field';
import type {
  ComplianceLicenseItem,
  LicenseEntryState,
} from '@/types/businessCompliance';
import { cn } from '@/lib/utils';

export interface ComplianceLicenseCardProps {
  item: ComplianceLicenseItem;
  entry: LicenseEntryState;
  disabled?: boolean;
  isExpiringSoon?: boolean;
  isExpired?: boolean;
  validationError?: string;
  onChange: (nextEntry: LicenseEntryState) => void;
  onUploadError?: (message: string) => void;
}

const inferFileTypeFromUrl = (url: string): 'image' | 'pdf' =>
  url.toLowerCase().includes('.pdf') ? 'pdf' : 'image';

const inferFileNameFromUrl = (url: string, fallbackCode: string): string => {
  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split('/').filter(Boolean).pop();
    return segment || `${fallbackCode.toLowerCase()}-document`;
  } catch {
    return `${fallbackCode.toLowerCase()}-document`;
  }
};

const formatTriggerTag = (trigger: string): string => {
  const [scope, rawTerm] = trigger.split(':');
  const term = (rawTerm || trigger).replace(/_/g, ' ');
  if (scope === 'custom_category' || scope === 'custom_subcategory') {
    return `Custom: ${term}`;
  }
  return term;
};

export const ComplianceLicenseCard: React.FC<ComplianceLicenseCardProps> = ({
  item,
  entry,
  disabled = false,
  isExpiringSoon = false,
  isExpired = false,
  validationError,
  onChange,
  onUploadError,
}) => {
  const [instructorOpen, setInstructorOpen] = useState(item.requirementLevel === 'required');

  const isCompleted = Boolean(entry.licenseNumber?.trim() || entry.fileUrl?.trim());
  const isRequired = item.requirementLevel === 'required';

  const updateField = <K extends keyof LicenseEntryState>(
    field: K,
    value: LicenseEntryState[K]
  ) => {
    onChange({
      ...entry,
      [field]: value,
    });
  };

  return (
    <div
      className={cn(
        'rounded-2xl border bg-white p-5 shadow-sm transition-all',
        isExpired
          ? 'border-rose-300 bg-rose-50/20'
          : isRequired
            ? 'border-amber-200/90'
            : 'border-slate-200'
      )}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider',
                isRequired
                  ? 'border border-amber-300 bg-amber-100 text-amber-900'
                  : 'border border-slate-200 bg-slate-100 text-slate-700'
              )}
            >
              {isRequired ? 'Required' : 'Recommended'}
            </span>

            {isCompleted && !isExpired && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Provided
              </span>
            )}

            {isExpired && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                Expired
              </span>
            )}

            {!isExpired && isExpiringSoon && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Expiring within 30 days
              </span>
            )}
          </div>

          <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
          <p className="text-xs font-medium text-slate-500">
            Issuing Authority: <span className="text-slate-700">{item.authority}</span>
          </p>

          {item.triggeredBy?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-slate-400">Triggered by:</span>
              {item.triggeredBy.map((trigger) => (
                <span
                  key={trigger}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700"
                >
                  {formatTriggerTag(trigger)}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setInstructorOpen((prev) => !prev)}
          aria-expanded={instructorOpen}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
        >
          <BookOpen className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          <span>Legal Instructor</span>
          {instructorOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable Legal Instructor Panel */}
      {instructorOpen && (
        <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3.5 text-xs text-slate-700">
          <p className="font-semibold text-amber-950">Why &amp; When This Applies</p>
          <p className="leading-relaxed">{item.instructorSummary}</p>
          {item.thresholdOrExemption && (
            <p className="text-slate-600">
              <span className="font-semibold text-slate-800">Thresholds / Exemptions:</span>{' '}
              {item.thresholdOrExemption}
            </p>
          )}
          {item.renewalCycle && (
            <p className="text-slate-600">
              <span className="font-semibold text-slate-800">Renewal Cycle:</span>{' '}
              {item.renewalCycle}
            </p>
          )}
        </div>
      )}

      {/* Inputs */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <FormInput
            label="License / Registration Number"
            value={entry.licenseNumber || ''}
            onChange={(e) => updateField('licenseNumber', e.target.value)}
            disabled={disabled}
            placeholder={item.formatHint || 'Enter certificate or registration number'}
          />
          {item.formatHint && (
            <p className="mt-1 text-[11px] text-slate-500">Format: {item.formatHint}</p>
          )}
          {validationError && (
            <p className="mt-1 flex items-center gap-1 text-xs text-rose-600" role="alert">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {validationError}
            </p>
          )}
        </div>

        <FormInput
          label="Issuing Authority / Council (Optional override)"
          value={entry.issuingAuthority || ''}
          onChange={(e) => updateField('issuingAuthority', e.target.value)}
          disabled={disabled}
          placeholder={item.authority}
        />

        <CalendarSelect
          mode="date"
          label="Issue Date"
          value={entry.issueDate || ''}
          onChange={(nextDate) => updateField('issueDate', nextDate)}
          disabled={disabled}
        />

        <div className="space-y-2">
          <CalendarSelect
            mode="date"
            label={item.expiryRequired ? 'Expiry / Renewal Date' : 'Expiry Date (if applicable)'}
            value={entry.noExpiry ? '' : entry.expiryDate || ''}
            onChange={(nextDate) => updateField('expiryDate', nextDate)}
            disabled={disabled || Boolean(entry.noExpiry)}
          />
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={Boolean(entry.noExpiry)}
              onChange={(e) =>
                onChange({
                  ...entry,
                  noExpiry: e.target.checked,
                  ...(e.target.checked ? { expiryDate: '' } : {}),
                })
              }
              disabled={disabled}
              className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            Perpetual / No fixed expiry
          </label>
        </div>
      </div>

      {/* Document Upload & Notes */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <FileUploadField
          label="Certificate / License Document (PDF or Image)"
          accept=".pdf,image/*"
          disabled={disabled}
          uploadFolder="openedtrade/sellers/business_docs"
          value={entry.fileUrl || ''}
          previewUrl={entry.fileUrl || undefined}
          buttonLabel="Upload Document"
          onChange={(uploadedUrl) => {
            const url =
              typeof uploadedUrl === 'string'
                ? uploadedUrl
                : Array.isArray(uploadedUrl)
                  ? uploadedUrl[0] || ''
                  : '';
            if (!url) {
              onChange({
                ...entry,
                fileUrl: undefined,
                fileName: undefined,
                fileType: undefined,
              });
              return;
            }
            onChange({
              ...entry,
              fileUrl: url,
              fileName: inferFileNameFromUrl(url, item.code),
              fileType: inferFileTypeFromUrl(url),
              verificationStatus: entry.verificationStatus || 'Pending',
            });
          }}
          onRemove={() =>
            onChange({
              ...entry,
              fileUrl: undefined,
              fileName: undefined,
              fileType: undefined,
            })
          }
          onError={(err) => onUploadError?.(err)}
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Compliance Notes / Exemption Justification
          </label>
          <textarea
            rows={3}
            value={entry.notes || ''}
            onChange={(e) => updateField('notes', e.target.value)}
            disabled={disabled}
            placeholder="Optional notes (e.g., supplier brand NOC reference, turnover exemption details)..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:bg-slate-50"
          />
          {entry.verificationStatus && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              Review Status: <span className="font-semibold text-slate-800">{entry.verificationStatus}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComplianceLicenseCard;

