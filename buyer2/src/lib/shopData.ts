import { cache } from "react";
import type { ShopData } from "@/types/shop";
import {
  buildMarketplaceQueryPath,
  fetchMarketplaceCollection,
  fetchMarketplacePaginated,
  fetchMarketplaceSingle,
  type MarketplaceQueryParams,
  type PaginatedCollectionResult,
} from "@/lib/marketplaceApi";

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const SHOP_TAGS = ["marketplace", "shops"];

const getShopsByQueryPath = cache(async function getShopsByQueryPath(
  queryPath: string,
): Promise<PaginatedCollectionResult<ShopData>> {
  return fetchMarketplacePaginated<ShopData>(
    queryPath,
    "shops",
    undefined,
    { tags: SHOP_TAGS, revalidate: 60 },
  );
});

export async function getShopsPage(
  params: MarketplaceQueryParams = {},
): Promise<PaginatedCollectionResult<ShopData>> {
  const queryPath = buildMarketplaceQueryPath("/shops", {
    compact: true,
    ...params,
  });
  return getShopsByQueryPath(queryPath);
}

export const getAllShops = cache(async function getAllShops(
  params?: MarketplaceQueryParams,
): Promise<ShopData[]> {
  const path = params ? buildMarketplaceQueryPath("/shops", params) : "/shops";
  return fetchMarketplaceCollection<ShopData>(path, "shops", {
    tags: SHOP_TAGS,
    revalidate: 60,
  });
});

export const getShopBySlug = cache(async function getShopBySlug(slug: string): Promise<ShopData | undefined> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return undefined;

  return fetchMarketplaceSingle<ShopData>(
    `/shops/${encodeURIComponent(normalizedSlug)}`,
    "shop",
    { tags: SHOP_TAGS, revalidate: 60 },
  );
});

// ---------------------------------------------------------------------------
// Dynamic shop metric calculations
// ---------------------------------------------------------------------------

/**
 * Dynamically computes total products count for a shop using real products catalog.
 * Prioritizes actual products matching shop_id or seller_id.
 * Explicitly handles 0 when no products are found.
 */
export function calculateShopProductCount(
  shop: ShopData,
  products?: { shop_id?: string; seller_id?: string }[],
): number {
  if (products && Array.isArray(products) && products.length > 0) {
    const targetShopId = String(shop.shop_id || shop.id || "").toLowerCase();
    const targetSellerId = String(shop.seller_id || "").toLowerCase();

    const count = products.filter((product) => {
      const productShopId = String(product.shop_id || "").toLowerCase();
      const productSellerId = String(product.seller_id || "").toLowerCase();
      const matchesShop = Boolean(targetShopId && productShopId && productShopId === targetShopId);
      const matchesSeller = Boolean(targetSellerId && productSellerId && productSellerId === targetSellerId);
      return matchesShop || matchesSeller;
    }).length;

    return count;
  }

  if (typeof shop.stats?.productsCount === "number" && !Number.isNaN(shop.stats.productsCount)) {
    return Math.max(0, shop.stats.productsCount);
  }

  return 0;
}

/**
 * Dynamically resolves shop rating from real data with zero hardcoded defaults.
 * Explicitly returns 0 if unrated.
 */
export function calculateShopRating(shop: ShopData): number {
  const raw = shop.rating;
  if (typeof raw === "number" && !Number.isNaN(raw) && raw >= 0) {
    return raw;
  }
  return 0;
}

/**
 * Dynamically resolves shop review count from real data with zero hardcoded defaults.
 * Explicitly returns 0 if no reviews exist.
 */
export function calculateShopReviewsCount(shop: ShopData): number {
  const raw = shop.reviewsCount;
  if (typeof raw === "number" && !Number.isNaN(raw) && raw >= 0) {
    return raw;
  }
  return 0;
}

/**
 * Dynamically resolves shop follower count from real data with zero hardcoded defaults.
 * Explicitly returns 0 if no followers exist.
 */
export function calculateShopFollowersCount(shop: ShopData): number {
  const raw = shop.followersCount;
  if (typeof raw === "number" && !Number.isNaN(raw) && raw >= 0) {
    return raw;
  }
  return 0;
}

/**
 * Formats shop product count with explicit zero handling (e.g., '0 products', '1 product', '12 products').
 */
export function formatShopProductCount(count: number): string {
  const safeCount = Math.max(0, count);
  return `${safeCount} ${safeCount === 1 ? "product" : "products"}`;
}

/**
 * Formats shop review count with explicit zero handling (e.g., '0 reviews', '1 review', '12 reviews').
 */
export function formatShopReviewsCount(count: number): string {
  const safeCount = Math.max(0, count);
  return `${safeCount} ${safeCount === 1 ? "review" : "reviews"}`;
}
