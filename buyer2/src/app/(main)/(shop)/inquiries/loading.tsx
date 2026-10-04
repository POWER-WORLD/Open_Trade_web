import { AccountPageHeaderSkeleton, SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function InquiriesLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                <SkeletonBlock rounded="md" className="h-4 w-3/4" />
                <SkeletonBlock rounded="md" className="h-3 w-1/2" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <SkeletonBlock rounded="md" className="h-6 w-1/3" />
            <SkeletonBlock rounded="md" className="h-4 w-full" />
            <SkeletonBlock rounded="md" className="h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  );
}
