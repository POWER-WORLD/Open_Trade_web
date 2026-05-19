import type { ProductData } from "@/types/product";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ProductData } from "@/types/product";

export async function getAllProducts(): Promise<ProductData[]> {
  return fetchMarketplaceCollection<ProductData>("/products");
}

export async function getProductById(idOrSlug: string): Promise<ProductData | undefined> {
  const direct = await fetchMarketplaceSingle<ProductData>(`/products/${encodeURIComponent(idOrSlug)}`, "product");

  if (direct) {
    return direct;
  }

  const products = await getAllProducts();
  return products.find((product) => product.id === idOrSlug || product.slug === idOrSlug);
}
