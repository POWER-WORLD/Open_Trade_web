"use client";

import { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  description?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmDialog({ open, title = 'Confirm', description, onConfirm, onCancel }: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) confirmRef.current?.focus();
  }, [open]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md bg-slate-900 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-slate-100">{title}</h3>
        {description && <p className="text-slate-400 mt-2">{description}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 rounded bg-slate-700 text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Cancel</button>
          <button ref={confirmRef} onClick={onConfirm} className="px-4 py-2 rounded bg-red-600 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400">Confirm</button>
        </div>
      </div>
    </div>
  );
}
