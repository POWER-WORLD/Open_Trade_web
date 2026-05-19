import type { ShopData } from "@/types/shop";
import { fetchMarketplaceCollection } from "@/lib/marketplaceApi";

export async function getAllShops(): Promise<ShopData[]> {
  return fetchMarketplaceCollection<ShopData>("/shops");
}

export async function getShopBySlug(slug: string): Promise<ShopData | undefined> {
  const shops = await getAllShops();
  return shops.find((shop) => shop.slug === slug);
}
