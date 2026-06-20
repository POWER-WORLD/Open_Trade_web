"use client";

import { Mail, Phone } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import { useAuthStore } from "@/store/authStore";
import { roleShortLabels } from "@/features/auth/roles";

export default function ProfileCard({ role }: { role: OpsRole }) {
  const profile = useAuthStore((state) => state.profile);

  return (
    <div className="mt-6 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)]/70 px-4 py-4">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Assigned profile</p>
      <p className="mt-2 text-sm font-semibold text-slate-100">{profile?.name ?? `${roleShortLabels[role]} Specialist`}</p>
      <p className="text-xs text-slate-400">{profile?.employeeId ?? "Employee ID pending"}</p>
      <div className="mt-4 space-y-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Mail className="h-3.5 w-3.5" />
          <span>{profile ? `${profile.employeeId.toLowerCase()}@openedtrade` : "ops@openedtrade"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-3.5 w-3.5" />
          <span>Secure line enabled</span>
        </div>
      </div>
    </div>
  );
}
