import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllShops, getShopBySlug } from "@/lib/shopData";

type ShopProductRoutePageProps = {
  params: Promise<{ slug: string; product_id: string }>;
};

export default async function ShopProductRoutePage({ params }: ShopProductRoutePageProps) {
  const { slug, product_id } = await params;
  const [shop, shops, products] = await Promise.all([
    getShopBySlug(slug),
    getAllShops(),
    getAllProducts(),
  ]);

  if (!shop) {
    notFound();
  }

  const shopProducts = products.filter(
    (product) =>
      product.shop_id === shop.shop_id ||
      (shop.seller_id && product.seller_id && product.seller_id === shop.seller_id),
  );
  const routeProduct =
    shopProducts.find(
      (product) =>
        product.product_id === product_id ||
        product.product_slug === product_id ||
        product.id === product_id ||
        product.slug === product_id,
    ) ||
    products.find(
      (product) =>
        product.product_id === product_id ||
        product.product_slug === product_id ||
        product.id === product_id ||
        product.slug === product_id,
    );

  if (!routeProduct) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedShop={shop}
      selectedProduct={routeProduct}
      shopsData={shops}
      productsData={products}
    >
      {null}
    </MainSiteShell>
  );
}
