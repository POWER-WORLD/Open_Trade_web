import { AccountPageShell } from "@/components/account/AccountPageShell";
import { MessagesSkeleton } from "@/components/ui/SkeletonLoader";

export default function MessagesLoading() {
  return (
    <AccountPageShell title="Messages" subtitle="Real-time communication with sellers, support, and service providers.">
      <MessagesSkeleton />
    </AccountPageShell>
  );
}
