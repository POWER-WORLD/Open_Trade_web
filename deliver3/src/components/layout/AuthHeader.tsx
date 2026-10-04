"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, LogIn, UserPlus, Search } from "lucide-react";
import { APP_NAME } from "@/constants/brand";
import { cn } from "@/lib/utils";

interface NavigationItem {
  readonly label: string;
  readonly href: string;
  readonly icon: React.ComponentType<{ className?: string }>;
}

const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: "Sign In", href: "/login", icon: LogIn },
  { label: "Apply / Register", href: "/register", icon: UserPlus },
  { label: "Track Status", href: "/track", icon: Search }
];

export default function AuthHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-md transition-all">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          href="/login"
          className="group flex items-center gap-3 transition-opacity hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-md shadow-slate-900/10 transition-transform duration-200 group-hover:scale-105">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                {APP_NAME}
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                Ops
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              Workforce Operations Console
            </span>
          </div>
        </Link>

        {/* Center / Right Nav Pills */}
        <nav className="flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1 shadow-xs">
          {NAVIGATION_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href === "/login" && pathname === "/") ||
              (item.href === "/register" && pathname === "/apply");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 sm:px-4 sm:py-2",
                  isActive
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-3.5 w-3.5", isActive ? "text-emerald-400" : "text-slate-500")} />
                <span className={cn(item.href !== "/login" && "hidden sm:inline")}>
                  {item.label}
                </span>
                {item.href === "/login" && <span className="sm:inline">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Live Operational Health Badge */}
        <div className="hidden items-center gap-2 rounded-full border border-emerald-200/60 bg-emerald-50/80 px-3 py-1 text-xs font-semibold text-emerald-800 lg:flex">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
            Fleet Portal Live
          </span>
        </div>
      </div>
    </header>
  );
}
