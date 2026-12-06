"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, X } from "lucide-react";

import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import type { NavItem } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { useAuthStore } from "@/store/authStore";
import type { OpsRole } from "@/types/auth";
import { cn } from "@/lib/utils";

interface MobileSidebarProps {
  open: boolean;
  onClose: () => void;
  role: OpsRole;
  roleLabel: string;
  navItems: NavItem[];
  summary: StatusSummaryItem[];
}

export default function MobileSidebar({
  open,
  onClose,
  role,
  roleLabel,
  navItems,
  summary,
}: MobileSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);

  function handleLogout() {
    logout();
    router.replace(ROUTES.login);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
      className={cn("fixed inset-0 z-[70] lg:hidden", open ? "block" : "hidden")}
    >
      <button
        type="button"
        className="absolute inset-0 h-full w-full bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close menu"
      />
      <div className="relative flex h-full w-[86%] max-w-[360px] flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white shadow-2xl">
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <OpenedTradeLogo size="sm" href="" />
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50 hover:text-amber-700"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3.5 text-slate-950">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80">
              Active Role
            </p>
            <p className="mt-0.5 text-sm font-black">{roleLabel}</p>
          </div>

          <div className="p-5">
            <nav className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const active = pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition-all duration-150",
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
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 p-5">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
