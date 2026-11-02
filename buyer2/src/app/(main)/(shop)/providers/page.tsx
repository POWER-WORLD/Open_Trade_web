import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";

export default async function ProvidersPage() {
  const [providers, services, shops, products] = await Promise.all([
    getAllProviders(),
    getAllServices(),
    getAllShops(),
    getAllProducts(),
  ]);

  return (
    <MainSiteShell
      providersData={providers}
      servicesData={services}
      shopsData={shops}
      productsData={products}
    >
      {null}
    </MainSiteShell>
  );
}
