import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";

export default async function ShopsPage() {
  const [shops, products] = await Promise.all([
    getAllShops(),
    getAllProducts(),
  ]);

  return (
    <MainSiteShell
      shopsData={shops}
      productsData={products}
    >
      {null}
    </MainSiteShell>
  );
}
