import { AccountPageHeaderSkeleton, NotificationRowSkeleton } from "@/components/ui/SkeletonLoader";

export default function NotificationsLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <NotificationRowSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
