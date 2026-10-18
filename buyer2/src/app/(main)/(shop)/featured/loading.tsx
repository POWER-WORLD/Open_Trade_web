import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function FeaturedLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={12} />;
}
