"use client";

import type { ReactNode } from "react";
import { useCallback } from "react";

import MobileSidebar from "@/components/layout/MobileSidebar";
import NotificationRail, { type NotificationRailItem } from "@/components/layout/NotificationRail";
import Sidebar from "@/components/layout/Sidebar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import type { StatusSummaryItem } from "@/components/layout/StatusSummary";
import Topbar from "@/components/layout/Topbar";
import type { NavItem } from "@/constants/navigation";
import { roleLabels } from "@/features/auth/roles";
import { useUiStore } from "@/store/uiStore";
import type { OpsRole } from "@/types/auth";

interface AppShellProps {
  role: OpsRole;
  navItems: NavItem[];
  summary: StatusSummaryItem[];
  activeCount: number;
  activeLabel: string;
  notificationTitle: string;
  notificationItems: NotificationRailItem[];
  children: ReactNode;
}

export default function AppShell({
  role,
  navItems,
  summary,
  activeCount,
  activeLabel,
  notificationTitle,
  notificationItems,
  children,
}: AppShellProps) {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const openSidebar = useCallback(() => setSidebarOpen(true), [setSidebarOpen]);
  const closeSidebar = useCallback(() => setSidebarOpen(false), [setSidebarOpen]);

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900 antialiased selection:bg-amber-100 selection:text-slate-950">
      <div className="flex min-h-screen">
        <Sidebar
          role={role}
          roleLabel={roleLabels[role]}
          navItems={navItems}
          summary={summary}
          onClose={closeSidebar}
        />

        <div className="flex min-h-screen flex-1 flex-col">
          <Topbar
            role={role}
            roleLabel={roleLabels[role]}
            activeCount={activeCount}
            activeLabel={activeLabel}
            onOpenSidebar={openSidebar}
          />

          <div className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col gap-6 px-4 pb-10 pt-6 lg:flex-row lg:items-start lg:px-6 xl:px-8">
            <main id="main-content" className="min-w-0 flex-1 space-y-6">
              {children}
            </main>
            <aside className="w-full lg:sticky lg:top-24 lg:max-w-sm">
              <NotificationRail title={notificationTitle} items={notificationItems} />
            </aside>
          </div>

          <SiteFooter role={role} />
        </div>
      </div>

      <MobileSidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        navItems={navItems}
        role={role}
        roleLabel={roleLabels[role]}
        summary={summary}
      />
    </div>
  );
}
