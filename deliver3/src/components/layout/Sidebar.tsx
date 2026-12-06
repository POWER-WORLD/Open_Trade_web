"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import type { NavItem } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { useAuthStore } from "@/store/authStore";
import type { OpsRole } from "@/types/auth";
import { cn } from "@/lib/utils";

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

  const dashboardHref =
    role === "delivery-agent" ? ROUTES.delivery.dashboard : ROUTES.executor.dashboard;

  function handleLogout() {
    logout();
    router.replace(ROUTES.login);
  }

  return (
    <aside className="hidden w-72 flex-shrink-0 border-r border-slate-200 bg-white px-5 py-6 shadow-xs lg:flex lg:flex-col">
      <div className="flex items-center justify-between border-b border-slate-100 pb-5">
        <OpenedTradeLogo
          size="md"
          href={dashboardHref}
          showTagline
          tagline="Workforce Ops Console"
        />
      </div>

      <div className="mt-5 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-700">
          Active Role
        </p>
        <p className="mt-1 text-sm font-bold text-slate-900">{roleLabel}</p>
      </div>

      <nav aria-label="Operations console navigation" className="mt-6 flex flex-1 flex-col gap-1.5">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
                active
                  ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                  : "border-transparent text-slate-700 hover:border-amber-200 hover:bg-amber-50/70 hover:text-amber-950"
              )}
              onClick={onClose}
            >
              <Icon
                className={cn("h-4 w-4", active ? "text-slate-950" : "text-slate-500")}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <StatusSummary items={summary} />
      <ProfileCard role={role} />

      <button
        type="button"
        onClick={handleLogout}
        className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        <span>Log out</span>
      </button>
    </aside>
  );
}
