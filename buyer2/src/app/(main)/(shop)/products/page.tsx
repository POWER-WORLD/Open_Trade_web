import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllShops } from "@/lib/shopData";

export default async function ProductsPage() {
  const [products, shops] = await Promise.all([
    getAllProducts(),
    getAllShops(),
  ]);

  return (
    <MainSiteShell
      productsData={products}
      shopsData={shops}
    >
      {null}
    </MainSiteShell>
  );
}
