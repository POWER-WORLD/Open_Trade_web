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
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white border border-zinc-200 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">Approve Application</h3>
          <button ref={closeButtonRef} onClick={onClose} aria-label="Close" className="text-zinc-400 hover:text-zinc-900 p-1 rounded-lg hover:bg-zinc-100 transition-colors">✕</button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Temporary Password</label>
            <input autoComplete="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
            <div className="mt-2 flex items-center gap-3">
              <div className={`h-2 flex-1 rounded-full ${strength >= 1 ? 'bg-zinc-900' : 'bg-zinc-200'}`} style={{ width: `${(strength/4)*100}%` }} />
              <div className="text-xs font-medium text-zinc-500">Strength: {strength}/4</div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Confirm Password</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-200 bg-white text-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Assign Categories</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {sampleCategories.map(c => (
                <button key={c} type="button" aria-pressed={categories.includes(c)} onClick={() => toggleItem(categories, setCategories, c)} className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${categories.includes(c) ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Assign Work Zones</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {regions.map(r => (
                <button key={r} type="button" aria-pressed={zones.includes(r)} onClick={() => toggleItem(zones, setZones, r)} className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${zones.includes(r) ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium rounded-xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition-colors">Cancel</button>
          <button disabled={submitting || strength < 2 || categories.length === 0 || zones.length === 0} onClick={async () => {
            setSubmitting(true);
            try { await onApprove({ password, assignedZones: zones, assignedCategories: categories }); onClose(); } finally { setSubmitting(false); }
          }} className="px-4 py-2 text-sm font-medium rounded-xl bg-zinc-900 text-white hover:bg-black transition-colors disabled:opacity-50">{submitting ? 'Approving...' : 'Approve'}</button>
        </div>
      </div>
    </div>
  );
}
