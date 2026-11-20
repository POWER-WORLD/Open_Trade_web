import { BRAND_DOMAINS } from "@/constants/brand";

export type PortalRole = "delivery-agent" | "service-executor";

export interface PortalMetadataConfig {
  role: PortalRole;
  portalName: string;
  badgeLabel: string;
  tagline: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  highlights: Array<{
    title: string;
    description: string;
  }>;
  applyLink: string;
  applyLabel: string;
  trackLink: string;
  trackLabel: string;
  dashboardPath: string;
  alternatePortal: {
    role: PortalRole;
    label: string;
    description: string;
    url: string;
  };
}

/**
 * Standardized portal detection based on hostnames, query parameters, or route context.
 * Supports production domains, regional .in domains, local subdomains, and search params.
 */
export function detectPortalRole(
  host?: string | null,
  searchParams?: URLSearchParams | null
): PortalRole | null {
  // 1. Explicit search parameters override (e.g. ?portal=delivery-agent or ?role=service-executor)
  if (searchParams) {
    const param = (searchParams.get("portal") || searchParams.get("role") || "").toLowerCase().trim();
    if (param === "delivery-agent" || param === "delivery" || param === "deliveryagent" || param === "delivery_person") {
      return "delivery-agent";
    }
    if (param === "service-executor" || param === "executor" || param === "serviceexecuter" || param === "service_operator") {
      return "service-executor";
    }
  }

  // 2. Hostname inspection
  if (!host) {
    return null;
  }

  const cleanHost = host.toLowerCase().split(":")[0].trim();

  // Check for Service Executer subdomains / aliases
  if (
    cleanHost === "serviceexecuter.openedtrade.com" ||
    cleanHost === "serviceexecuter.openedtrade.in" ||
    cleanHost.startsWith("serviceexecuter.") ||
    cleanHost.includes("serviceexecuter") ||
    cleanHost.includes("service-executor")
  ) {
    return "service-executor";
  }

  // Check for Delivery Agent subdomains / aliases
  if (
    cleanHost === "deliveryagent.openedtrade.com" ||
    cleanHost === "deliveryagent.openedtrade.in" ||
    cleanHost.startsWith("deliveryagent.") ||
    cleanHost.includes("deliveryagent") ||
    cleanHost.includes("delivery-agent")
  ) {
    return "delivery-agent";
  }

  return null;
}

/**
 * Returns comprehensive UI and SEO configuration tailored for each portal role.
 */
export function getPortalConfig(role: PortalRole): PortalMetadataConfig {
  if (role === "service-executor") {
    return {
      role: "service-executor",
      portalName: "Service Executer Portal",
      badgeLabel: "Service Specialist Console",
      tagline: "Dedicated gateway for certified technicians and on-demand service specialists.",
      title: "Service Specialist Console",
      metaTitle: "Service Executer Portal Sign In • OpenedTrade Workforce",
      metaDescription:
        "Sign in to access your OpenedTrade Service Specialist Console. Manage customer bookings, service appointments, proofs of completion, and payout balances.",
      identifierLabel: "Operator ID or Registered Email",
      identifierPlaceholder: "e.g. OPR-101 or specialist@openedtrade.com",
      highlights: [
        {
          title: "Service Appointment Management",
          description: "Assigned customer bookings, service locations & real-time schedules",
        },
        {
          title: "Execution Verification Proofs",
          description: "Before & after work image uploads with customer OTP sign-off",
        },
        {
          title: "Direct Specialist Earnings",
          description: "Automated commission tracking and transparent bank disbursements",
        },
      ],
      applyLink: "/register?role=service-executor",
      applyLabel: "Apply to join Service Network →",
      trackLink: "/track?role=service-executor",
      trackLabel: "Track service application",
      dashboardPath: "/executor/dashboard",
      alternatePortal: {
        role: "delivery-agent",
        label: "Delivery Agent Portal",
        description: "Looking for the delivery fleet portal? Sign in as a Delivery Agent",
        url: BRAND_DOMAINS.deliveryAgent.com,
      },
    };
  }

  // Default: delivery-agent
  return {
    role: "delivery-agent",
    portalName: "Delivery Agent Portal",
    badgeLabel: "Delivery Fleet Console",
    tagline: "Dedicated gateway for delivery fleet drivers and logistics partners.",
    title: "Delivery Fleet Console",
    metaTitle: "Delivery Agent Portal Sign In • OpenedTrade Workforce",
    metaDescription:
      "Sign in to access your OpenedTrade Delivery Fleet Console. Real-time order dispatch, turn-by-turn route navigation, COD settlements, and live earnings tracking.",
    identifierLabel: "Delivery Agent ID or Registered Email",
    identifierPlaceholder: "e.g. DLV-001 or delivery@openedtrade.com",
    highlights: [
      {
        title: "Delivery Fleet Routing",
        description: "Live order assignments, turn-by-turn routes & COD collection",
      },
      {
        title: "Real-Time Dispatch Coordination",
        description: "Instant order pickup notifications and customer drop-off proofs",
      },
      {
        title: "Instant Reconciliation & Payouts",
        description: "Automated daily cash settlement & performance bonus tracking",
      },
    ],
    applyLink: "/register?role=delivery-agent",
    applyLabel: "Apply to join Delivery Fleet →",
    trackLink: "/track?role=delivery-agent",
    trackLabel: "Track delivery application",
    dashboardPath: "/delivery/dashboard",
    alternatePortal: {
      role: "service-executor",
      label: "Service Executer Portal",
      description: "Looking for field services? Sign in as a Service Specialist",
      url: BRAND_DOMAINS.serviceExecuter.com,
    },
  };
}

