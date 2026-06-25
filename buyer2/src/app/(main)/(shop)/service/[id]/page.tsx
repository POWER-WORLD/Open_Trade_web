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

  // Fetch the target service and its related data in parallel.
  // Services and providers are essential for the service detail view.
  // Products and shops are only needed for the TrendingShell,
  // so we load them in parallel but they're not blocking.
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

  return (
    <MainSiteShell
      selectedService={service}
      servicesData={services}
      shopsData={shops}
      productsData={products}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
