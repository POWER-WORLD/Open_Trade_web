import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

type FeaturedMeta = {
  isFeatured?: unknown;
  featured?: unknown;
  isBanned?: unknown;
};

type FeaturedCarrier = {
  isFeatured?: unknown;
  featured?: unknown;
  admincontrol?: FeaturedMeta;
};

const isFeaturedValue = (value: unknown) => {
  if (value === true || value === 1) {
    return true;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "yes";
  }

  return false;
};

const isFeaturedItem = <T>(item: T) => {
  const entry = item as T & FeaturedCarrier;

  return (
    isFeaturedValue(entry.isFeatured) ||
    isFeaturedValue(entry.featured) ||
    isFeaturedValue(entry.admincontrol?.isFeatured) ||
    isFeaturedValue(entry.admincontrol?.featured)
  );
};

function resolveFeatured<T>(
  items: T[],
  fallbackSort: (a: T, b: T) => number,
  take?: number,
) {
  const featured = items.filter((item) => isFeaturedItem(item));

  if (featured.length > 0) {
    const sortedFeatured = featured.sort(fallbackSort);
    return typeof take === "number" ? sortedFeatured.slice(0, take) : sortedFeatured;
  }

  // Return an empty list when no featured flag exists; featured pages should remain strictly curated.
  return [] as T[];
}

export const getFeaturedShops = (shops: ShopData[], take?: number) =>
  resolveFeatured(shops, (a, b) => (b.wishlistCount ?? 0) - (a.wishlistCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0), take);

export const getFeaturedProducts = (products: ProductData[], take?: number) =>
  resolveFeatured(products, (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0), take);

export const getFeaturedProviders = (providers: ServiceProviderData[], take?: number) =>
  resolveFeatured(providers, (a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0), take);

export const getFeaturedServices = (services: ServiceData[], take?: number) =>
  resolveFeatured(services, (a, b) => (b.bookingCount ?? 0) - (a.bookingCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0), take);
