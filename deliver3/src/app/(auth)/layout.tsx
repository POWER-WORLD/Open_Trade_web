import type { ReactNode } from "react";
import { headers } from "next/headers";

import AuthLayout from "@/components/layout/AuthLayout";
import { detectPortalRole, type PortalRole } from "@/lib/domain";

export default async function AuthRouteLayout({ children }: { children: ReactNode }) {
  const headersList = await headers();
  const host =
    headersList.get("x-portal-host") ||
    headersList.get("x-forwarded-host") ||
    headersList.get("host");
  const headerRole = headersList.get("x-portal-role");
  const initialPortalRole: PortalRole | null =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host);

  return <AuthLayout initialPortalRole={initialPortalRole}>{children}</AuthLayout>;
}
