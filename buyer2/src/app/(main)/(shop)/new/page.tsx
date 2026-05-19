import { NewThingsShell } from "@/components/layout/new/NewThingsShell";
import { getAllProducts } from "@/lib/productData";
import { getAllServices } from "@/lib/serviceData";

export default async function NewPage() {
  const [products, services] = await Promise.all([getAllProducts(), getAllServices()]);

  return <NewThingsShell productsData={products} servicesData={services} />;
}
