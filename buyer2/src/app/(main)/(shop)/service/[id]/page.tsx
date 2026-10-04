import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices, getServiceById } from "@/lib/serviceData";

type ServiceRoutePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ServiceRoutePage({ params }: ServiceRoutePageProps) {
  const { id } = await params;

  const [service, services, providers] = await Promise.all([
    getServiceById(id),
    getAllServices(),
    getAllProviders(),
  ]);

  if (!service) {
    notFound();
  }

  return (
    <MainSiteShell
      selectedService={service}
      servicesData={services}
      providersData={providers}
    >
      {null}
    </MainSiteShell>
  );
}
