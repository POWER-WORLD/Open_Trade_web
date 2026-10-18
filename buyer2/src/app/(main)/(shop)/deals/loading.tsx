import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function DealsLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={12} />;
}
