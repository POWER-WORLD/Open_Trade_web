import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts, getProductById } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";

type ProductRoutePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductRoutePage({ params }: ProductRoutePageProps) {
  const { id } = await params;

  // Fetch the target product and its related data in parallel.
  // Products and shops are essential for the product detail view.
  // Services and providers are only needed for the TrendingShell,
  // so we load them in parallel but they're not blocking.
  const [product, products, shops, services, providers] = await Promise.all([
    getProductById(id),
    getAllProducts(),
    getAllShops(),
    getAllServices(),
    getAllProviders(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedProduct={product}
      productsData={products}
      shopsData={shops}
      servicesData={services}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
