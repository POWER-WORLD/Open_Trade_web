import { AccountPageShell } from "@/components/account/AccountPageShell";
import { CheckoutSkeleton } from "@/components/ui/SkeletonLoader";

export default function CheckoutLoading() {
  return (
    <AccountPageShell title="Checkout" subtitle="Review your order and complete your purchase securely.">
      <CheckoutSkeleton />
    </AccountPageShell>
  );
}
