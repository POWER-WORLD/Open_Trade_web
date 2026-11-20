import type { Metadata } from "next";
import LoginPageContent from "@/components/auth/LoginPageContent";
import { getPortalConfig } from "@/lib/domain";

export const metadata: Metadata = {
  title: "Delivery Agent Portal Sign In • OpenedTrade Workforce",
  description:
    "Dedicated access gateway for OpenedTrade delivery fleet drivers and logistics partners.",
  alternates: {
    canonical: "https://deliveryagent.openedtrade.com/login",
  },
};

export default function DeliveryLoginPage() {
  return (
    <LoginPageContent
      initialRole="delivery-agent"
      forcedRole="delivery-agent"
      lockRole={true}
    />
  );
}

