import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

/**
 * MainLoading — shown by Next.js while the main layout route segment suspends.
 * Uses the full ListingPageSkeleton so the user sees the exact shape of the
 * incoming page rather than a generic pulse block.
 */
export default function MainLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={10} />;
}
