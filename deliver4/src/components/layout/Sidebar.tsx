"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

import type { NavItem } from "@/constants/navigation";
import type { OpsRole } from "@/types/auth";
import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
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

  return (
    <aside className="hidden w-72 flex-shrink-0 border-r border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/80 px-5 py-6 lg:flex lg:flex-col">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-slate-400">OpenTrade</p>
          <h2 className="text-lg font-semibold text-slate-100">Ops Console</h2>
        </div>
        <Sparkles className="h-5 w-5 text-[color:var(--color-brand)]" />
      </div>

      <div className="mt-6 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)]/80 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Role</p>
        <p className="mt-2 text-sm font-semibold text-slate-100">{roleLabel}</p>
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-2">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                active
                  ? "bg-[color:var(--color-brand)]/20 text-[color:var(--color-brand)]"
                  : "text-slate-300 hover:bg-[color:var(--color-ops-800)]"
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
    </aside>
  );
}
