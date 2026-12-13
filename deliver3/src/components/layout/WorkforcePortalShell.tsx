"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import type { NotificationRailItem } from "@/components/layout/NotificationRail";
import type { StatusSummaryItem } from "@/components/layout/StatusSummary";
import type { NavItem } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { useWorkforceSession } from "@/hooks/useWorkforceSession";
import { useAuthStore } from "@/store/authStore";
import type { WorkforceRole } from "@/types/workforce";

interface WorkforcePortalShellProps {
  role: WorkforceRole;
  navItems: NavItem[];
  summary: StatusSummaryItem[];
  activeCount: number;
  activeLabel: string;
  notificationTitle: string;
  notificationItems: NotificationRailItem[];
  onAuthenticated?: (token: string) => void;
  children: ReactNode;
}

export default function WorkforcePortalShell({
  role,
  navItems,
  summary,
  activeCount,
  activeLabel,
  notificationTitle,
  notificationItems,
  onAuthenticated,
  children,
}: WorkforcePortalShellProps) {
  const router = useRouter();
  const { token, ready, mustChangePassword } = useWorkforceSession(role);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    if (mustChangePassword) {
      router.replace(ROUTES.updatePassword);
      return;
    }
    if (!ready || !token) {
      return;
    }
    void hydrateSession(token);
    onAuthenticated?.(token);
  }, [hydrateSession, mustChangePassword, onAuthenticated, ready, router, token]);

  if (mustChangePassword) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-white px-6 py-4 text-sm font-semibold text-slate-800 shadow-sm">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
          <span>Redirecting to mandatory password update...</span>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      role={role}
      navItems={navItems}
      summary={summary}
      activeCount={activeCount}
      activeLabel={activeLabel}
      notificationTitle={notificationTitle}
      notificationItems={notificationItems}
    >
      {children}
    </AppShell>
  );
}
