import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function ProvidersLoading() {
  return <ListingPageSkeleton cardVariant="provider" cardCount={8} />;
}
