import { ShopDetailsSkeleton } from "@/components/ui/SkeletonLoader";

/**
 * ShopLoading — shown while the shop slug route segment data fetches.
 * Renders the exact same banner + sidebar + product-grid structure
 * that the real shop page uses so there is zero layout shift on load.
 */
export default function ShopLoading() {
  return <ShopDetailsSkeleton />;
}
