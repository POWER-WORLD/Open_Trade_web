"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Menu, Search, User } from "lucide-react";

import TaskStatusIndicator from "@/components/layout/TaskStatusIndicator";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { ROUTES } from "@/constants/routes";
import { useAuthStore } from "@/store/authStore";
import type { OpsRole } from "@/types/auth";
import { cn } from "@/lib/utils";

interface TopbarProps {
  role: OpsRole;
  roleLabel: string;
  activeCount: number;
  activeLabel: string;
  onOpenSidebar: () => void;
}

export default function Topbar({
  role,
  roleLabel,
  activeCount,
  activeLabel,
  onOpenSidebar,
}: TopbarProps) {
  const profile = useAuthStore((state) => state.profile);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isDelivery = role === "delivery-agent";
  const fallbackName = isDelivery ? "Delivery Agent" : "Service Executor";
  const searchPlaceholder = isDelivery
    ? "Search deliveries, routes, or IDs..."
    : "Search services, sessions, or IDs...";
  const dashboardHref = isDelivery ? ROUTES.delivery.dashboard : ROUTES.executor.dashboard;
  const notificationsHref = isDelivery
    ? ROUTES.delivery.notifications
    : ROUTES.executor.notifications;
  const profileHref = isDelivery ? ROUTES.delivery.profile : ROUTES.executor.profile;
  const searchHref = isDelivery ? ROUTES.delivery.orders : ROUTES.executor.services;

  return (
    <header
      role="banner"
      className={cn(
        "sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 text-slate-800 backdrop-blur-md transition-shadow duration-200",
        isScrolled ? "shadow-md" : "shadow-xs"
      )}
    >
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:flex-nowrap lg:gap-4 lg:px-6 xl:px-8">
        {/* Left: Mobile Logo + Menu Toggle / Desktop Role Welcome */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 lg:hidden"
            onClick={onOpenSidebar}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="lg:hidden">
            <OpenedTradeLogo size="sm" href={dashboardHref} />
          </div>

          <div className="hidden lg:block">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-600">
              {roleLabel}
            </p>
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Welcome, {profile?.name ?? fallbackName}
            </h1>
          </div>
        </div>

        {/* Center: Search Bar matching buyer2 NavbarSearch */}
        <Link
          href={searchHref}
          className="hidden max-w-md flex-1 items-center overflow-hidden rounded-2xl border border-slate-300 bg-white text-sm text-slate-700 shadow-xs transition-all hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 lg:flex"
        >
          <span className="flex-1 truncate px-4 py-2 text-xs text-slate-400 sm:text-sm">
            {searchPlaceholder}
          </span>
          <span className="flex min-w-[44px] items-center justify-center bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3.5 py-2.5 text-slate-950">
            <Search className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>

        {/* Right: Operational Indicator, Notifications, Profile Pill */}
        <div className="flex items-center justify-end gap-2.5 xl:gap-3.5">
          <TaskStatusIndicator activeCount={activeCount} label={activeLabel} />

          <Link
            href={notificationsHref}
            aria-label="View notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-700 transition-all hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
          </Link>

          <Link
            href={profileHref}
            className="hidden items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-1.5 text-slate-800 transition-all hover:border-amber-200 hover:bg-amber-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:flex"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="text-left leading-tight">
              <div className="text-[11px] font-medium text-slate-500">
                {profile?.employeeId ?? "Verified"}
              </div>
              <div className="text-xs font-bold text-slate-900">
                {profile?.name ?? fallbackName}
              </div>
            </div>
          </Link>
        </div>
      </div>
    </header>
  );
}
