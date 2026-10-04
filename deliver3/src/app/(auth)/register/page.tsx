import type { Metadata } from "next";
import RegisterPageContent from "@/components/auth/RegisterPageContent";

export const metadata: Metadata = {
  title: "Register & Onboard • Workforce Operations Console",
  description: "Apply to become a verified Delivery Agent or Service Executor in the operations fleet."
};

export default function RegisterPage() {
  return <RegisterPageContent />;
}
