import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { detectPortalRole, getPortalConfig } from "@/lib/domain";
import AuthLayout from "@/components/layout/AuthLayout";
import LoginPageContent from "@/components/auth/LoginPageContent";

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const host =
    headersList.get("x-portal-host") ||
    headersList.get("x-forwarded-host") ||
    headersList.get("host");

  const headerRole = headersList.get("x-portal-role");
  const role =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host) || "delivery-agent";

  const config = getPortalConfig(role);

  return {
    title: config.metaTitle,
    description: config.metaDescription,
    alternates: {
      canonical:
        role === "service-executor"
          ? "https://serviceexecuter.openedtrade.com"
          : "https://deliveryagent.openedtrade.com",
    },
  };
}

export default async function RootPage() {
  const headersList = await headers();
  const host =
    headersList.get("x-portal-host") ||
    headersList.get("x-forwarded-host") ||
    headersList.get("host");

  const headerRole = headersList.get("x-portal-role");
  const role =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host);

  const isDedicatedHost = Boolean(
    host && (host.toLowerCase().includes("deliveryagent") || host.toLowerCase().includes("serviceexecuter"))
  );

  // If on a dedicated subdomain, render the tailored login page directly at "/"
  if (role) {
    return (
      <AuthLayout initialPortalRole={role}>
        <LoginPageContent
          initialRole={role}
          forcedRole={isDedicatedHost ? role : null}
          lockRole={isDedicatedHost}
        />
      </AuthLayout>
    );
  }

  // Otherwise redirect to standard login
  redirect("/login");
}
