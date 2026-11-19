import { NewArrivalsRouteSkeleton } from "@/components/layout/main/CatalogSkeletonScreens";

/**
 * NewArrivalsLoading — Shown while /new route suspends.
 * Renders fresh discoveries header, category tabs, filter bar, and new item card skeletons with "NEW" badges.
 */
export default function NewArrivalsLoading() {
  return <NewArrivalsRouteSkeleton />;
}
