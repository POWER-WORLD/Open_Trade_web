import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getShopBySlug } from "@/lib/shopData";

type ShopProductRoutePageProps = {
  params: Promise<{ slug: string; productId: string }>;
};

export default async function ShopProductRoutePage({ params }: ShopProductRoutePageProps) {
  const { slug, productId } = await params;
  const [shop, products, services, providers] = await Promise.all([getShopBySlug(slug), getAllProducts(), getAllServices(), getAllProviders()]);

  if (!shop) {
    notFound();
  }

  const shopProducts = products.filter((product) => product.shop_id === shop.shop_id);
  const routeProduct = shopProducts.find((product) => product.product_id === productId || product.product_slug === productId || product.id === productId || product.slug === productId);

  if (!routeProduct) {
    notFound();
  }

  return <MainSiteShell selectedShop={shop} selectedProduct={routeProduct} productsData={products} servicesData={services} providersData={providers}>{null}</MainSiteShell>;
}
