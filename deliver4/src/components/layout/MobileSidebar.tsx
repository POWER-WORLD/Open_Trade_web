"use client";

import Link from "next/link";
import { X } from "lucide-react";

import type { NavItem } from "@/constants/navigation";
import type { OpsRole } from "@/types/auth";
import ProfileCard from "@/components/layout/ProfileCard";
import StatusSummary, { type StatusSummaryItem } from "@/components/layout/StatusSummary";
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
  return (
    <div className={cn("fixed inset-0 z-40 lg:hidden", open ? "block" : "hidden")}>
      <button
        className="absolute inset-0 h-full w-full bg-black/60"
        onClick={onClose}
        aria-label="Close menu"
      />
      <div className="relative h-full w-80 max-w-[80%] bg-[color:var(--color-ops-900)] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">OpenTrade</p>
            <h2 className="text-lg font-semibold text-slate-100">Ops Console</h2>
          </div>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[color:var(--color-border)]"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)]/80 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Role</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">{roleLabel}</p>
        </div>

        <nav className="mt-6 flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-300 hover:bg-[color:var(--color-ops-800)]"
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
    </div>
  );
}
