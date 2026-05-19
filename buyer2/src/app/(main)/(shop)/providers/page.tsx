import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders } from "@/lib/providerData";

export default async function ProvidersPage() {
  const providers = await getAllProviders();

  return <MainSiteShell providersData={providers}>{null}</MainSiteShell>;
}
