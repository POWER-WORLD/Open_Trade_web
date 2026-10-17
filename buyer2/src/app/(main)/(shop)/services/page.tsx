import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";

export default async function ServicesPage() {
  const [services, providers] = await Promise.all([
    getAllServices(),
    getAllProviders(),
  ]);

  return (
    <MainSiteShell
      servicesData={services}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
