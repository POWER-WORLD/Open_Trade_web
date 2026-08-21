"use client";

import type { ReactNode } from "react";
import type { StatusSummaryItem } from "@/components/layout/StatusSummary";
import type { NavItem } from "@/constants/navigation";
import type { OpsRole } from "@/types/auth";
import { useDeliveryStore } from "@/store/deliveryStore";
import { useServiceExecutionStore } from "@/store/serviceExecutionStore";
import { useUiStore } from "@/store/uiStore";
import { roleLabels } from "@/features/auth/roles";
import { isDeliveryActiveStatus } from "@/constants/delivery";
import MobileSidebar from "@/components/layout/MobileSidebar";
import NotificationRail from "@/components/layout/NotificationRail";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

interface AppShellProps {
  role: OpsRole;
  navItems: NavItem[];
  children: ReactNode;
}

export default function AppShell({ role, navItems, children }: AppShellProps) {
  const { sidebarOpen, setSidebarOpen } = useUiStore();
  const deliveryOrders = useDeliveryStore((state) => state.orders);
  const serviceBookings = useServiceExecutionStore((state) => state.bookings);
  const summary: StatusSummaryItem[] =
    role === "delivery-agent"
      ? [
          { label: "Active Deliveries", value: deliveryOrders.filter((order) => isDeliveryActiveStatus(order.status)).length, tone: "info" },
          {
            label: "High Priority Loads",
            value: deliveryOrders.filter((order) => order.priority === "high" || order.priority === "urgent").length,
            tone: "warning"
          },
          { label: "Delayed / Failed", value: deliveryOrders.filter((order) => !isDeliveryActiveStatus(order.status) && order.status !== "delivered").length, tone: "danger" }
        ]
      : [
          {
            label: "Active Services",
            value: serviceBookings.filter((booking) => !["completed", "cancelled", "rejected", "failed"].includes(booking.status)).length,
            tone: "info"
          },
          {
            label: "High Priority Jobs",
            value: serviceBookings.filter((booking) => booking.priority === "high" || booking.priority === "urgent").length,
            tone: "warning"
          },
          {
            label: "Paused / Failed",
            value: serviceBookings.filter((booking) => ["cancelled", "rejected", "failed", "rescheduled"].includes(booking.status)).length,
            tone: "danger"
          }
        ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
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
