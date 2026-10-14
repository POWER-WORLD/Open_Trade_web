import { AccountPageHeaderSkeleton } from "@/components/ui/SkeletonLoader";

export default function BookServiceLoading() {
  return (
    <div className="space-y-4">
      <AccountPageHeaderSkeleton />
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="h-[480px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse lg:col-span-3" />
          <div className="h-[380px] rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse lg:col-span-2" />
        </div>
      </div>
    </div>
  );
}
