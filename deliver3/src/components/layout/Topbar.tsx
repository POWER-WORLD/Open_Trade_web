"use client";

import { Bell, Menu, Search } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import TaskStatusIndicator from "@/components/layout/TaskStatusIndicator";
import { useAuthStore } from "@/store/authStore";

interface TopbarProps {
  role: OpsRole;
  roleLabel: string;
  onOpenSidebar: () => void;
}

export default function Topbar({ role, roleLabel, onOpenSidebar }: TopbarProps) {
  const profile = useAuthStore((state) => state.profile);
  const fallbackName = role === "delivery-agent" ? "Delivery Agent" : "Service Executor";
  const searchPlaceholder = role === "delivery-agent" ? "Search deliveries, routes, or IDs" : "Search services, sessions, or IDs";

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/90 px-5 py-4 backdrop-blur lg:px-8">
      <div className="flex items-center gap-3">
        <button
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] text-slate-200 lg:hidden"
          onClick={onOpenSidebar}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{roleLabel}</p>
          <h1 className="text-lg font-semibold text-slate-100">Welcome, {profile?.name ?? fallbackName}</h1>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-end gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] px-4 py-2 text-sm text-slate-300 lg:flex">
          <Search className="h-4 w-4 text-slate-400" />
          <span>{searchPlaceholder}</span>
        </div>
        <TaskStatusIndicator role={role} />
        <button className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] text-slate-200">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[color:var(--color-accent)]" />
        </button>
      </div>
    </header>
  );
}
