import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function ShopsLoading() {
  return <ListingPageSkeleton cardVariant="shop" cardCount={8} />;
}
