import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function ProductsLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={12} />;
}
