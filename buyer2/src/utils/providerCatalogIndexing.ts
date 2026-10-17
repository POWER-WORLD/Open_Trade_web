import type { ProductData } from "@/lib/productData";
import type { ServiceData } from "@/lib/serviceData";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";

export interface ProviderCatalogIndex {
  sellerIdsWithProducts: Set<string>;
  sellerIdsWithShops: Set<string>;
  servicesByProviderOrSeller: Map<string, ServiceData[]>;
  productCountByShopOrSeller: Map<string, number>;
}

/**
 * Builds O(1) indexed lookup tables for marketplace cross-entity associations.
 * Eliminates nested O(N * M) array scans inside card render loops.
 */
export function buildProviderCatalogIndex(params: {
  productsData?: ProductData[];
  shopsData?: ShopData[];
  servicesData?: ServiceData[];
}): ProviderCatalogIndex {
  const sellerIdsWithProducts = new Set<string>();
  const productCountByShopOrSeller = new Map<string, number>();

  for (const product of params.productsData ?? []) {
    if (product.seller_id) {
      sellerIdsWithProducts.add(product.seller_id);
      productCountByShopOrSeller.set(
        `seller:${product.seller_id}`,
        (productCountByShopOrSeller.get(`seller:${product.seller_id}`) || 0) + 1,
      );
    }
    if (product.shop_id) {
      sellerIdsWithProducts.add(product.shop_id);
      productCountByShopOrSeller.set(
        product.shop_id,
        (productCountByShopOrSeller.get(product.shop_id) || 0) + 1,
      );
    }
  }

  const sellerIdsWithShops = new Set<string>();
  for (const shop of params.shopsData ?? []) {
    if (shop.seller_id) sellerIdsWithShops.add(shop.seller_id);
    if (shop.shop_id) sellerIdsWithShops.add(shop.shop_id);
  }

  const servicesByProviderOrSeller = new Map<string, ServiceData[]>();
  for (const service of params.servicesData ?? []) {
    if (service.provider_id) {
      const existing = servicesByProviderOrSeller.get(service.provider_id) || [];
      existing.push(service);
      servicesByProviderOrSeller.set(service.provider_id, existing);
    }
    if (service.seller_id) {
      const key = `seller:${service.seller_id}`;
      const existing = servicesByProviderOrSeller.get(key) || [];
      existing.push(service);
      servicesByProviderOrSeller.set(key, existing);
    }
  }

  return {
    sellerIdsWithProducts,
    sellerIdsWithShops,
    servicesByProviderOrSeller,
    productCountByShopOrSeller,
  };
}

/**
 * Resolves whether a provider is HYBRID_SELLER or SERVICE_SELLER in O(1) time.
 */
export function resolveProviderHybridStatus(
  provider: ServiceProviderData,
  index: ProviderCatalogIndex,
): { isHybrid: boolean; resolvedSellerType: "HYBRID_SELLER" | "SERVICE_SELLER" } {
  const sellerId = provider.seller_id || provider.sellerId;
  const hasProducts = Boolean(
    (sellerId && index.sellerIdsWithProducts.has(sellerId)) ||
      (provider.provider_id && index.sellerIdsWithProducts.has(provider.provider_id)),
  );
  const hasShop = Boolean(
    (sellerId && index.sellerIdsWithShops.has(sellerId)) ||
      (provider.provider_id && index.sellerIdsWithShops.has(provider.provider_id)),
  );

  const isHybrid =
    hasProducts ||
    hasShop ||
    Boolean(provider.shop_type?.toLowerCase().includes("hybrid")) ||
    Boolean(provider.shopType?.toLowerCase().includes("hybrid")) ||
    Boolean(provider.seller_type?.toLowerCase().includes("hybrid")) ||
    Boolean(provider.sellerType?.toLowerCase().includes("hybrid")) ||
    Boolean(provider.business?.type?.toLowerCase().includes("hybrid")) ||
    Boolean(provider.provider?.role?.toLowerCase().includes("hybrid"));

  return {
    isHybrid,
    resolvedSellerType: isHybrid ? "HYBRID_SELLER" : "SERVICE_SELLER",
  };
}

/**
 * Resolves services belonging to a provider in O(1) time.
 */
export function getServicesForProvider(
  provider: ServiceProviderData,
  index: ProviderCatalogIndex,
): ServiceData[] {
  const byProvider = index.servicesByProviderOrSeller.get(provider.provider_id);
  if (byProvider && byProvider.length > 0) return byProvider;
  if (provider.seller_id) {
    const bySeller = index.servicesByProviderOrSeller.get(`seller:${provider.seller_id}`);
    if (bySeller && bySeller.length > 0) return bySeller;
  }
  return [];
}
