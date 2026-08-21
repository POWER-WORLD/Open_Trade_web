"use client";

import Link from "next/link";
import { X, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import type { NavItem } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import type { OpsRole } from "@/types/auth";
import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
  role: OpsRole;
  roleLabel: string;
  navItems: NavItem[];
  summary: StatusSummaryItem[];
}

export default function MobileSidebar({ open, onClose, role, roleLabel, navItems, summary }: MobileSidebarProps) {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);

  function handleLogout() {
    logout();
    router.replace(ROUTES.login);
  }

  return (
    <div className={cn("fixed inset-0 z-40 lg:hidden", open ? "block" : "hidden")}>
      <button
        className="absolute inset-0 h-full w-full bg-slate-900/60 backdrop-blur-xs"
        onClick={onClose}
        aria-label="Close menu"
      />
      <div className="relative h-full w-80 max-w-[85%] bg-white p-6 shadow-2xl border-r border-slate-200 flex flex-col justify-between overflow-y-auto">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] font-extrabold text-slate-400">openedtrade</p>
              <h2 className="text-lg font-extrabold text-slate-900">Ops Console</h2>
            </div>
            <button
              className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">Active Role</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{roleLabel}</p>
          </div>

          <nav className="mt-6 flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-900 hover:text-white transition-all duration-200"
                  onClick={onClose}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <StatusSummary items={summary} />
          <ProfileCard role={role} />
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-900 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
}
