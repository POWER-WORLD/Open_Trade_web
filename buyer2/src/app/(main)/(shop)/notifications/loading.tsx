import { AccountPageHeaderSkeleton } from "@/components/ui/SkeletonLoader";

export default function NotificationsLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="h-80 sm:h-96 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
      </div>
    </div>
  );
}
