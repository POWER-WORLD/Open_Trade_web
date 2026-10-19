import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getShopBySlug } from "@/lib/shopData";

type ShopProductRoutePageProps = {
  params: Promise<{ slug: string; product_id: string }>;
};

export default async function ShopProductRoutePage({ params }: ShopProductRoutePageProps) {
  const { slug, product_id } = await params;
  const [shop, products] = await Promise.all([getShopBySlug(slug), getAllProducts()]);

  if (!shop) {
    notFound();
  }

  const shopProducts = products.filter((product) => product.shop_id === shop.shop_id);
  const routeProduct = shopProducts.find((product) => product.product_id === product_id || product.product_slug === product_id);

  if (!routeProduct) {
    notFound();
  }

  return <MainSiteShell selectedShop={shop} selectedProduct={routeProduct} productsData={products}>{null}</MainSiteShell>;
}
