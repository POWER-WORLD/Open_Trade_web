"use client";

import { Mail, Phone } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import { useAuthStore } from "@/store/authStore";
import { roleShortLabels } from "@/features/auth/roles";

export default function ProfileCard({ role }: { role: OpsRole }) {
  const profile = useAuthStore((state) => state.profile);

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Assigned Profile</p>
      <p className="mt-1.5 text-sm font-bold text-slate-900">{profile?.name ?? `${roleShortLabels[role]} Specialist`}</p>
      <p className="text-xs text-slate-500 font-mono mt-0.5">{profile?.employeeId ?? "Employee ID pending"}</p>
      <div className="mt-4 space-y-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Mail className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span className="truncate">{profile?.email || "ops@openedtrade"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span className="truncate">{profile?.shop_name || profile?.shop_id || "Shop linked"}</span>
        </div>
      </div>
    </div>
  );
}
