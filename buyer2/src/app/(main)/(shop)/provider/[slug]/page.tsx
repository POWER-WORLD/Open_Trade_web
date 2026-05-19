import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getProviderBySlug } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";

type ProviderRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProviderRoutePage({ params }: ProviderRoutePageProps) {
  const { slug } = await params;
  const [provider, services, shops, products] = await Promise.all([getProviderBySlug(slug), getAllServices(), getAllShops(), getAllProducts()]);

  if (!provider) {
    notFound();
  }

  return <MainSiteShell selectedProvider={provider} servicesData={services} shopsData={shops} productsData={products}>{null}</MainSiteShell>;
}
