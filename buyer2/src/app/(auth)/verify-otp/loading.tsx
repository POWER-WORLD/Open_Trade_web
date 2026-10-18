import { SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function VerifyOtpLoading() {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8 space-y-5">
      <SkeletonBlock className="h-24 w-full" rounded="2xl" />
      <div className="py-4">
        <SkeletonBlock className="h-14 w-full" rounded="xl" />
      </div>
      <SkeletonBlock className="h-12 w-full" rounded="xl" />
    </section>
  );
}
