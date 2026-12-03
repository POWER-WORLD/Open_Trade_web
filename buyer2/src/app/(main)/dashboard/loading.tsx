import { AccountListSkeleton } from "@/components/ui/SkeletonLoader";

export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <AccountListSkeleton count={4} withHeader />
    </div>
  );
}
