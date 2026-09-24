import { ListingPageSkeleton } from "@/components/ui/SkeletonLoader";

/**
 * ShopLoading — shown while the shop slug route segment data fetches.
 * Renders the exact same sidebar + product-grid + trending structure
 * that the real shop page uses so there is zero layout shift on load.
 */
export default function ShopLoading() {
  return <ListingPageSkeleton cardVariant="product" cardCount={8} />;
}
