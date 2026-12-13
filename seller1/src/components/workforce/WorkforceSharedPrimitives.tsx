'use client';

import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { cn } from '@/lib/utils';
import BaseModal from '@/components/common/BaseModal';
import { Button } from '@/components/ui/button';
import type {
  TemporaryPasswordIssuance,
  WorkforceRole,
} from '@/services/workforceService';
import { WORKFORCE_ROLE_CONFIG } from '@/components/workforce/workforceConfig';

// ─── Credential Status Badge ──────────────────────────────────────────────────

export const WorkforceCredentialBadge: React.FC<{
  credentialStatus: 'active' | 'temp_pending' | 'revoked';
}> = ({ credentialStatus }) => {
  if (credentialStatus === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        Access Revoked
      </span>
    );
  }
  if (credentialStatus === 'temp_pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <KeyRound className="h-3 w-3" aria-hidden="true" />
        Temp Password Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      Password Active
    </span>
  );
};

// ─── Single-Use Temporary Password Banner ─────────────────────────────────────

export const TemporaryPasswordBanner: React.FC<{
  issuance: TemporaryPasswordIssuance | null;
  onDismiss: () => void;
}> = ({ issuance, onDismiss }) => {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!issuance) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(issuance.temporaryPassword);
      setCopied(true);
      toast.success('Single-use temporary password copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  return (
    <div
      role="status"
      className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-amber-50/60 p-4 shadow-sm"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Single-Use Temporary Password Issued — {issuance.workerName}
              </h3>
              <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                {issuance.workerId}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                <MailCheck className="h-3 w-3" aria-hidden="true" />
                {issuance.deliveryChannelLabel}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Valid for <strong>one login only</strong> on Deliver3 ({issuance.email}). Worker is forced to set a permanent password immediately after first login.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-slate-900 shadow-inner">
            <span>{revealed ? issuance.temporaryPassword : '••••••••••••'}</span>
            <button
              type="button"
              onClick={() => setRevealed((prev) => !prev)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label={revealed ? 'Hide temporary password' : 'Show temporary password'}
            >
              {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleCopy} className="rounded-xl gap-1.5">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Password'}
          </Button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss temporary password banner"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Single-Use Temporary Password Issuance Modal ──────────────────────────────

export const TemporaryPasswordModal: React.FC<{
  issuance: TemporaryPasswordIssuance | null;
  onClose: () => void;
}> = ({ issuance, onClose }) => {
  const [revealed, setRevealed] = useState(true);
  const [copiedKey, setCopiedKey] = useState<'pwd' | 'bundle' | null>(null);

  if (!issuance) return null;

  const cfg = WORKFORCE_ROLE_CONFIG[issuance.role];

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(issuance.temporaryPassword);
      setCopiedKey('pwd');
      toast.success('Temporary password copied');
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error('Failed to copy password');
    }
  };

  const handleCopyBundle = async () => {
    const summary = [
      `OpenedTrade ${cfg.singularTitle} Onboarding Credentials`,
      `Name: ${issuance.workerName}`,
      `${cfg.workerIdLabel}: ${issuance.workerId}`,
      `Login Email: ${issuance.email}`,
      `Single-Use Temporary Password: ${issuance.temporaryPassword}`,
      `Note: Log in once on Deliver3 and set your permanent password immediately.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedKey('bundle');
      toast.success('Full login details copied');
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error('Failed to copy credentials');
    }
  };

  return (
    <BaseModal
      isOpen={Boolean(issuance)}
      onClose={onClose}
      title="Onboarding Credential Issued"
      description={`${cfg.singularTitle} verified and provisioned for Deliver3 login`}
      icon={KeyRound}
      iconColorClass="bg-emerald-50 text-emerald-700"
      maxWidthClass="max-w-lg"
      actions={
        <div className="flex w-full items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={handleCopyBundle} className="rounded-xl gap-1.5">
            {copiedKey === 'bundle' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            Copy All Details
          </Button>
          <Button type="button" onClick={onClose} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-900">Worker Provisioned</span>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Verified & Active
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 text-slate-700">
            <div>
              <span className="text-[11px] text-slate-500 block">Full Name</span>
              <span className="font-bold text-slate-900">{issuance.workerName}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">{cfg.workerIdLabel}</span>
              <span className="font-mono font-bold text-slate-900">{issuance.workerId}</span>
            </div>
            <div className="col-span-2">
              <span className="text-[11px] text-slate-500 block">Deliver3 Login Email</span>
              <span className="font-semibold text-slate-900">{issuance.email}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900">Single-Use Temporary Password</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
              <MailCheck className="h-3 w-3" />
              {issuance.deliveryChannelLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center justify-between rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-slate-900">
              <span className="select-all">{revealed ? issuance.temporaryPassword : '••••••••••••'}</span>
              <button
                type="button"
                onClick={() => setRevealed((prev) => !prev)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label={revealed ? 'Hide password' : 'Reveal password'}
              >
                {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button
              type="button"
              onClick={handleCopyPassword}
              variant="outline"
              className="rounded-xl gap-1.5 py-5"
            >
              {copiedKey === 'pwd' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              Copy
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900 space-y-1">
          <p className="font-bold">Single-Use Security Policy</p>
          <p>
            This temporary password works for <strong>one login only</strong>. Once the worker signs in on Deliver3, they are forced to create a permanent password and this temporary credential is permanently invalidated.
          </p>
        </div>
      </div>
    </BaseModal>
  );
};

// ─── Shared KPI Card Grid ─────────────────────────────────────────────────────

export interface WorkforceKpiItem {
  id: string;
  label: string;
  value: string | number;
  helper?: string;
  icon: React.ComponentType<{ className?: string }>;
  toneClass?: string;
  iconBgClass?: string;
}

export const WorkforceKpiGrid: React.FC<{
  items: WorkforceKpiItem[];
  columnsClass?: string;
}> = ({ items, columnsClass = 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' }) => {
  return (
    <div className={cn('grid gap-3.5', columnsClass)}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.id}
            className={cn(
              'rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-shadow hover:shadow-md flex items-center justify-between gap-3',
              item.toneClass
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 truncate text-2xl font-extrabold tracking-tight text-slate-900">
                {item.value}
              </p>
              {item.helper && (
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.helper}</p>
              )}
            </div>
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                item.iconBgClass || 'bg-slate-100 text-slate-700'
              )}
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── Shared Pagination Controls ───────────────────────────────────────────────

export const WorkforcePagination: React.FC<{
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}> = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      <button
        type="button"
        aria-label="Previous page"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage <= 1}
        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="px-3 text-xs font-semibold text-slate-600">
        Page {currentPage} of {totalPages}
      </span>
      <button
        type="button"
        aria-label="Next page"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage >= totalPages}
        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
