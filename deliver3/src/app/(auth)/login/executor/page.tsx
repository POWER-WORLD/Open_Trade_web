import type { Metadata } from "next";
import LoginPageContent from "@/components/auth/LoginPageContent";
import { getPortalConfig } from "@/lib/domain";

export const metadata: Metadata = {
  title: "Service Executer Portal Sign In • OpenedTrade Workforce",
  description:
    "Dedicated access gateway for certified technicians and on-demand service specialists.",
  alternates: {
    canonical: "https://serviceexecuter.openedtrade.com/login",
  },
};

export default function ServiceExecutorLoginPage() {
  return (
    <LoginPageContent
      initialRole="service-executor"
      forcedRole="service-executor"
      lockRole={true}
    />
  );
}

