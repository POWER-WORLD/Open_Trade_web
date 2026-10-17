import { cache } from "react";
import type { ShopData } from "@/types/shop";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

// ---------------------------------------------------------------------------
// Public data-fetching functions
// ---------------------------------------------------------------------------

const SHOP_TAGS = ["marketplace", "shops"];

export const getAllShops = cache(async function getAllShops(): Promise<ShopData[]> {
  return fetchMarketplaceCollection<ShopData>("/shops", "shops", {
    tags: SHOP_TAGS,
    revalidate: 60,
  });
});

export const getShopBySlug = cache(async function getShopBySlug(slug: string): Promise<ShopData | undefined> {
  // Try direct single-item fetch first
  const direct = await fetchMarketplaceSingle<ShopData>(
    `/shops/${encodeURIComponent(slug)}`,
    "shop",
  );

  if (direct) {
    return direct;
  }

  // Fallback: search in full collection
  const shops = await getAllShops();
  return shops.find((shop) => shop.shop_slug === slug || shop.shop_id === slug);
});
