import type { Metadata } from "next";
import PasswordUpdateForm from "@/components/auth/PasswordUpdateForm";

export const metadata: Metadata = {
  title: "Update Password • OpenedTrade Workforce",
  description:
    "Set your permanent password to activate full access to the OpenedTrade Workforce Operations Console.",
};

export default function UpdatePasswordPage() {
  return <PasswordUpdateForm />;
}
