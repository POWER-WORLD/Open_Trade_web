import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";

export default async function ProductsPage() {
  const products = await getAllProducts();

  return <MainSiteShell productsData={products}>{null}</MainSiteShell>;
}
