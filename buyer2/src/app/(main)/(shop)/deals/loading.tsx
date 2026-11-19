import { DealsRouteSkeleton } from "@/components/layout/main/CatalogSkeletonScreens";

/**
 * DealsLoading — Shown while /deals route suspends.
 * Renders realistic deals header, tab pills, filter bar, and deal card skeletons with discount badges.
 */
export default function DealsLoading() {
  return <DealsRouteSkeleton />;
}
