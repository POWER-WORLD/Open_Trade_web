import { AccountPageHeaderSkeleton, SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function BookingsLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex justify-between items-center">
              <SkeletonBlock rounded="md" className="h-4 w-40" />
              <SkeletonBlock rounded="full" className="h-6 w-20" />
            </div>
            <SkeletonBlock rounded="md" className="h-3 w-56" />
          </div>
        ))}
      </div>
    </div>
  );
}
