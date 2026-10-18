import { SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function SignupLoading() {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8 space-y-5">
      <SkeletonBlock className="h-20 w-full" rounded="2xl" />
      <div className="space-y-4 pt-2">
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SkeletonBlock className="h-12 w-full" rounded="xl" />
          <SkeletonBlock className="h-12 w-full" rounded="xl" />
        </div>
        <SkeletonBlock className="h-12 w-full" rounded="xl" />
      </div>
    </section>
  );
}
