import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";

export default async function ProvidersPage() {
  const [providers, services] = await Promise.all([
    getAllProviders(),
    getAllServices(),
  ]);

  return (
    <MainSiteShell
      providersData={providers}
      servicesData={services}
    >
      {null}
    </MainSiteShell>
  );
}
