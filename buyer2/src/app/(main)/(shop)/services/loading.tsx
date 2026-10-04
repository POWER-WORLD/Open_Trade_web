import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

export default function ServicesLoading() {
  return <ListingPageSkeleton cardVariant="service" cardCount={10} />;
}
