import { ProductDetailsSkeleton } from "@/components/ui/SkeletonLoader";

/**
 * ProductDetailLoading — Shown while product/[id] route segment data loads.
 * Renders the exact geometric skeleton of the product detail page, ensuring
 * that the user sees immediate, stable UI without full-page shifts.
 */
export default function ProductDetailLoading() {
  return <ProductDetailsSkeleton />;
}
