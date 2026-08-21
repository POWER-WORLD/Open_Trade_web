"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Sparkles } from "lucide-react";

import type { NavItem } from "@/constants/navigation";
import type { OpsRole } from "@/types/auth";
import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
import { ROUTES } from "@/constants/routes";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface SidebarProps {
  role: OpsRole;
  roleLabel: string;
  navItems: NavItem[];
  summary: StatusSummaryItem[];
  onClose?: () => void;
}

export default function Sidebar({ role, roleLabel, navItems, summary, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);

  function handleLogout() {
    logout();
    router.replace(ROUTES.login);
  }

  return (
    <aside className="hidden w-72 flex-shrink-0 border-r border-slate-200 bg-white px-5 py-6 lg:flex lg:flex-col shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.32em] font-extrabold text-slate-400">openedtrade</p>
          <h2 className="text-lg font-extrabold text-slate-900">Ops Console</h2>
        </div>
        <Sparkles className="h-5 w-5 text-slate-900" />
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">Active Role</p>
        <p className="mt-1 text-sm font-bold text-slate-900">{roleLabel}</p>
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-1.5">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200",
                active
                  ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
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

      <button
        type="button"
        onClick={handleLogout}
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 transition-all hover:bg-slate-900 hover:text-white hover:border-slate-900"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </button>
    </aside>
  );
}
