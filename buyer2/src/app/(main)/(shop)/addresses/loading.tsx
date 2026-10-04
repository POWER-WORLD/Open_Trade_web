import { AccountPageHeaderSkeleton, SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function AddressesLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
              <SkeletonBlock rounded="md" className="h-4 w-32" />
              <SkeletonBlock rounded="md" className="h-3 w-full" />
              <SkeletonBlock rounded="md" className="h-3 w-4/5" />
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <SkeletonBlock rounded="lg" className="h-8 w-20" />
                <SkeletonBlock rounded="lg" className="h-8 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
