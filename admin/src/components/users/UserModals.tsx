"use client";

import { AlertCircle, AlertTriangle, CheckCircle, Shield, X } from 'lucide-react';
import type { AccountStatus, UserRole } from './types';

export interface DeleteUserModalProps {
  open: boolean;
  userId: string;
  fullName: string;
  confirmationText: string;
  isDeleting: boolean;
  onChangeConfirmationText: (val: string) => void;
  onClose: () => void;
  onConfirmDelete: () => void;
}

/**
 * Double-confirmation modal for permanent user account deletion.
 */
export function DeleteUserModal({
  open,
  userId,
  fullName,
  confirmationText,
  isDeleting,
  onChangeConfirmationText,
  onClose,
  onConfirmDelete,
}: DeleteUserModalProps) {
  if (!open) return null;

  const isConfirmed = confirmationText.trim().toUpperCase() === 'DELETE';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-zinc-900">Delete User Account?</h3>
            <p className="text-xs text-zinc-500">This action is permanent and irreversible.</p>
          </div>
        </div>

        <div className="rounded-xl border border-red-100 bg-red-50/60 p-3.5 text-xs text-red-800 space-y-2">
          <p className="font-semibold">You are about to permanently delete:</p>
          <p className="font-medium text-zinc-900">
            {fullName} ({userId})
          </p>
          <p className="text-[11px] text-red-700">
            All PostgreSQL identity records, authentication credentials, and MongoDB storefront documents will be permanently removed.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-zinc-700 mb-1.5 uppercase tracking-wider">
            Type DELETE to confirm:
          </label>
          <input
            type="text"
            value={confirmationText}
            onChange={(e) => onChangeConfirmationText(e.target.value)}
            placeholder="DELETE"
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            disabled={isDeleting || !isConfirmed}
            className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all cursor-pointer ${
              isConfirmed ? 'bg-red-600 hover:bg-red-700 shadow-xs' : 'bg-zinc-300 cursor-not-allowed'
            }`}
          >
            {isDeleting ? 'Deleting...' : 'Permanently Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

const STATUS_OPTIONS: Array<{
  value: AccountStatus;
  label: string;
  desc: string;
  color: string;
  dot: string;
}> = [
  {
    value: 'active',
    label: 'Active (Unlocked)',
    desc: 'Full access to portal, operations & transactions',
    color: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    dot: 'bg-emerald-600',
  },
  {
    value: 'inactive',
    label: 'Inactive (Deactivated)',
    desc: 'Login blocked & catalog/orders frozen',
    color: 'border-zinc-300 bg-zinc-50 text-zinc-900',
    dot: 'bg-zinc-500',
  },
  {
    value: 'suspended',
    label: 'Suspended (Policy Hold)',
    desc: 'Temporary administrative hold on operations',
    color: 'border-amber-300 bg-amber-50 text-amber-900',
    dot: 'bg-amber-600',
  },
  {
    value: 'banned',
    label: 'Banned (Blocked)',
    desc: 'Permanent restriction from all platforms',
    color: 'border-red-300 bg-red-50 text-red-900',
    dot: 'bg-red-600',
  },
];

export interface UserStatusModalProps {
  open: boolean;
  userId: string;
  fullName: string;
  userRole: UserRole;
  isSeller: boolean;
  targetStatus: AccountStatus;
  statusReason: string;
  isUpdatingStatus: boolean;
  onSelectStatus: (status: AccountStatus) => void;
  onChangeReason: (reason: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Account governance status selector modal with operational enforcement preview.
 */
export function UserStatusModal({
  open,
  userId,
  fullName,
  userRole,
  isSeller,
  targetStatus,
  statusReason,
  isUpdatingStatus,
  onSelectStatus,
  onChangeReason,
  onClose,
  onConfirm,
}: UserStatusModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900">Manage Account Status</h3>
              <p className="text-xs text-zinc-500">
                Governance for {fullName || userId} ({userRole})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status Option Radios */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider">
            Select Account Status
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectStatus(opt.value)}
                className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  targetStatus === opt.value
                    ? `${opt.color} ring-2 ring-zinc-900 shadow-xs font-semibold`
                    : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${opt.dot}`} />
                    {opt.label}
                  </span>
                  {targetStatus === opt.value && <CheckCircle className="h-3.5 w-3.5 text-zinc-900 shrink-0" />}
                </div>
                <span className="text-[10px] text-zinc-500 line-clamp-2 leading-tight">
                  {opt.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Operational Impact Summary */}
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-1.5">
          <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-zinc-600" />
            Operational Enforcement Impact:
          </p>
          <div className="text-[11px] text-zinc-600 space-y-1">
            {isSeller ? (
              targetStatus === 'active' ? (
                <p>• Storefront will be published (`shop_status: active`). Products and services will appear in Buyer2 search feeds. Seller will be allowed to log in and fulfill orders.</p>
              ) : (
                <p>• Storefront will be marked inactive. Products and services will be automatically hidden from buyer marketplace search. Seller portal login will be blocked (403).</p>
              )
            ) : targetStatus === 'active' ? (
              <p>• Buyer will be permitted to log in, add products/services to cart, checkout orders, and submit service booking requests.</p>
            ) : (
              <p>• Buyer login will be blocked (403). Cart additions, order checkouts, and service bookings will be rejected with HTTP 403 Forbidden.</p>
            )}
          </div>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">
            Administrative Reason / Audit Note (Optional)
          </label>
          <textarea
            rows={2}
            value={statusReason}
            onChange={(e) => onChangeReason(e.target.value)}
            placeholder="e.g. Account suspended due to policy investigation, or reactivated after verification..."
            className="w-full rounded-xl border border-zinc-200 p-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
          />
        </div>

        {/* Modal Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isUpdatingStatus}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-all cursor-pointer shadow-xs"
          >
            {isUpdatingStatus ? 'Applying Change...' : `Confirm & Apply ${targetStatus.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}

