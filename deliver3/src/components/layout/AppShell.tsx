"use client";

import type { ReactNode } from "react";
import type { StatusSummaryItem  } from "@/components/layout/StatusSummary";
import type { NavItem } from "@/constants/navigation";
import type { OpsRole } from "@/types/auth";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";
import { useUiStore } from "@/store/uiStore";
import { roleLabels } from "@/features/auth/roles";
import MobileSidebar from "@/components/layout/MobileSidebar";
import NotificationRail from "@/components/layout/NotificationRail";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

interface AppShellProps {
  role: OpsRole;
  navItems: NavItem[];
  children: ReactNode;
  
}

function buildSummary(role: OpsRole, deliveryCount: number, highPriority: number, blocked: number): StatusSummaryItem[] {
  if (role === "delivery-agent") {
    return [
      { label: "Active", value: deliveryCount, tone: "info" },
      { label: "High Priority", value: highPriority, tone: "warning" },
      { label: "Blocked", value: blocked, tone: "danger" }
    ];
  }

  const serviceBookings = useServiceExecutionStore.getState().bookings;
  const active = serviceBookings.filter((booking) => !["completed", "cancelled", "rejected", "failed"].includes(booking.status)).length;
  const blockedCount = serviceBookings.filter((booking) => ["cancelled", "rejected", "failed", "rescheduled"].includes(booking.status)).length;
  const highPriorityCount = serviceBookings.filter((booking) => booking.priority === "high" || booking.priority === "urgent").length;

  return [
    { label: "Active", value: active, tone: "info" },
    { label: "High Priority", value: highPriorityCount, tone: "warning" },
    { label: "Blocked", value: blockedCount, tone: "danger" }
  ];
}

export default function AppShell({ role, navItems, children }: AppShellProps) {
  const { sidebarOpen, setSidebarOpen } = useUiStore();
  const deliveryOrders = useDeliveryStore((state) => state.orders);
  const deliveryActive = deliveryOrders.filter((order) => order.status !== "delivered").length;
  const deliveryHighPriority = deliveryOrders.filter((order) => order.priority === "high" || order.priority === "urgent").length;
  const deliveryBlocked = deliveryOrders.filter((order) => order.status === "failed" || order.status === "rejected").length;
  const summary = buildSummary(role, deliveryActive, deliveryHighPriority, deliveryBlocked);


  return (
    <div className="min-h-screen bg-[color:var(--color-ops-950)]">
      <div className="flex min-h-screen">
        <Sidebar
          role={role}
          roleLabel={roleLabels[role]}
          navItems={navItems}
          summary={summary}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex min-h-screen flex-1 flex-col">
          <Topbar
            role={role}
            roleLabel={roleLabels[role]}
            onOpenSidebar={() => setSidebarOpen(true)}
          />

          <div className="flex flex-1 flex-col gap-6 px-5 pb-10 pt-6 lg:flex-row lg:items-start lg:px-8">
            <main className="flex-1 space-y-6">{children}</main>
            <aside className="w-full lg:sticky lg:top-24 lg:max-w-sm">
              <NotificationRail role={role} />
            </aside>
          </div>
        </div>
      </div>

      <MobileSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        navItems={navItems}
        role={role}
        roleLabel={roleLabels[role]}
        summary={summary}
      />
    </div>
  );
}
