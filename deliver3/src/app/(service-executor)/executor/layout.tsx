"use client";

import type { ReactNode } from "react";

import AppShell from "@/components/layout/AppShell";
import { executorNavigation } from "@/constants/navigation";

export default function ExecutorLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="service-executor" navItems={executorNavigation}>
      {children}
    </AppShell>
  );
}
