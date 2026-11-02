import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders, getProviderBySlug } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";

type ProviderRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProviderRoutePage({ params }: ProviderRoutePageProps) {
  const { slug } = await params;
  const [provider, providers, services] = await Promise.all([
    getProviderBySlug(slug),
    getAllProviders(),
    getAllServices(),
  ]);

  if (!provider) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedProvider={provider}
      providersData={providers}
      servicesData={services}
    >
      {null}
    </MainSiteShell>
  );
}
