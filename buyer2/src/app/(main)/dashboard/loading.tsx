import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function DashboardLoading() {
  return <ListingPageSkeleton cardVariant="shop" cardCount={8} />;
}
