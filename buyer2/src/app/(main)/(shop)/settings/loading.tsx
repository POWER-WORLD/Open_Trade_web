import { AccountPageShell } from "@/components/account/AccountPageShell";
import { SettingsSkeleton } from "@/components/ui/SkeletonLoader";

export default function SettingsLoading() {
  return (
    <AccountPageShell
      title="Account Settings"
      subtitle="Manage your personal profile, credentials, notifications, preferences, and account lifecycle."
    >
      <SettingsSkeleton />
    </AccountPageShell>
  );
}
