import { DealsShell } from "@/components/layout/deals/DealsShell";
import { getAllProducts } from "@/lib/productData";
import { getAllServices } from "@/lib/serviceData";

export default async function DealsPage() {
  const [products, services] = await Promise.all([getAllProducts(), getAllServices()]);

  return <DealsShell productsData={products} servicesData={services} />;
}
