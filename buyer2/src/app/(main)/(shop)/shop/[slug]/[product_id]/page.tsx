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

  const targetProductId = (product_id || "").trim().toLowerCase();
  const targetShopId = String(shop.shop_id || shop.id || "").toLowerCase();
  const targetSellerId = String(shop.seller_id || "").toLowerCase();

  const shopProducts = products.filter((product) => {
    const pShopId = String(product.shop_id || "").toLowerCase();
    const pSellerId = String(product.seller_id || "").toLowerCase();
    const matchesShop = Boolean(targetShopId && pShopId && pShopId === targetShopId);
    const matchesSeller = Boolean(targetSellerId && pSellerId && pSellerId === targetSellerId);
    return matchesShop || matchesSeller;
  });

  const matchesTargetProduct = (product: (typeof products)[number]) => {
    const pid = String(product.product_id || product.id || "").toLowerCase();
    const pslug = String(product.product_slug || product.slug || "").toLowerCase();
    return pid === targetProductId || pslug === targetProductId;
  };

  const routeProduct =
    shopProducts.find(matchesTargetProduct) ||
    products.find(matchesTargetProduct);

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
