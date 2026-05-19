import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices, getServiceById } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";

type ServiceRoutePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ServiceRoutePage({ params }: ServiceRoutePageProps) {
  const { id } = await params;
  const [service, services, shops, products, providers] = await Promise.all([
    getServiceById(id),
    getAllServices(),
    getAllShops(),
    getAllProducts(),
    getAllProviders(),
  ]);

  if (!service) {
    notFound();
  }

  return <MainSiteShell selectedService={service} servicesData={services} shopsData={shops} productsData={products} providersData={providers}>{null}</MainSiteShell>;
}
