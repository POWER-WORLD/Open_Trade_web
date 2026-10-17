import { cache } from "react";
import type { ProductData } from "@/types/product";
import { fetchMarketplaceCollection, fetchMarketplaceSingle } from "@/lib/marketplaceApi";

export type { ProductData } from "@/types/product";

// ---------------------------------------------------------------------------
// Canonical Data Fetching (Zero Normalization, Exact Variables)
// ---------------------------------------------------------------------------

const PRODUCT_TAGS = ["marketplace", "products"];

export const getAllProducts = cache(async function getAllProducts(): Promise<ProductData[]> {
  return fetchMarketplaceCollection<ProductData>(
    "/products",
    "products",
    { tags: PRODUCT_TAGS, revalidate: 60 },
  );
});

export const getProductById = cache(async function getProductById(product_id: string): Promise<ProductData | undefined> {
  const direct = await fetchMarketplaceSingle<ProductData>(
    `/products/${encodeURIComponent(product_id)}`,
    "product",
  );

  if (direct) {
    return direct;
  }

  const products = await getAllProducts();
  return products.find(
    (product) => product.product_id === product_id || product.product_slug === product_id,
  );
});
