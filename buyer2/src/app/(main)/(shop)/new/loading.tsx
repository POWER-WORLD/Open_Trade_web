import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function NewArrivalsLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={12} />;
}
