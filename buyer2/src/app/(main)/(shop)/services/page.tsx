import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";

export default async function ServicesPage() {
  const [services, providers, shops, products] = await Promise.all([
    getAllServices(),
    getAllProviders(),
    getAllShops(),
    getAllProducts(),
  ]);

  return (
    <MainSiteShell
      servicesData={services}
      providersData={providers}
      shopsData={shops}
      productsData={products}
    >
      {null}
    </MainSiteShell>
  );
}
