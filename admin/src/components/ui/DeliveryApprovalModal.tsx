"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

interface DeliveryApprovalModalProps {
  open: boolean;
  onClose: () => void;
  onApprove: (payload: { password: string; assignedRegions: string[]; reviewNotes?: string }) => Promise<void> | void;
  defaultRegions?: string[];
}

function passwordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0-4
}

export default function DeliveryApprovalModal({ open, onClose, onApprove, defaultRegions = [] }: DeliveryApprovalModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regions, setRegions] = useState<string[]>(defaultRegions);
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const strength = useMemo(() => passwordStrength(password), [password]);

  useEffect(() => {
    if (open) closeButtonRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const toggleRegion = (val: string) => {
    if (regions.includes(val)) setRegions(regions.filter(r => r !== val)); else setRegions([...regions, val]);
  };

  const allRegions = ['North', 'South', 'East', 'West', 'Central', 'Northeast', 'Northwest'];

  const canSubmit = () => {
    return strength >= 2 && password === confirmPassword && regions.length > 0;
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl bg-slate-900 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-100">Approve Delivery Agent</h3>
          <button ref={closeButtonRef} onClick={onClose} aria-label="Close" className="text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded">✕</button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="text-sm text-slate-300">Temporary Password</label>
            <input autoComplete="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full mt-2 px-3 py-2 rounded bg-slate-800 text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" />
            <div className="mt-2 flex items-center gap-3">
              <div className={`h-2 flex-1 rounded ${strength >= 1 ? 'bg-red-500' : 'bg-slate-700'}`} style={{ width: `${(strength/4)*100}%` }} />
              <div className="text-xs text-slate-400">Strength: {strength}/4</div>
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-300">Confirm Password</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full mt-2 px-3 py-2 rounded bg-slate-800 text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" />
          </div>

          <div>
            <label className="text-sm text-slate-300">Assign Regions</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {allRegions.map(r => (
                <label key={r} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={regions.includes(r)} onChange={() => toggleRegion(r)} className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-indigo-600 cursor-pointer" />
                  <span className="text-slate-300">{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-300">Review Notes (optional)</label>
            <textarea value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} className="w-full mt-2 px-3 py-2 rounded bg-slate-800 text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" rows={3} />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded bg-slate-700 text-slate-200">Cancel</button>
          <button disabled={submitting || !canSubmit()} onClick={async () => {
            setSubmitting(true);
            try { await onApprove({ password, assignedRegions: regions, reviewNotes }); onClose(); } finally { setSubmitting(false); }
          }} className="px-4 py-2 rounded bg-indigo-600 text-white disabled:opacity-50">{submitting ? 'Approving...' : 'Approve'}</button>
        </div>
      </div>
    </div>
  );
}
