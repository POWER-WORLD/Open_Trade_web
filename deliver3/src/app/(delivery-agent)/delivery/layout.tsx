"use client";

import type { ReactNode } from "react";

import AppShell from "@/components/layout/AppShell";
import { deliveryNavigation } from "@/constants/navigation";

export default function DeliveryLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="delivery-agent" navItems={deliveryNavigation}>
      {children}
    </AppShell>
  );
}
