import type { Metadata } from "next";
import { headers } from "next/headers";
import LoginPageContent from "@/components/auth/LoginPageContent";
import { detectPortalRole, getPortalConfig } from "@/lib/domain";

interface LoginPageProps {
  searchParams?: Promise<{
    portal?: string;
    role?: string;
    employeeId?: string;
    denied?: string;
  }>;
}

export async function generateMetadata({ searchParams }: LoginPageProps): Promise<Metadata> {
  const resolvedParams = searchParams ? await searchParams : {};
  const headersList = await headers();
  const host =
    headersList.get("x-portal-host") ||
    headersList.get("x-forwarded-host") ||
    headersList.get("host");

  const queryParams = new URLSearchParams();
  if (resolvedParams.portal) queryParams.set("portal", resolvedParams.portal);
  if (resolvedParams.role) queryParams.set("role", resolvedParams.role);

  const headerRole = headersList.get("x-portal-role");
  const role =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host, queryParams) || "delivery-agent";

  const config = getPortalConfig(role);

  return {
    title: config.metaTitle,
    description: config.metaDescription,
    alternates: {
      canonical:
        role === "service-executor"
          ? "https://serviceexecuter.openedtrade.com/login"
          : "https://deliveryagent.openedtrade.com/login",
    },
    openGraph: {
      title: config.metaTitle,
      description: config.metaDescription,
      url:
        role === "service-executor"
          ? "https://serviceexecuter.openedtrade.com/login"
          : "https://deliveryagent.openedtrade.com/login",
      siteName: "OpenedTrade Workforce",
    },
  };
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const headersList = await headers();
  const host =
    headersList.get("x-portal-host") ||
    headersList.get("x-forwarded-host") ||
    headersList.get("host");

  const queryParams = new URLSearchParams();
  if (resolvedParams.portal) queryParams.set("portal", resolvedParams.portal);
  if (resolvedParams.role) queryParams.set("role", resolvedParams.role);

  const headerRole = headersList.get("x-portal-role");
  const role =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host, queryParams);

  const isDedicatedHost = Boolean(
    host && (host.toLowerCase().includes("deliveryagent") || host.toLowerCase().includes("serviceexecuter"))
  );

  return (
    <LoginPageContent
      initialRole={role || "delivery-agent"}
      forcedRole={isDedicatedHost && role ? role : null}
      lockRole={isDedicatedHost}
      initialEmployeeId={resolvedParams.employeeId ?? ""}
    />
  );
}
