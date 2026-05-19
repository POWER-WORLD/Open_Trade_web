import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getShopBySlug } from "@/lib/shopData";

type ShopRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ShopRoutePage({ params }: ShopRoutePageProps) {
  const { slug } = await params;
  const [shop, products, services, providers] = await Promise.all([getShopBySlug(slug), getAllProducts(), getAllServices(), getAllProviders()]);

  if (!shop) {
    notFound();
  }

  return <MainSiteShell selectedShop={shop} productsData={products} servicesData={services} providersData={providers}>{null}</MainSiteShell>;
}
