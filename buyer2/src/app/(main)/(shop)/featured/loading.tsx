import { FeaturedRouteSkeleton } from "@/components/layout/main/CatalogSkeletonScreens";

/**
 * FeaturedLoading — Shown while /featured route suspends.
 * Renders curated header banner and 4 featured section carousels with realistic shop, product, provider, and service skeletons.
 */
export default function FeaturedLoading() {
  return <FeaturedRouteSkeleton />;
}
