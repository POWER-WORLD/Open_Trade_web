import { SkeletonBlock } from "@/components/ui/SkeletonLoader";

export default function InfoPageLoading() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <SkeletonBlock className="h-10 w-2/3" rounded="xl" />
      <SkeletonBlock className="h-5 w-1/3" rounded="md" />
      <div className="space-y-4 pt-4">
        <SkeletonBlock className="h-4 w-full" rounded="md" />
        <SkeletonBlock className="h-4 w-full" rounded="md" />
        <SkeletonBlock className="h-4 w-4/5" rounded="md" />
      </div>
      <div className="space-y-4 pt-6">
        <SkeletonBlock className="h-8 w-1/2" rounded="lg" />
        <SkeletonBlock className="h-4 w-full" rounded="md" />
        <SkeletonBlock className="h-4 w-5/6" rounded="md" />
      </div>
    </div>
  );
}
