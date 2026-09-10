import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { loadMarketplaceCatalog } from "@/lib/marketplaceData";

export default async function ProvidersPage() {
  const { shops, products, services, providers } = await loadMarketplaceCatalog();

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
