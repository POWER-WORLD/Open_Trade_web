import { SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function LoginLoading() {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8 space-y-5">
      <SkeletonBlock className="h-20 w-full" rounded="2xl" />
      <div className="space-y-4 pt-2">
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 pt-2">
        <SkeletonBlock className="h-10 w-full" rounded="xl" />
        <SkeletonBlock className="h-10 w-full" rounded="xl" />
      </div>
    </section>
  );
}
