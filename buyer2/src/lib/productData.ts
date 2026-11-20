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
  const normalizedId = product_id.trim();
  if (!normalizedId) return undefined;

  const direct = await fetchMarketplaceSingle<ProductData>(
    `/products/${encodeURIComponent(normalizedId)}`,
    "product",
  );

  if (direct) {
    return direct;
  }

  const target = normalizedId.toLowerCase();
  const products = await getAllProducts();
  return products.find(
    (product) =>
      (product.product_id && product.product_id.toLowerCase() === target) ||
      (product.product_slug && product.product_slug.toLowerCase() === target) ||
      (product.id && product.id.toLowerCase() === target) ||
      (product.slug && product.slug.toLowerCase() === target),
  );
});

// ---------------------------------------------------------------------------
// Standard Dynamic Calculation Helpers (Zero Mock, Zero Static Constants)
// ---------------------------------------------------------------------------

/**
 * Calculates dynamic discount percentage strictly from actual canonical product prices.
 * Returns 0 if there is no valid discount.
 */
export function getProductDiscountPercent(product: Pick<ProductData, "product_price" | "product_discount_price" | "pricing">): number {
  if (product.pricing?.discountPercent && product.pricing.discountPercent > 0) {
    return Math.round(product.pricing.discountPercent);
  }
  const regularPrice = product.product_price ?? product.pricing?.price ?? 0;
  const discountPrice = product.product_discount_price ?? product.pricing?.discountPrice ?? 0;
  if (regularPrice > 0 && discountPrice > 0 && discountPrice < regularPrice) {
    return Math.round(((regularPrice - discountPrice) / regularPrice) * 100);
  }
  return 0;
}

/**
 * Resolves dynamic stock quantity from canonical product record.
 */
export function getProductStockQuantity(product: Pick<ProductData, "product_stock_quantity" | "stock">): number {
  return product.stock?.quantity ?? product.product_stock_quantity ?? 0;
}

/**
 * Resolves stock status based on actual quantity and stock flags.
 */
export function isProductInStock(product: Pick<ProductData, "product_stock_quantity" | "stock">): boolean {
  if (product.stock?.inStock !== undefined) {
    return product.stock.inStock;
  }
  return getProductStockQuantity(product) > 0;
}
