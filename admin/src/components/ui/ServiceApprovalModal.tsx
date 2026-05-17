"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

interface ServiceApprovalModalProps {
  open: boolean;
  onClose: () => void;
  onApprove: (payload: { password: string; assignedZones: string[]; assignedCategories: string[] }) => Promise<void> | void;
  defaultZones?: string[];
  defaultCategories?: string[];
}

function passwordStrength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0-4
}

export default function ServiceApprovalModal({ open, onClose, onApprove, defaultZones = [], defaultCategories = [] }: ServiceApprovalModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [categories, setCategories] = useState<string[]>(defaultCategories);
  const [zones, setZones] = useState<string[]>(defaultZones);
  const [submitting, setSubmitting] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const strength = useMemo(() => passwordStrength(password), [password]);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  const toggleItem = (arr: string[], set: (s: string[]) => void, val: string) => {
    if (arr.includes(val)) set(arr.filter(a => a !== val)); else set([...arr, val]);
  };

  const canSubmit = () => {
    return strength >= 2 && password === confirmPassword && categories.length > 0 && zones.length > 0;
  };

  const regions = ['North', 'South', 'East', 'West', 'Central'];
  const sampleCategories = ['Plumbing', 'Electrical', 'AC Repair', 'Carpentry'];

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl bg-slate-900 rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-100">Approve Application</h3>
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
            <label className="text-sm text-slate-300">Assign Categories</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {sampleCategories.map(c => (
                <button key={c} type="button" aria-pressed={categories.includes(c)} onClick={() => toggleItem(categories, setCategories, c)} className={`px-3 py-1 rounded-full text-sm border focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${categories.includes(c) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-300">Assign Work Zones</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {regions.map(r => (
                <button key={r} type="button" aria-pressed={zones.includes(r)} onClick={() => toggleItem(zones, setZones, r)} className={`px-3 py-1 rounded-full text-sm border focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${zones.includes(r) ? 'bg-green-600 text-white border-green-600' : 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded bg-slate-700 text-slate-200">Cancel</button>
          <button disabled={submitting || strength < 2 || categories.length === 0 || zones.length === 0} onClick={async () => {
            setSubmitting(true);
            try { await onApprove({ password, assignedZones: zones, assignedCategories: categories }); onClose(); } finally { setSubmitting(false); }
          }} className="px-4 py-2 rounded bg-indigo-600 text-white disabled:opacity-50">{submitting ? 'Approving...' : 'Approve'}</button>
        </div>
      </div>
    </div>
  );
}
