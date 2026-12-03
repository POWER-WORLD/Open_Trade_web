import { AccountPageHeaderSkeleton, OrderRowSkeleton } from "@/components/ui/SkeletonLoader";

export default function OrdersLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <OrderRowSkeleton />
      </div>
    </div>
  );
}
