import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProductById, getProductsPage } from "@/lib/productData";
import { getShopBySlug } from "@/lib/shopData";

type ShopProductRoutePageProps = {
  params: Promise<{ slug: string; product_id: string }>;
};

export default async function ShopProductRoutePage({ params }: ShopProductRoutePageProps) {
  const { slug, product_id } = await params;
  const [shop, routeProduct] = await Promise.all([
    getShopBySlug(slug),
    getProductById(product_id),
  ]);

  if (!shop || !routeProduct) {
    notFound();
  }

  const relatedProductsPage = await getProductsPage({
    shop: shop.shop_id || shop.shop_slug || slug,
    limit: 12,
    compact: true,
  });

  return (
    <MainSiteShell
      selectedShop={shop}
      selectedProduct={routeProduct}
      shopsData={[shop]}
      productsData={relatedProductsPage.items}
    >
      {null}
    </MainSiteShell>
  );
}
