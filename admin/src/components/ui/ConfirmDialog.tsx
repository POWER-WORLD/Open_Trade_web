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
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-2xl p-6 shadow-xl">
        <h3 className="text-lg font-bold text-zinc-900">{title}</h3>
        {description && <p className="text-zinc-500 text-sm mt-2">{description}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm rounded-xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200 font-medium transition-colors">Cancel</button>
          <button ref={confirmRef} onClick={onConfirm} className="px-4 py-2 text-sm rounded-xl bg-zinc-900 text-white hover:bg-black font-medium transition-colors">Confirm</button>
        </div>
      </div>
    </div>
  );
}
