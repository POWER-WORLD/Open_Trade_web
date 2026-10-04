import { AccountPageHeaderSkeleton, CardGridSkeleton } from "@/components/ui/SkeletonLoader";

export default function WishlistLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <CardGridSkeleton count={6} variant="product" />
      </div>
    </div>
  );
}
