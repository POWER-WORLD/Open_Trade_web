import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllShops, getShopBySlug } from "@/lib/shopData";

type ShopRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ShopRoutePage({ params }: ShopRoutePageProps) {
  const { slug } = await params;
  const [shop, shops, products] = await Promise.all([
    getShopBySlug(slug),
    getAllShops(),
    getAllProducts(),
  ]);

  if (!shop) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedShop={shop}
      shopsData={shops}
      productsData={products}
    >
      {null}
    </MainSiteShell>
  );
}
