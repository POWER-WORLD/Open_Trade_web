import { FeaturedShell } from "@/components/layout/featured/FeaturedShell";
import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";

export default async function FeaturedPage() {
  const [shops, products, providers, services] = await Promise.all([
    getAllShops(),
    getAllProducts(),
    getAllProviders(),
    getAllServices(),
  ]);

  return <FeaturedShell shopsData={shops} productsData={products} providersData={providers} servicesData={services} />;
}
