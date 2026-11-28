import type { Metadata } from "next";
import { headers } from "next/headers";
import RegisterPageContent from "@/components/auth/RegisterPageContent";
import { detectPortalRole } from "@/lib/domain";

export const metadata: Metadata = {
  title: "Register & Onboard • Workforce Operations Console",
  description: "Apply to become a verified Delivery Agent or Service Executor in the operations fleet."
};

interface RegisterPageProps {
  searchParams?: Promise<{
    portal?: string;
    role?: string;
  }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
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
  const initialRole =
    headerRole === "delivery-agent" || headerRole === "service-executor"
      ? headerRole
      : detectPortalRole(host, queryParams) || "delivery-agent";

  return <RegisterPageContent initialRole={initialRole} />;
}
