"use client";

import { Bell, Menu, Search } from "lucide-react";

import type { OpsRole } from "@/types/auth";
import TaskStatusIndicator from "@/components/layout/TaskStatusIndicator";
import { useAuthStore } from "@/store/authStore";

interface TopbarProps {
  role: OpsRole;
  roleLabel: string;
  activeCount: number;
  activeLabel: string;
  onOpenSidebar: () => void;
}

export default function Topbar({ role, roleLabel, activeCount, activeLabel, onOpenSidebar }: TopbarProps) {
  const profile = useAuthStore((state) => state.profile);
  const fallbackName = role === "delivery-agent" ? "Delivery Agent" : "Service Executor";
  const searchPlaceholder = role === "delivery-agent" ? "Search deliveries, routes, or IDs..." : "Search services, sessions, or IDs...";

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur lg:px-8 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 lg:hidden hover:bg-slate-100"
          onClick={onOpenSidebar}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] font-extrabold text-slate-400">{roleLabel}</p>
          <h1 className="text-lg font-extrabold text-slate-900">Welcome, {profile?.name ?? fallbackName}</h1>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-end gap-3">
        <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 lg:flex w-72">
          <Search className="h-4 w-4 text-slate-400" />
          <span className="text-xs text-slate-400">{searchPlaceholder}</span>
        </div>
        <TaskStatusIndicator activeCount={activeCount} label={activeLabel} />
        <button className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-slate-900 ring-2 ring-white" />
        </button>
      </div>
    </header>
  );
}
