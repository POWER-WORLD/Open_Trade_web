import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";

export default async function ShopsPage() {
  const [shops, products, services, providers] = await Promise.all([
    getAllShops(),
    getAllProducts(),
    getAllServices(),
    getAllProviders(),
  ]);

  return (
    <MainSiteShell
      shopsData={shops}
      productsData={products}
      servicesData={services}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
