import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProviderBySlug } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";

type ProviderRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProviderRoutePage({ params }: ProviderRoutePageProps) {
  const { slug } = await params;
  const [provider, services] = await Promise.all([getProviderBySlug(slug), getAllServices()]);

  if (!provider) {
    notFound();
  }

  return <MainSiteShell selectedProvider={provider} servicesData={services}>{null}</MainSiteShell>;
}
