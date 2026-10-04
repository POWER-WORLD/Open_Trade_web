import { AccountPageHeaderSkeleton, SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function BookServiceLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <SkeletonBlock rounded="md" className="h-6 w-48" />
              <div className="space-y-3">
                <SkeletonBlock rounded="lg" className="h-10 w-full" />
                <SkeletonBlock rounded="lg" className="h-10 w-full" />
                <SkeletonBlock rounded="lg" className="h-24 w-full" />
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <SkeletonBlock rounded="md" className="h-5 w-32" />
              <SkeletonBlock rounded="md" className="h-4 w-full" />
              <SkeletonBlock rounded="md" className="h-6 w-24" />
              <SkeletonBlock rounded="xl" className="h-11 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
