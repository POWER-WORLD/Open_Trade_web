import type { Metadata } from "next";
import LoginPageContent from "@/components/auth/LoginPageContent";

export const metadata: Metadata = {
  title: "Sign In • Workforce Operations Console",
  description: "Sign in to access your Delivery Agent or Service Executor operational dashboard."
};

export default function LoginPage() {
  return <LoginPageContent />;
}
