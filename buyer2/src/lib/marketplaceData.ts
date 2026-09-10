import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";
import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

export type MarketplaceCatalog = {
  shops: ShopData[];
  products: ProductData[];
  services: ServiceData[];
  providers: ServiceProviderData[];
};

export async function loadMarketplaceCatalog(): Promise<MarketplaceCatalog> {
  const [shops, products, services, providers] = await Promise.all([
    getAllShops(),
    getAllProducts(),
    getAllServices(),
    getAllProviders(),
  ]);

  return { shops, products, services, providers };
}
