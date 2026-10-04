import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts, getProductById } from "@/lib/productData";
import { getAllShops } from "@/lib/shopData";

type ProductRoutePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductRoutePage({ params }: ProductRoutePageProps) {
  const { id } = await params;

  const [product, products, shops] = await Promise.all([
    getProductById(id),
    getAllProducts(),
    getAllShops(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedProduct={product}
      productsData={products}
      shopsData={shops}
    >
      {null}
    </MainSiteShell>
  );
}
