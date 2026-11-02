import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllShops } from "@/lib/shopData";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";

export default async function ProductsPage() {
  const [products, shops, services, providers] = await Promise.all([
    getAllProducts(),
    getAllShops(),
    getAllServices(),
    getAllProviders(),
  ]);

  return (
    <MainSiteShell
      productsData={products}
      shopsData={shops}
      servicesData={services}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
